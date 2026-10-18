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
  Users,
  Briefcase,
  AlertCircle,
} from "lucide-react";
import DeleteLaporanButton from "./DeleteLaporanButton";

export default async function HistoryLaporanPage({
  searchParams,
}: {
  searchParams: { q?: string; sort?: string };
}) {
  const session = await getSession();
  const sessionData = session as any;
  const userId = sessionData?.id || sessionData?.userId;

  const searchQuery = searchParams?.q || "";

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

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-16 px-4 sm:px-6">
      {/* Modern Maroon Gradient Banner Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-red-900 via-red-800 to-rose-900 p-6 sm:p-8 rounded-3xl shadow-xl text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center gap-4 relative z-10">
          <div className="p-3.5 bg-white/10 backdrop-blur-md text-white rounded-2xl border border-white/10 shadow-inner">
            <FileText className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              History Laporan
            </h1>
            <p className="text-xs sm:text-sm text-red-200 mt-1">
              Daftar riwayat laporan harian pekerjaan lapangan yang telah
              dikirimkan.
            </p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="w-full md:w-auto relative z-10">
          <form method="GET" className="flex items-center gap-2 w-full">
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
              <input
                type="text"
                name="q"
                defaultValue={searchQuery}
                placeholder="Cari project atau kendala..."
                className="w-full bg-white/95 backdrop-blur-sm border-0 rounded-2xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 shadow-md focus:outline-none focus:ring-2 focus:ring-white/50 transition"
              />
            </div>
            <button
              type="submit"
              className="bg-white text-red-900 hover:bg-red-50 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold shadow-md transition shrink-0"
            >
              Cari
            </button>
          </form>
        </div>
      </div>

      {/* List Container */}
      <div className="space-y-4">
        {historyList && historyList.length > 0 ? (
          historyList.map((item: any) => {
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
              item.detailPekerjaan?.filter((d: any) => d.isCompleted).length ||
              0;

            return (
              <div
                key={item.id}
                className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md hover:border-red-100 transition-all duration-300 space-y-5 group"
              >
                {/* Card Header */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs bg-red-50 text-red-700 px-3 py-1.5 rounded-xl font-bold border border-red-100/60">
                      <Briefcase className="w-3.5 h-3.5" />
                      {item.project?.nama || "Project Lapangan"}
                    </span>
                    <span className="text-xs text-gray-400 flex items-center gap-1.5 font-medium bg-gray-50 px-3 py-1.5 rounded-xl">
                      <Calendar className="w-3.5 h-3.5 text-gray-400" />{" "}
                      {tanggalFormatted}
                    </span>
                  </div>
                  <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-100/60 px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />{" "}
                    Selesai Dikirim
                  </span>
                </div>

                {/* Card Body Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 bg-gray-50/70 p-4 rounded-2xl border border-gray-100/80">
                  <div className="space-y-1">
                    <span className="font-semibold text-gray-500 uppercase tracking-wider text-[10px]">
                      Jam Kerja & Helper
                    </span>
                    <p className="flex items-center gap-1.5 font-medium text-gray-800">
                      <Clock className="w-4 h-4 text-red-600 shrink-0" />
                      {item.jamKerja} Jam Kerja ({item.jumlahTenagaBantu}{" "}
                      Helper)
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="font-semibold text-gray-500 uppercase tracking-wider text-[10px]">
                      Progress Tugas
                    </span>
                    <p className="font-bold text-gray-900 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-red-600"></span>
                      {tugasSelesai} Selesai dari {totalTugas} Total Tugas
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="font-semibold text-gray-500 uppercase tracking-wider text-[10px]">
                      Kendala Dilaporkan
                    </span>
                    <p className="text-gray-700 italic flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>
                        {item.laporanKendala ||
                          "Tidak ada kendala yang dicatat."}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="flex items-center justify-end gap-3 pt-1">
                  <DeleteLaporanButton id={item.id} />

                  <Link
                    href={`/dashboard/history/${item.id}`}
                    className="inline-flex items-center gap-2 text-xs font-bold text-gray-700 hover:text-white bg-gray-100 hover:bg-red-900 px-4 py-2.5 rounded-xl transition shadow-sm"
                  >
                    Lihat Detail{" "}
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white p-16 rounded-3xl border border-gray-100 shadow-sm text-center space-y-4">
            <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
              <FileText className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-gray-800">
                Belum ada history laporan
              </p>
              <p className="text-xs text-gray-400 max-w-sm mx-auto">
                Laporan harian yang Anda kirimkan akan muncul secara otomatis di
                halaman ini.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
