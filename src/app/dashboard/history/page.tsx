import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import Link from "next/link";
import {
  FileText,
  Calendar,
  Search,
  ArrowRight,
  CheckCircle2,
  Clock,
  Briefcase,
  AlertCircle,
  Sparkles,
  FolderKanban,
} from "lucide-react";
import DeleteLaporanButton from "./DeleteLaporanButton";

export const dynamic = "force-dynamic";

interface ProjectHistoryGroup {
  projectId: string;
  projectName: string;
  latestTime: number;
  items: any[];
}

export default async function HistoryLaporanPage({
  searchParams,
}: {
  searchParams:
    | Promise<{ q?: string; sort?: string }>
    | { q?: string; sort?: string };
}) {
  const resolvedSearchParams = await Promise.resolve(searchParams);

  const session = await getSession();
  const sessionData = session as any;
  const userId = sessionData?.id || sessionData?.userId || sessionData?.sub;

  const searchQuery = (resolvedSearchParams?.q || "").trim();

  let historyList: any[] = [];
  try {
    historyList = await db.laporanHarian.findMany({
      where: {
        teknisiId: userId,
        ...(searchQuery
          ? {
              OR: [
                {
                  project: {
                    nama: { contains: searchQuery, mode: "insensitive" },
                  },
                },
                {
                  laporanKendala: {
                    contains: searchQuery,
                    mode: "insensitive",
                  },
                },
                {
                  catatanHarian: { contains: searchQuery, mode: "insensitive" },
                },
              ],
            }
          : {}),
      },
      include: {
        project: true,
        detailPekerjaan: {
          include: {
            masterPekerjaan: true,
          },
        },
      },
      orderBy: {
        tanggalLaporan: "desc",
      },
    });
  } catch (err) {
    console.error("Gagal mengambil history laporan:", err);
  }

  // Kelompokkan per project, sementara tanggal di tiap project tetap berurutan (desc)
  const groupedByProject: ProjectHistoryGroup[] = (() => {
    const map = new Map<string, ProjectHistoryGroup>();

    for (const item of historyList) {
      const projectId = String(item.projectId || item.project?.id || "unknown");
      const projectName = String(
        item.project?.namaProject || item.project?.nama || "Project Lapangan",
      );
      const itemTime = new Date(
        item.tanggalLaporan || item.createdAt || 0,
      ).getTime();

      const existing = map.get(projectId);
      if (!existing) {
        map.set(projectId, {
          projectId,
          projectName,
          latestTime: itemTime,
          items: [item],
        });
      } else {
        existing.items.push(item);
        if (itemTime > existing.latestTime) {
          existing.latestTime = itemTime;
        }
      }
    }

    const groups = Array.from(map.values());

    // Urutkan tanggal di dalam masing-masing project (terbaru ke terlama)
    for (const group of groups) {
      group.items.sort((a, b) => {
        const tA = new Date(a.tanggalLaporan || a.createdAt || 0).getTime();
        const tB = new Date(b.tanggalLaporan || b.createdAt || 0).getTime();
        return tB - tA;
      });
    }

    // Urutkan grup project berdasarkan laporan terbaru di project tersebut
    groups.sort((a, b) => b.latestTime - a.latestTime);

    return groups;
  })();

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-16 px-4 sm:px-6">
      {/* 1. HEADER UTAMA - MAROON MOTIF PROFESIONAL & INTERAKTIF */}
      <div className="group relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#800020] via-[#6e001b] to-[#4a0013] p-6 sm:p-8 text-white shadow-[0_20px_50px_rgba(128,0,32,0.25)] border border-rose-500/20 transition-all duration-500 hover:shadow-[0_25px_60px_rgba(128,0,32,0.35)] hover:border-rose-400/40">
        <div
          className="absolute inset-0 opacity-15 pointer-events-none mix-blend-overlay"
          style={{
            backgroundImage: `radial-gradient(circle at 2px 2px, rgba(255,255,255,0.8) 1px, transparent 0)`,
            backgroundSize: "24px 24px",
          }}
        />

        <div className="absolute -right-12 -top-12 w-64 h-64 bg-rose-500/20 rounded-full blur-3xl pointer-events-none group-hover:bg-rose-500/30 transition-all duration-700" />
        <div className="absolute left-1/3 -bottom-16 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-xl pointer-events-none" />

        <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_40%,rgba(255,255,255,0.05)_45%,rgba(255,255,255,0.1)_50%,transparent_55%)] pointer-events-none group-hover:translate-x-full transition-transform duration-1000 ease-out" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative">
              <div className="p-3.5 sm:p-4 bg-white/10 backdrop-blur-md text-white rounded-2xl border border-white/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] transition-transform duration-300 group-hover:scale-105 group-hover:bg-white/15">
                <FileText className="w-7 h-7 sm:w-8 sm:h-8 text-rose-100" />
              </div>
              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-400 border-2 border-[#800020] rounded-full shadow-sm animate-pulse" />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/15 text-[10px] font-bold uppercase tracking-wider text-rose-200 mb-1.5">
                <Sparkles className="w-3 h-3 text-amber-300" /> Rekam Laporan
                Kerja
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white drop-shadow-sm">
                History Laporan
              </h1>
              <p className="text-xs sm:text-sm text-rose-100/80 font-medium mt-0.5 max-w-md">
                Daftar riwayat laporan harian pekerjaan lapangan yang
                dikelompokkan per project dan berurut tanggal.
              </p>
            </div>
          </div>

          <div className="w-full md:w-auto relative z-10">
            <form method="GET" className="flex items-center gap-2 w-full">
              <div className="relative w-full md:w-72">
                <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-rose-200/70" />
                <input
                  type="text"
                  name="q"
                  defaultValue={searchQuery}
                  placeholder="Cari project atau kendala..."
                  className="w-full bg-black/20 backdrop-blur-xl border border-white/15 rounded-2xl pl-10 pr-4 py-3 text-xs sm:text-sm text-white placeholder:text-rose-200/60 shadow-inner focus:outline-none focus:ring-2 focus:ring-white/30 focus:bg-black/30 transition duration-300"
                />
              </div>
              <button
                type="submit"
                className="bg-white text-[#800020] hover:bg-rose-50 px-5 py-3 rounded-2xl text-xs sm:text-sm font-black shadow-md hover:shadow-lg transition active:scale-95 shrink-0 cursor-pointer"
              >
                Cari
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* 2. DAFTAR HISTORY TERPISAH PER PROJECT */}
      {groupedByProject.length > 0 ? (
        <div className="space-y-8">
          {groupedByProject.map((group) => (
            <section
              key={group.projectId}
              className="space-y-4 rounded-[28px] border border-gray-200/80 bg-gray-50/50 p-5 sm:p-6 shadow-sm"
            >
              {/* Header Grup Project */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-200/80">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#800020] text-white shadow-sm">
                    <FolderKanban className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-gray-900 tracking-tight">
                      {group.projectName}
                    </h2>
                    <p className="text-xs text-gray-500 font-medium">
                      Diurutkan berdasarkan tanggal laporan terbaru
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1 text-xs font-extrabold text-[#800020]">
                  {group.items.length} Laporan
                </span>
              </div>

              {/* Card Laporan di dalam Project */}
              <div className="space-y-4">
                {group.items.map((item: any) => {
                  const tanggalFormatted = new Date(
                    item.tanggalLaporan,
                  ).toLocaleDateString("id-ID", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  });

                  const totalTugas = item.detailPekerjaan?.length || 0;
                  const tugasSelesai =
                    item.detailPekerjaan?.filter((d: any) => d.isCompleted)
                      .length || 0;

                  return (
                    <div
                      key={item.id}
                      className="group relative bg-white p-6 rounded-3xl border border-gray-100/90 shadow-sm hover:shadow-xl hover:border-rose-200/80 transition-all duration-300 space-y-5 overflow-hidden"
                    >
                      <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-[#800020] to-rose-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="inline-flex items-center gap-1.5 text-xs bg-rose-50/80 text-[#800020] px-3.5 py-1.5 rounded-xl font-extrabold border border-rose-100/80 shadow-sm">
                            <Briefcase className="w-3.5 h-3.5" />
                            {group.projectName}
                          </span>
                          <span className="text-xs text-gray-500 flex items-center gap-1.5 font-semibold bg-gray-50 px-3.5 py-1.5 rounded-xl border border-gray-100">
                            <Calendar className="w-3.5 h-3.5 text-gray-400" />{" "}
                            {tanggalFormatted}
                          </span>
                        </div>

                        <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200/60 px-3 py-1.5 rounded-xl font-extrabold flex items-center gap-1.5 shadow-sm">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />{" "}
                          Selesai Dikirim
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 bg-gray-50/60 p-4 sm:p-5 rounded-2xl border border-gray-100/80 group-hover:bg-gray-50/90 transition-colors">
                        <div className="space-y-1">
                          <span className="font-extrabold text-gray-400 uppercase tracking-wider text-[10px]">
                            Jam Kerja & Helper
                          </span>
                          <p className="flex items-center gap-2 font-bold text-gray-800">
                            <Clock className="w-4 h-4 text-[#800020] shrink-0" />
                            <span>
                              {item.jamKerja} Jam Kerja{" "}
                              <span className="text-gray-400 font-normal">
                                ({item.jumlahTenagaBantu} Helper)
                              </span>
                            </span>
                          </p>
                        </div>

                        <div className="space-y-1">
                          <span className="font-extrabold text-gray-400 uppercase tracking-wider text-[10px]">
                            Progress Tugas
                          </span>
                          <p className="font-extrabold text-gray-900 flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm" />
                            <span>
                              <strong className="text-emerald-700">
                                {tugasSelesai} Selesai
                              </strong>{" "}
                              <span className="text-gray-400 font-normal">
                                dari {totalTugas} Total Tugas
                              </span>
                            </span>
                          </p>
                        </div>

                        <div className="space-y-1">
                          <span className="font-extrabold text-gray-400 uppercase tracking-wider text-[10px]">
                            Kendala Dilaporkan
                          </span>
                          <p className="text-gray-700 font-medium flex items-start gap-1.5">
                            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            <span
                              className={
                                item.laporanKendala
                                  ? "text-amber-900 font-semibold"
                                  : "text-gray-400 italic"
                              }
                            >
                              {item.laporanKendala ||
                                "Tidak ada kendala yang dicatat."}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-3 pt-1">
                        <DeleteLaporanButton id={item.id} />

                        <Link
                          href={`/dashboard/history/${item.id}`}
                          className="inline-flex items-center gap-2 text-xs font-black text-[#800020] bg-rose-50 hover:bg-[#800020] hover:text-white px-5 py-2.5 rounded-xl transition-all duration-300 shadow-sm hover:shadow-md active:scale-95"
                        >
                          <span>Lihat Detail</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-300" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="bg-white p-12 sm:p-16 rounded-3xl border border-dashed border-gray-200 shadow-sm text-center space-y-4">
          <div className="w-16 h-16 bg-rose-50 text-[#800020] rounded-2xl flex items-center justify-center mx-auto shadow-inner">
            <FileText className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-extrabold text-gray-900">
              Belum ada history laporan
            </p>
            <p className="text-xs text-gray-400 max-w-sm mx-auto font-medium">
              Laporan harian yang Anda kirimkan akan muncul secara otomatis di
              halaman ini.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
