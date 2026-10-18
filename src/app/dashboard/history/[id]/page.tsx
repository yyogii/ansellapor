import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  AlertCircle,
  FileText,
  Image as ImageIcon,
  MapPin,
  ShieldCheck,
} from "lucide-react";

export default async function DetailHistoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const laporanId = resolvedParams.id;

  const session = await getSession();
  const sessionData = session as any;
  const userId = sessionData?.id || sessionData?.userId;

  let laporan: any = null;

  try {
    laporan = await db.laporanHarian.findFirst({
      where: {
        id: laporanId,
        ...(userId ? { teknisiId: userId } : {}),
      },
      include: {
        project: true,
        teknisi: true,
        detailPekerjaan: {
          include: {
            masterPekerjaan: true,
          },
        },
      },
    });
  } catch (err) {
    console.error("Gagal mengambil detail laporan:", err);
  }

  if (!laporan) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto py-20 text-center px-4">
        <div className="w-16 h-16 bg-red-50 text-red-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
          <AlertCircle className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h1 className="text-xl font-extrabold text-gray-900">
            Laporan Tidak Ditemukan
          </h1>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            Data laporan harian tidak tersedia atau Anda tidak memiliki hak
            akses ke laporan ini.
          </p>
        </div>
        <div className="pt-2">
          <Link
            href="/dashboard/history"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-red-900 to-rose-900 text-white px-6 py-3 rounded-2xl text-xs font-bold shadow-lg hover:shadow-xl transition"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke History
          </Link>
        </div>
      </div>
    );
  }

  const tanggalFormatted = new Date(laporan.tanggalLaporan).toLocaleDateString(
    "id-ID",
    {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    },
  );

  const fotoList: string[] = laporan.fotoDokumentasi
    ? laporan.fotoDokumentasi.split(",").map((url: string) => url.trim())
    : [];

  const namaProject =
    laporan.project?.namaProject || laporan.project?.nama || "Project Lapangan";

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-16 px-4 sm:px-6">
      {/* Top Navigation & ID Badge */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <Link
          href="/dashboard/history"
          className="inline-flex items-center gap-2 text-xs font-bold text-gray-700 hover:text-white bg-white hover:bg-red-900 border border-gray-200 px-4 py-2.5 rounded-2xl transition shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke History
        </Link>

        <div className="inline-flex items-center gap-2 text-xs bg-red-50 text-red-700 border border-red-100 px-4 py-2 rounded-2xl font-bold shadow-sm">
          <ShieldCheck className="w-4 h-4 text-red-600" />
          ID Laporan:{" "}
          <span className="font-mono">{laporan.id.slice(0, 10)}...</span>
        </div>
      </div>

      {/* Modern Maroon Gradient Banner Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-red-900 via-red-800 to-rose-900 p-6 sm:p-8 rounded-3xl shadow-xl text-white space-y-6">
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-white/10 backdrop-blur-md text-white rounded-2xl border border-white/10 shadow-inner shrink-0">
              <FileText className="w-7 h-7" />
            </div>
            <div>
              <span className="text-[10px] tracking-wider uppercase font-semibold text-red-200">
                Detail Laporan Lapangan
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {namaProject}
              </h1>
              <p className="text-xs sm:text-sm text-red-100 flex items-center gap-1.5 mt-1 font-medium">
                <Calendar className="w-4 h-4 text-red-300" /> {tanggalFormatted}
              </p>
            </div>
          </div>
        </div>

        {/* Grid Info Ringkas dalam Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 relative z-10 border-t border-white/10">
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10">
            <span className="text-[10px] tracking-wider uppercase text-red-200 block mb-1 font-semibold">
              Lokasi Project
            </span>
            <span className="text-sm font-bold text-white flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-red-300 shrink-0" />
              {laporan.project?.lokasi || "-"}
            </span>
          </div>

          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10">
            <span className="text-[10px] tracking-wider uppercase text-red-200 block mb-1 font-semibold">
              Durasi Jam Kerja
            </span>
            <span className="text-sm font-bold text-white flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-red-300 shrink-0" />
              {laporan.jamKerja} Jam Kerja
            </span>
          </div>

          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10">
            <span className="text-[10px] tracking-wider uppercase text-red-200 block mb-1 font-semibold">
              Tenaga Bantu (Helper)
            </span>
            <span className="text-sm font-bold text-white flex items-center gap-1.5">
              <Users className="w-4 h-4 text-red-300 shrink-0" />
              {laporan.jumlahTenagaBantu} Orang Helper
            </span>
          </div>
        </div>
      </div>

      {/* Rincian Pekerjaan Dilaporkan */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-red-600" /> Rincian Pekerjaan
            Dilaporkan
          </h2>
          <span className="text-xs bg-gray-100 text-gray-700 px-3 py-1.5 rounded-xl font-bold">
            Total: {laporan.detailPekerjaan?.length || 0} Tugas
          </span>
        </div>

        <div className="space-y-3 pt-1">
          {laporan.detailPekerjaan && laporan.detailPekerjaan.length > 0 ? (
            laporan.detailPekerjaan.map((detail: any, index: number) => {
              const isDone = detail.isCompleted;
              return (
                <div
                  key={detail.id}
                  className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-2xl border transition-all duration-200 gap-3 ${
                    isDone
                      ? "bg-emerald-50/40 border-emerald-100 hover:border-emerald-200"
                      : "bg-amber-50/40 border-amber-100 hover:border-amber-200"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 shadow-sm ${
                        isDone
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                          : "bg-amber-100 text-amber-800 border border-amber-200"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div>
                      <span className="text-xs sm:text-sm font-bold text-gray-900 block">
                        {detail.masterPekerjaan?.namaTugas || "Tugas Lapangan"}
                      </span>
                      <span className="text-gray-400 text-[11px] font-medium">
                        Kategori:{" "}
                        <span className="text-gray-600 font-semibold">
                          {detail.masterPekerjaan?.subKategori ||
                            detail.masterPekerjaan?.kategori ||
                            "-"}
                        </span>
                      </span>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs shadow-sm ${
                      isDone
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-200/60"
                        : "bg-amber-100 text-amber-800 border border-amber-200/60"
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-amber-700" />
                    )}
                    {isDone ? "Selesai" : "Sedang Dikerjakan"}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="text-center py-8 text-gray-400 text-xs">
              Tidak ada checklist pekerjaan tercatat.
            </div>
          )}
        </div>
      </div>

      {/* Catatan Kendala Lapangan */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-800 border-b border-gray-100 pb-4 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-500" /> Catatan Kendala
          Lapangan
        </h2>
        <div className="bg-amber-50/50 border border-amber-100/80 p-5 rounded-2xl text-xs sm:text-sm text-gray-700 leading-relaxed font-medium">
          {laporan.laporanKendala
            ? laporan.laporanKendala
            : "Tidak ada kendala yang dilaporkan pada hari ini."}
        </div>
      </div>

      {/* Dokumentasi Foto Lapangan */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-800 border-b border-gray-100 pb-4 flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-red-600" /> Dokumentasi Foto
          Lapangan
        </h2>

        {fotoList.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-1">
            {fotoList.map((url, idx) => (
              <a
                key={idx}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block aspect-video rounded-2xl overflow-hidden border border-gray-200 bg-gray-50 shadow-sm hover:shadow-md transition-all duration-300"
              >
                <img
                  src={url}
                  alt={`Dokumentasi ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3 text-white text-xs font-bold">
                  <span>Perbesar Foto #{idx + 1}</span>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-gray-50/70 rounded-2xl border border-gray-100 space-y-2">
            <ImageIcon className="w-8 h-8 text-gray-300 mx-auto" />
            <p className="text-xs text-gray-400 font-medium">
              Tidak ada foto dokumentasi yang diunggah pada hari ini.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
