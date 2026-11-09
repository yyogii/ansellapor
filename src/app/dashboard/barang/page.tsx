import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { submitBarangKurang, updateBarangStatus } from "./actions"; // <-- Menambahkan updateBarangStatus
import BarangKurangClient from "./BarangKurangClient";

export default async function BarangKurangPage() {
  const session = await getSession();
  const sessionData = session as any;
  const userId = sessionData?.id || sessionData?.userId;

  let listBarang: any[] = [];
  let listProject: any[] = [];

  try {
    if (userId) {
      const dataBarang = await db.laporanBarang.findMany({
        where: { teknisiId: userId },
        include: { project: true },
        orderBy: { createdAt: "desc" },
      });
      listBarang = JSON.parse(JSON.stringify(dataBarang || []));
    }

    const dataProject = await db.project.findMany({
      where: { status: "Aktif" },
      orderBy: { nama: "asc" },
    });
    listProject = JSON.parse(JSON.stringify(dataProject || []));
  } catch (err) {
    console.error("Gagal mengambil data barang kurang:", err);
  }

  return (
    <BarangKurangClient
      listProject={listProject}
      listBarang={listBarang}
      submitAction={submitBarangKurang}
      updateStatusAction={updateBarangStatus}
    />
  );
}
