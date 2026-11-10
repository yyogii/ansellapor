import { db } from "@/lib/db";
import { updateBarangStatus } from "./actions"; // Pastikan action update status sudah ada atau gunakan action yang sama
import AdminBarangKurangClient from "./AdminBarangKurangClient";

export default async function AdminBarangKurangPage() {
  try {
    // Ambil seluruh project yang aktif beserta laporan barang kurang di dalamnya
    const projects = await db.project.findMany({
      where: { status: "Aktif" },
      include: {
        laporanBarang: {
          include: {
            teknisi: true,
          },
          orderBy: { tanggalPengajuan: "desc" },
        },
      },
      orderBy: { nama: "asc" },
    });

    const serializedProjects = JSON.parse(JSON.stringify(projects || []));

    return <AdminBarangKurangClient listProjects={serializedProjects} />;
  } catch (error) {
    console.error("Gagal memuat data admin barang kurang:", error);
    return (
      <div className="p-8 text-center text-red-600 font-bold">
        Terjadi kesalahan saat memuat data dari server.
      </div>
    );
  }
}
