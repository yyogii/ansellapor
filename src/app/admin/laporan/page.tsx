import { db } from "@/lib/db";
import AdminLaporanKendalaClient from "./AdminLaporanKendalaClient";

export const dynamic = "force-dynamic";

export default async function AdminLaporanKendalaPage() {
  try {
    const laporanList = await db.laporanKendala.findMany({
      include: {
        project: true,
        teknisi: true,
      },
      orderBy: { tanggalLaporan: "desc" },
    });

    const serializedLaporan = JSON.parse(JSON.stringify(laporanList || []));

    return <AdminLaporanKendalaClient initialLaporanList={serializedLaporan} />;
  } catch (error: any) {
    console.error("Gagal memuat data laporan kendala:", error);
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="bg-red-50 border border-red-200 rounded-3xl p-8 text-center space-y-3 shadow-xs">
          <h2 className="text-red-800 font-black text-base">
            Terjadi Kesalahan saat Memuat Data
          </h2>
          <p className="text-red-600 text-xs font-medium max-w-lg mx-auto leading-relaxed">
            {error?.message ||
              "Gagal mengambil data laporan kendala dari server database."}
          </p>
          <div className="pt-2">
            <span className="inline-block bg-white text-gray-700 border border-red-200 px-4 py-2 rounded-xl text-xs font-mono font-bold shadow-2xs">
              Tips: Jalankan &quot;npx prisma generate&quot; di terminal Anda
              jika baru mengubah skema.
            </span>
          </div>
        </div>
      </div>
    );
  }
}
