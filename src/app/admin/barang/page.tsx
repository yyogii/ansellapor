import { db } from "@/lib/db";
import AdminBarangKurangClient from "./AdminBarangKurangClient";

export const dynamic = "force-dynamic";

export default async function AdminBarangKurangPage() {
  try {
    // Ambil seluruh project yang aktif beserta laporan barang kurang di dalamnya
    const projects = await db.project.findMany({
      where: {
        status: {
          in: ["Aktif", "AKTIF", "aktif"],
        },
      },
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
      <div className="mx-auto max-w-4xl p-8 text-center">
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-xs sm:text-sm font-bold text-[#800020]">
          Terjadi kesalahan saat memuat data pengajuan barang kurang dari
          server.
        </div>
      </div>
    );
  }
}
