import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  Users,
  AlertTriangle,
  Boxes,
  Clock,
  ExternalLink,
  Layers,
  TrendingUp,
  Pencil,
} from "lucide-react";
import {
  LocationMapCard,
  TargetDeadlineChartCard,
} from "./ProjectInteractiveWidgets";
import {
  DivisionHistorySlider,
  type SerializedDateGroup,
  type SerializedLaporanHarian,
} from "./DivisionHistorySlider";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

interface ActiveCategoryMeta {
  key: string; // contoh: "CAT:PENDAMPINGAN" atau "ELECTRICAL"
  label: string; // contoh: "PENDAMPINGAN" atau "Electrical"
  isCustom: boolean;
  customName: string | null;
  baseDivisi: "ELECTRICAL" | "CAGES" | "VENTILASI";
  taskIds: Set<string>;
}

function parseCustomCategoryName(
  subKategori: string | null | undefined,
): string | null {
  const clean = String(subKategori || "")
    .trim()
    .toUpperCase();
  if (!clean.startsWith("CAT:")) return null;
  const parts = clean.split(":").filter(Boolean);
  return parts[1] || null;
}

function normalizeBaseDivisi(
  raw: string | null | undefined,
): "ELECTRICAL" | "CAGES" | "VENTILASI" {
  const upper = String(raw || "")
    .trim()
    .toUpperCase();
  if (upper.includes("CAGE")) return "CAGES";
  if (upper.includes("VENT")) return "VENTILASI";
  return "ELECTRICAL";
}

function extractPhotoUrls(laporan: unknown): string[] {
  const record = laporan as Record<string, unknown>;
  const candidates = [
    record?.fotoDokumentasi,
    record?.fotoUrls,
    record?.fotos,
    record?.dokumentasiUrls,
  ];

  const urls: string[] = [];

  for (const raw of candidates) {
    if (!raw) continue;
    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (typeof item === "string" && item.trim()) {
          urls.push(item.trim());
        }
      }
    } else if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      if (trimmed.startsWith("[")) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) {
            for (const item of parsed) {
              if (typeof item === "string" && item.trim()) {
                urls.push(item.trim());
              }
            }
            continue;
          }
        } catch {
          // fallback ke delimiter koma
        }
      }
      trimmed
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((u) => urls.push(u));
    }
  }

  return Array.from(new Set(urls));
}

export default async function DetailProjectPage({ params }: PageProps) {
  const { id } = await params;

  const project = await db.project.findUnique({
    where: { id },
    include: {
      teknisiList: {
        include: {
          teknisi: true,
        },
      },
      masterPekerjaan: true,
      laporanBarang: true,
      laporanKendala: true,
      laporanHarian: {
        include: {
          teknisi: true,
          detailPekerjaan: {
            include: {
              masterPekerjaan: true,
            },
          },
        },
        orderBy: {
          tanggalLaporan: "asc",
        },
      },
    },
  });

  if (!project) {
    notFound();
  }

  // Bangun daftar kategori/modul aktif HANYA dari masterPekerjaan project (fallback ke teknisiList jika kosong)
  const categoryMap = new Map<string, ActiveCategoryMeta>();

  for (const mp of project.masterPekerjaan) {
    const customName = parseCustomCategoryName(mp.subKategori);
    const baseDivisi = normalizeBaseDivisi(mp.kategori);

    const key = customName ? `CAT:${customName}` : baseDivisi;
    const label = customName
      ? customName
      : baseDivisi === "ELECTRICAL"
        ? "Electrical"
        : baseDivisi === "CAGES"
          ? "Cages"
          : "Ventilasi";

    const existing = categoryMap.get(key) ?? {
      key,
      label,
      isCustom: Boolean(customName),
      customName,
      baseDivisi,
      taskIds: new Set<string>(),
    };
    existing.taskIds.add(mp.id);
    categoryMap.set(key, existing);
  }

  if (categoryMap.size === 0) {
    for (const item of project.teknisiList) {
      const baseDivisi = normalizeBaseDivisi(item.divisi);
      if (!categoryMap.has(baseDivisi)) {
        categoryMap.set(baseDivisi, {
          key: baseDivisi,
          label:
            baseDivisi === "ELECTRICAL"
              ? "Electrical"
              : baseDivisi === "CAGES"
                ? "Cages"
                : "Ventilasi",
          isCustom: false,
          customName: null,
          baseDivisi,
          taskIds: new Set<string>(),
        });
      }
    }
  }

  const activeCategories = Array.from(categoryMap.values());
  const divisions = activeCategories.map((c) => c.label);

  const uniqueDatesMap = new Map<string, string>();
  project.laporanHarian.forEach((lap) => {
    const dateObj = new Date(lap.tanggalLaporan);
    const dateKey = dateObj.toISOString().split("T")[0];
    const formattedDate = dateObj.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    uniqueDatesMap.set(dateKey, formattedDate);
  });

  const sortedDateKeysDesc = Array.from(uniqueDatesMap.keys()).sort((a, b) =>
    b.localeCompare(a),
  );

  const divisionProgressMap: Record<string, number> = {};

  activeCategories.forEach((cat) => {
    const totalMasterCount = cat.taskIds.size;
    if (totalMasterCount === 0) {
      divisionProgressMap[cat.label] = 0;
      return;
    }

    const completedTaskIds = new Set<string>();
    project.laporanHarian.forEach((lap) => {
      lap.detailPekerjaan.forEach((det) => {
        if (det.isCompleted && cat.taskIds.has(det.masterPekerjaanId)) {
          completedTaskIds.add(det.masterPekerjaanId);
        }
      });
    });

    const percent = Math.round(
      (completedTaskIds.size / totalMasterCount) * 100,
    );
    divisionProgressMap[cat.label] = Math.min(percent, 100);
  });

  const totalAccumulatedProgress =
    activeCategories.length > 0
      ? Math.round(
          activeCategories.reduce(
            (sum, cat) => sum + (divisionProgressMap[cat.label] ?? 0),
            0,
          ) / activeCategories.length,
        )
      : 0;

  const startDateIso =
    project.laporanHarian.length > 0
      ? new Date(project.laporanHarian[0].tanggalLaporan).toISOString()
      : new Date().toISOString();

  const latestReportIso =
    project.laporanHarian.length > 0
      ? new Date(
          project.laporanHarian[project.laporanHarian.length - 1]
            .tanggalLaporan,
        ).toISOString()
      : null;

  const serializedDateGroups: SerializedDateGroup[] = sortedDateKeysDesc.map(
    (dateKey) => {
      const laporanByDivision: Record<string, SerializedLaporanHarian[]> = {};

      activeCategories.forEach((cat) => {
        laporanByDivision[cat.label] = project.laporanHarian
          .filter((lap) => {
            const lapDateKey = new Date(lap.tanggalLaporan)
              .toISOString()
              .split("T")[0];
            if (lapDateKey !== dateKey) return false;

            const hasMatchingTask = lap.detailPekerjaan.some((det) =>
              cat.taskIds.has(det.masterPekerjaanId),
            );
            if (hasMatchingTask) return true;

            if (cat.isCustom) return false;

            const techAssignment = project.teknisiList.find(
              (t) => t.teknisiId === lap.teknisiId,
            );
            const divisiTech = normalizeBaseDivisi(techAssignment?.divisi);
            return divisiTech === cat.baseDivisi;
          })
          .map((lap) => ({
            id: lap.id,
            teknisiId: lap.teknisiId,
            teknisiNama: lap.teknisi.nama,
            tanggalIso: new Date(lap.tanggalLaporan).toISOString(),
            jamKerja: lap.jamKerja,
            jumlahTenagaBantu: lap.jumlahTenagaBantu,
            catatanHarian: lap.catatanHarian,
            fotoUrls: extractPhotoUrls(lap),
            detailPekerjaan: lap.detailPekerjaan
              .filter(
                (det) =>
                  cat.taskIds.size === 0 ||
                  cat.taskIds.has(det.masterPekerjaanId),
              )
              .map((det) => ({
                id: det.id,
                isCompleted: det.isCompleted,
                namaTugas: det.masterPekerjaan.namaTugas,
              })),
          }));
      });

      return {
        dateKey,
        formattedDate: uniqueDatesMap.get(dateKey) || dateKey,
        laporanByDivision,
      };
    },
  );

  const summaryGridCols =
    activeCategories.length <= 1
      ? "grid-cols-1 md:grid-cols-2"
      : activeCategories.length === 2
        ? "grid-cols-1 md:grid-cols-3"
        : "grid-cols-1 md:grid-cols-4";

  return (
    <div className="p-6 md:p-10 space-y-8 bg-gray-50 w-full text-gray-800 selection:bg-[#800020] selection:text-white">
      {/* BANNER HEADER UTAMA */}
      <div className="bg-gradient-to-r from-rose-950 via-[#800020] to-rose-900 p-8 rounded-3xl shadow-xl text-white flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-white/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="space-y-3 relative z-10">
          <Link
            href="/admin/project"
            className="inline-flex items-center gap-2 text-xs font-bold text-rose-200 hover:text-white transition-all bg-white/10 hover:bg-white/20 px-3.5 py-2 rounded-xl border border-white/10 w-fit backdrop-blur-md shadow-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Daftar Project
          </Link>
          <div>
            <h1 className="text-3xl md:text-4xl font-black tracking-tight pt-1">
              {project.nama}
            </h1>
            <p className="text-xs text-rose-200 font-medium pt-1">
              Nomor Quotation:{" "}
              <span className="font-mono font-bold text-white tracking-wide">
                {project.quotationNumber}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap relative z-10">
          <span
            className={`px-4 py-2 rounded-2xl text-xs font-extrabold shadow-sm border backdrop-blur-md ${
              project.status === "Selesai"
                ? "bg-emerald-600/90 text-white border-emerald-300/60"
                : project.status === "Aktif"
                  ? "bg-emerald-500/20 text-emerald-100 border-emerald-400/30"
                  : "bg-amber-500/20 text-amber-100 border-amber-300/40"
            }`}
          >
            ● Status: {project.status}
          </span>
          <span className="px-4 py-2 rounded-2xl text-xs font-extrabold bg-white/10 text-white border border-white/20 backdrop-blur-md shadow-sm">
            Progress Sistem: {totalAccumulatedProgress}%
          </span>

          <Link
            href={`/admin/project/${project.id}/edit`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-extrabold bg-white text-[#800020] hover:bg-rose-50 transition-all shadow-md"
          >
            <Pencil className="h-3.5 w-3.5" /> Edit Project
          </Link>
        </div>
      </div>

      {/* AKUMULASI PROGRESS (DINAMIS MENGIKUTI KATEGORI AKTIF) */}
      <div
        className={`grid ${summaryGridCols} gap-4 bg-white p-6 rounded-3xl border border-gray-200/80 shadow-md`}
      >
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-rose-50/50 border border-rose-100">
          <div className="p-3 bg-[#800020] text-white rounded-2xl shadow-sm">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Total Akumulasi
            </p>
            <p className="text-2xl font-black text-[#800020]">
              {totalAccumulatedProgress}%
            </p>
          </div>
        </div>

        {divisions.map((divName) => {
          const val = divisionProgressMap[divName] ?? 0;
          return (
            <div
              key={divName}
              className="flex flex-col justify-between p-4 rounded-2xl bg-gray-50 border border-gray-200/60 space-y-2"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-gray-700">
                  {divName}
                </span>
                <span className="text-xs font-black text-[#800020]">
                  {val}%
                </span>
              </div>
              <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-[#800020] h-full rounded-full transition-all duration-500"
                  style={{ width: `${val}%` }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>

      {/* GRID INFORMASI UTAMA */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <LocationMapCard
          lokasi={project.lokasi}
          lokasiDetail={project.lokasiDetail}
        />

        <TargetDeadlineChartCard
          targetHari={project.targetHari}
          tipe={project.tipe}
          qty={project.qty}
          totalAccumulatedProgress={totalAccumulatedProgress}
          divisionProgress={divisionProgressMap}
          startDateIso={startDateIso}
          latestReportIso={latestReportIso}
        />

        <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-md hover:shadow-xl transition-all space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-900 flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#800020]" /> Dokumen Lampiran
          </h3>
          <div className="flex flex-wrap gap-2 pt-1">
            {project.drawingPdfUrl ? (
              <a
                href={project.drawingPdfUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs bg-gray-100 hover:bg-[#800020] text-gray-700 hover:text-white border border-gray-200 font-bold transition-all shadow-xs"
              >
                Drawing PDF <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <span className="text-xs text-gray-400 italic bg-gray-50 px-3 py-2 rounded-xl border border-gray-100">
                Drawing PDF belum ada
              </span>
            )}
            {project.mplkPdfUrl ? (
              <a
                href={project.mplkPdfUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs bg-gray-100 hover:bg-[#800020] text-gray-700 hover:text-white border border-gray-200 font-bold transition-all shadow-xs"
              >
                MPLK PDF <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <span className="text-xs text-gray-400 italic bg-gray-50 px-3 py-2 rounded-xl border border-gray-100">
                MPLK PDF belum ada
              </span>
            )}
          </div>
        </div>
      </div>

      {project.keterangan && (
        <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-md">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-900 mb-2 flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#800020]" /> Keterangan Project
          </h3>
          <p className="text-sm text-gray-600 leading-relaxed">
            {project.keterangan}
          </p>
        </div>
      )}

      {/* TIM TEKNISI */}
      <div className="bg-white p-6 md:p-8 rounded-3xl border border-gray-200/80 shadow-md space-y-5">
        <h2 className="text-lg font-black text-gray-900 flex items-center gap-3">
          <div className="p-2 bg-rose-50 text-[#800020] rounded-xl border border-rose-100">
            <Users className="h-5 w-5" />
          </div>
          Tim Teknisi Ditugaskan ({project.teknisiList.length})
        </h2>
        {project.teknisiList.length === 0 ? (
          <p className="text-xs text-gray-400 italic bg-gray-50 p-4 rounded-2xl text-center border border-gray-100">
            Belum ada teknisi yang ditugaskan ke project ini.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {project.teknisiList.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-2xl bg-gray-50/80 border border-gray-200/70 space-y-2 hover:border-rose-900/30 transition-all shadow-xs"
              >
                <p className="text-sm font-black text-gray-900 flex items-center justify-between">
                  {item.teknisi.nama}
                  <span className="text-[10px] px-2 py-0.5 bg-rose-100 text-rose-900 rounded-md font-bold">
                    Aktif
                  </span>
                </p>
                <p className="text-xs font-bold text-[#800020]">
                  Divisi: {item.divisi}
                </p>
                <p className="text-[11px] text-gray-500 font-mono">
                  No HP: {item.teknisi.noHp || "-"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RIWAYAT LAPORAN HARIAN */}
      <div className="space-y-6">
        <div className="flex items-center gap-3 px-2">
          <div className="p-2 bg-rose-50 text-[#800020] rounded-xl border border-rose-100">
            <Clock className="h-5 w-5" />
          </div>
          <h2 className="text-xl font-black text-gray-900">
            Riwayat Laporan Harian Teknisi (Berdasarkan Kategori Aktif)
          </h2>
        </div>

        <DivisionHistorySlider
          divisions={divisions}
          divisionProgressMap={divisionProgressMap}
          dateGroups={serializedDateGroups}
          pageSize={10}
        />
      </div>

      {/* KENDALA & BARANG KURANG */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 md:p-8 rounded-3xl border border-gray-200/80 shadow-md space-y-5">
          <h2 className="text-base font-black text-gray-900 flex items-center gap-3">
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl border border-amber-100">
              <AlertTriangle className="h-5 w-5" />
            </div>
            Laporan Kendala ({project.laporanKendala.length})
          </h2>
          {project.laporanKendala.length === 0 ? (
            <p className="text-xs text-gray-400 italic bg-gray-50 p-4 rounded-2xl text-center border border-gray-100">
              Tidak ada kendala tercatat pada project ini.
            </p>
          ) : (
            <div className="space-y-3">
              {project.laporanKendala.map((kendala) => (
                <div
                  key={kendala.id}
                  className="p-4 rounded-2xl bg-gray-50/80 border border-gray-200 space-y-2"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-gray-900">
                      {kendala.lokasi}
                    </span>
                    <span className="text-[10px] px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-bold uppercase tracking-wider">
                      {kendala.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    {kendala.catatanKendala}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white p-6 md:p-8 rounded-3xl border border-gray-200/80 shadow-md space-y-5">
          <h2 className="text-base font-black text-gray-900 flex items-center gap-3">
            <div className="p-2 bg-rose-50 text-[#800020] rounded-xl border border-rose-100">
              <Boxes className="h-5 w-5" />
            </div>
            Barang Kurang ({project.laporanBarang.length})
          </h2>
          {project.laporanBarang.length === 0 ? (
            <p className="text-xs text-gray-400 italic bg-gray-50 p-4 rounded-2xl text-center border border-gray-100">
              Tidak ada pengajuan barang kurang.
            </p>
          ) : (
            <div className="space-y-3">
              {project.laporanBarang.map((brg) => (
                <div
                  key={brg.id}
                  className="p-4 rounded-2xl bg-gray-50/80 border border-gray-200 space-y-2"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-gray-900">
                      {brg.namaBarang}
                    </span>
                    <span className="text-[10px] px-2.5 py-1 rounded-lg bg-rose-100 text-rose-900 font-black">
                      {brg.jumlah} {brg.satuan}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    Divisi:{" "}
                    <span className="text-[#800020] font-semibold">
                      {brg.divisi}
                    </span>{" "}
                    | Alasan:{" "}
                    <span className="text-gray-700">{brg.alasan || "-"}</span>
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
