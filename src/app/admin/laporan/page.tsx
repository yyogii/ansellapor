import { db } from "@/lib/db";
import AdminLaporanKendalaClient from "./AdminLaporanKendalaClient";

export default async function AdminLaporanKendalaPage() {
  try {
    // Ambil data laporan kendala beserta relasi project dan teknisi
    const laporanList = await db.laporanKendala.findMany({
      include: {
        project: true,
        teknisi: true,
      },
      orderBy: { tanggalLaporan: "desc" },
    });

    const serializedLaporan = JSON.parse(JSON.stringify(laporanList || []));

    return <AdminLaporanKendalaClient initialLaporanList={serializedLaporan} />;
  } catch (error) {
    console.error("Gagal memuat data laporan kendala:", error);
    return (
      <div className="p-8 text-center text-red-600 font-bold">
        Terjadi kesalahan saat memuat data laporan kendala dari server.
      </div>
    );
  }
}
