"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Grid,
  Image as ImageIcon,
  Wind,
  Zap,
} from "lucide-react";

export interface SerializedDetailPekerjaan {
  id: string;
  isCompleted: boolean;
  namaTugas: string;
}

export interface SerializedLaporanHarian {
  id: string;
  teknisiId: string;
  teknisiNama: string;
  tanggalIso: string;
  jamKerja: number | string;
  jumlahTenagaBantu: number | string;
  catatanHarian: string | null;
  fotoUrls: string[];
  detailPekerjaan: SerializedDetailPekerjaan[];
}

export interface SerializedDateGroup {
  dateKey: string;
  formattedDate: string;
  laporanByDivision: Record<string, SerializedLaporanHarian[]>;
}

interface DivisionHistorySliderProps {
  divisions: readonly string[];
  divisionProgressMap: Record<string, number>;
  dateGroups: SerializedDateGroup[];
  pageSize?: number;
}

export function DivisionHistorySlider({
  divisions,
  divisionProgressMap,
  dateGroups,
  pageSize = 10,
}: DivisionHistorySliderProps) {
  const [pageByDivision, setPageByDivision] = useState<Record<string, number>>(
    {},
  );
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(dateGroups.length / pageSize));

  const divisionIcons = useMemo(
    () => ({
      Electrical: Zap,
      Cages: Grid,
      Ventilasi: Wind,
    }),
    [],
  );

  const gridColsClass =
    divisions.length <= 1
      ? "grid-cols-1"
      : divisions.length === 2
        ? "grid-cols-1 xl:grid-cols-2"
        : "grid-cols-1 xl:grid-cols-3";

  return (
    <>
      <div className={`grid ${gridColsClass} gap-6`}>
        {divisions.map((divName) => {
          const IconComponent =
            divisionIcons[divName as keyof typeof divisionIcons] ||
            FolderKanban;
          const currentPage = Math.min(
            pageByDivision[divName] ?? 0,
            totalPages - 1,
          );
          const startIdx = currentPage * pageSize;
          const visibleGroups = dateGroups.slice(startIdx, startIdx + pageSize);

          return (
            <div
              key={divName}
              className="bg-white p-6 md:p-7 rounded-3xl border border-gray-200/80 shadow-md space-y-5 flex flex-col justify-between min-w-0"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-gray-100 pb-4 gap-2">
                  <h3 className="text-base font-black text-gray-900 flex items-center gap-2.5">
                    <div className="p-2 bg-rose-50 text-[#800020] rounded-xl">
                      <IconComponent className="h-4 w-4" />
                    </div>
                    {divName}
                  </h3>
                  <span className="text-xs font-extrabold text-[#800020] bg-rose-50 px-3 py-1 rounded-xl border border-rose-100 shrink-0">
                    {divisionProgressMap[divName] ?? 0}% Selesai
                  </span>
                </div>

                {visibleGroups.length === 0 ? (
                  <p className="text-xs text-gray-400 italic bg-gray-50 p-4 rounded-2xl text-center border border-gray-100">
                    Belum ada laporan
                  </p>
                ) : (
                  <div className="space-y-3">
                    {visibleGroups.map((group) => {
                      const filteredLaporan =
                        group.laporanByDivision[divName] || [];

                      if (filteredLaporan.length === 0) {
                        return (
                          <div
                            key={group.dateKey}
                            className="p-3 rounded-2xl bg-gray-50/60 border border-gray-200/60 flex justify-between items-center text-xs"
                          >
                            <span className="font-bold text-gray-500">
                              {group.formattedDate}
                            </span>
                            <span className="text-[10px] bg-gray-200 text-gray-600 px-2 py-0.5 rounded-md font-semibold">
                              Tidak ada laporan
                            </span>
                          </div>
                        );
                      }

                      return (
                        <details
                          key={group.dateKey}
                          className="group p-3.5 rounded-2xl bg-gray-50 border border-gray-200/80 space-y-3 shadow-xs open:bg-white transition-all"
                        >
                          <summary className="flex items-center justify-between cursor-pointer list-none gap-2">
                            <span className="text-xs font-extrabold text-[#800020] flex items-center gap-2">
                              <Calendar className="h-3.5 w-3.5 shrink-0" />
                              {group.formattedDate} ({filteredLaporan.length}{" "}
                              laporan)
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[10px] bg-rose-100 text-rose-900 px-2 py-0.5 rounded-full font-bold">
                                Detail
                              </span>
                              <ChevronDown className="h-4 w-4 text-gray-500 group-open:rotate-180 transition-transform" />
                            </div>
                          </summary>

                          <div className="space-y-4 pt-2 border-t border-gray-100">
                            {filteredLaporan.map((lap) => {
                              const totalPekerjaan = lap.detailPekerjaan.length;
                              const completedPekerjaan =
                                lap.detailPekerjaan.filter(
                                  (d) => d.isCompleted,
                                ).length;
                              const reportPercent =
                                totalPekerjaan > 0
                                  ? Math.round(
                                      (completedPekerjaan / totalPekerjaan) *
                                        100,
                                    )
                                  : 0;

                              return (
                                <div
                                  key={lap.id}
                                  className="space-y-2.5 bg-gray-50/80 p-3 rounded-xl border border-gray-200"
                                >
                                  <div className="flex items-center justify-between text-xs gap-2">
                                    <span className="font-black text-gray-900 truncate">
                                      {lap.teknisiNama}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-md bg-rose-900 text-white font-bold text-[10px] shrink-0">
                                      {reportPercent}% Tugas Harian
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap gap-2 text-[11px] text-gray-600">
                                    <span className="bg-white px-2 py-0.5 rounded-md border border-gray-200 font-medium">
                                      ⏱️ {lap.jamKerja} Jam
                                    </span>
                                    <span className="bg-white px-2 py-0.5 rounded-md border border-gray-200 font-medium">
                                      👥 {lap.jumlahTenagaBantu} Orang
                                    </span>
                                  </div>

                                  {lap.catatanHarian && (
                                    <p className="text-[11px] text-gray-600 bg-white p-2 rounded-lg border border-gray-200">
                                      <strong className="text-[#800020] block font-bold">
                                        Catatan:
                                      </strong>
                                      {lap.catatanHarian}
                                    </p>
                                  )}

                                  {lap.fotoUrls.length > 0 && (
                                    <div className="space-y-1.5 pt-1">
                                      <p className="text-[10px] font-extrabold text-gray-500 uppercase flex items-center gap-1">
                                        <ImageIcon className="h-3 w-3 text-[#800020]" />
                                        Foto Dokumentasi ({lap.fotoUrls.length})
                                      </p>
                                      <div className="grid grid-cols-3 gap-1.5">
                                        {lap.fotoUrls.map((url, idx) => (
                                          <button
                                            key={`${lap.id}-foto-${idx}`}
                                            type="button"
                                            onClick={() => setPreviewPhoto(url)}
                                            className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 bg-white hover:border-[#800020] transition-colors cursor-pointer group/img"
                                            title="Klik untuk memperbesar foto"
                                          >
                                            <img
                                              src={url}
                                              alt={`Dokumentasi ${lap.teknisiNama} ${idx + 1}`}
                                              className="w-full h-full object-cover group-hover/img:scale-105 transition-transform"
                                              loading="lazy"
                                            />
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {lap.detailPekerjaan.length > 0 && (
                                    <div className="space-y-1 pt-1">
                                      <p className="text-[10px] font-extrabold text-gray-500 uppercase">
                                        Checklist:
                                      </p>
                                      <div className="space-y-1">
                                        {lap.detailPekerjaan.map((det) => (
                                          <div
                                            key={det.id}
                                            className="flex items-center justify-between text-xs bg-white px-2.5 py-1.5 rounded-lg border border-gray-200"
                                          >
                                            <div className="flex items-center gap-2 truncate pr-2">
                                              <CheckCircle2
                                                className={`h-3.5 w-3.5 shrink-0 ${
                                                  det.isCompleted
                                                    ? "text-emerald-600"
                                                    : "text-amber-500"
                                                }`}
                                              />
                                              <span className="text-gray-800 font-medium truncate">
                                                {det.namaTugas}
                                              </span>
                                            </div>
                                            <span
                                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                                                det.isCompleted
                                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                                  : "bg-amber-50 text-amber-700 border border-amber-200"
                                              }`}
                                            >
                                              {det.isCompleted
                                                ? "Selesai"
                                                : "Proses"}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </details>
                      );
                    })}
                  </div>
                )}
              </div>

              {totalPages > 1 && (
                <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={currentPage === 0}
                    onClick={() =>
                      setPageByDivision((prev) => ({
                        ...prev,
                        [divName]: Math.max(0, currentPage - 1),
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border border-gray-200 bg-gray-50 text-gray-700 hover:bg-rose-50 hover:text-[#800020] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Slide {currentPage}
                  </button>

                  <span className="text-[11px] font-extrabold text-gray-500">
                    Slide {currentPage + 1} / {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={currentPage >= totalPages - 1}
                    onClick={() =>
                      setPageByDivision((prev) => ({
                        ...prev,
                        [divName]: Math.min(totalPages - 1, currentPage + 1),
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border border-gray-200 bg-gray-50 text-gray-700 hover:bg-rose-50 hover:text-[#800020] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    Slide {currentPage + 2}{" "}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-gray-200"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <span className="text-xs font-extrabold text-gray-800">
                Preview Foto Dokumentasi
              </span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="text-xs font-bold px-3 py-1 rounded-lg bg-rose-50 text-[#800020] hover:bg-rose-100 cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <div className="bg-gray-950 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={previewPhoto}
                alt="Preview dokumentasi"
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
