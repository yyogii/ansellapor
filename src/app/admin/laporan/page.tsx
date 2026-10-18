import { db } from "@/lib/db";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, MapPin } from "lucide-react";

export default async function AdminLaporanKendalaPage() {
  // Ambil data laporan kendala beserta relasi project dan teknisi
  const laporanList = await db.laporanKendala.findMany({
    include: {
      project: true,
      teknisi: true,
    },
    orderBy: { tanggalLaporan: "desc" },
  });

  return (
    <div className="space-y-8 pb-12">
      {/* ================= HEADER BANNER MODERN ================= */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-8 text-white shadow-xl border border-rose-950/20">
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-md border border-white/10 shadow-2xs">
            <AlertTriangle className="h-7 w-7 text-rose-200" />
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-rose-200 backdrop-blur-md border border-white/10 shadow-2xs">
              Manajemen Kendala
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-white">
              Laporan Kendala Lapangan
            </h1>
            <p className="text-xs sm:text-sm text-rose-100/80 max-w-xl font-medium leading-relaxed">
              Pantau dan kelola kendala yang dilaporkan oleh teknisi di setiap
              project secara real-time.
            </p>
          </div>
        </div>
        {/* Dekorasi Cahaya Abstrak */}
        <div className="absolute -right-12 -bottom-12 h-48 w-48 rounded-full bg-rose-500/10 blur-3xl pointer-events-none"></div>
      </div>

      {/* ================= CONTAINER UTAMA ================= */}
      <div className="rounded-3xl border border-gray-200/80 bg-white p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-100 pb-5">
          <div>
            <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2.5">
              <div className="h-2.5 w-2.5 rounded-full bg-amber-500 shadow-2xs"></div>{" "}
              Daftar Semua Laporan Kendala
            </h2>
            <p className="text-xs text-gray-500 mt-1 font-medium">
              Total{" "}
              <span className="font-bold text-gray-800">
                {laporanList.length}
              </span>{" "}
              laporan kendala tercatat dalam sistem.
            </p>
          </div>
        </div>

        {/* TABEL DATA */}
        <div className="overflow-x-auto rounded-2xl border border-gray-200/80 shadow-2xs">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-200/60 text-gray-400 uppercase tracking-wider font-bold">
                <th className="py-4 px-4 w-12 text-center">No</th>
                <th className="py-4 px-4">Project & Lokasi</th>
                <th className="py-4 px-4">Teknisi Pelapor</th>
                <th className="py-4 px-4">Catatan Kendala</th>
                <th className="py-4 px-4">Tanggal</th>
                <th className="py-4 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {laporanList.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="text-center py-12 text-gray-400 italic font-medium"
                  >
                    Belum ada laporan kendala saat ini.
                  </td>
                </tr>
              ) : (
                laporanList.map((item: any, index: number) => {
                  let badgeStatus =
                    "bg-amber-50 text-amber-700 border border-amber-200/80";
                  if (item.status === "RESOLVED") {
                    badgeStatus =
                      "bg-emerald-50 text-emerald-700 border border-emerald-200/80";
                  }

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-gray-50/60 transition-colors align-top"
                    >
                      <td className="py-4 px-4 text-center font-bold text-gray-400">
                        {index + 1}
                      </td>
                      <td className="py-4 px-4">
                        <p className="font-bold text-gray-900 text-sm">
                          {item.project?.nama || "-"}
                        </p>
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-500 mt-1 font-medium">
                          <MapPin className="h-3.5 w-3.5 text-rose-600" />{" "}
                          {item.project?.lokasi || "-"}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <p className="font-bold text-gray-800">
                          {item.teknisi?.nama || "-"}
                        </p>
                        <p className="text-[11px] text-gray-400 font-medium">
                          @{item.teknisi?.username || "-"}
                        </p>
                      </td>
                      <td className="py-4 px-4 max-w-xs">
                        <p className="text-gray-700 whitespace-pre-line font-medium leading-relaxed">
                          {item.catatanKendala}
                        </p>
                      </td>
                      <td className="py-4 px-4 text-gray-500 font-medium">
                        {new Date(item.tanggalLaporan).toLocaleDateString(
                          "id-ID",
                          {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          },
                        )}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold shadow-2xs ${badgeStatus}`}
                        >
                          {item.status === "RESOLVED" ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <Clock className="h-3.5 w-3.5" />
                          )}
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
