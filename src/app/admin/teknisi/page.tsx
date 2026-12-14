import { db } from "@/lib/db";
import DaftarTeknisiClient from "./DaftarTeknisiClient";

export const dynamic = "force-dynamic";

export default async function DaftarTeknisiPage() {
  // Query database tetap mengikuti struktur asli.
  const [listProjectDb, teknisiList] = await Promise.all([
    db.project.findMany({
      select: {
        id: true,
        nama: true,
      },
      orderBy: {
        nama: "asc",
      },
    }),

    db.user.findMany({
      where: {
        role: "TEKNISI",
      },
      include: {
        projectAssignments: {
          include: {
            project: {
              include: {
                masterPekerjaan: true,
                laporanHarian: {
                  include: {
                    detailPekerjaan: true,
                  },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  // Menghitung status dan mengambil project teknisi.
  const dataTeknisi = teknisiList.map((t: any) => {
    const activeAssignment =
      t.projectAssignments?.find(
        (pa: any) => pa?.project?.status === "Aktif",
      ) ||
      t.projectAssignments?.[0] ||
      null;

    const project = activeAssignment?.project || null;

    let statusLabel = "Standby";

    if (t.status === "TIDAK_AKTIF" || t.isAktif === false) {
      statusLabel = "Tidak Aktif";
    } else if (activeAssignment && project?.status === "Aktif") {
      statusLabel = "Aktif";
    }

    return {
      id: t.id,
      nama: t.nama || "Tanpa Nama",
      username: t.username || t.email?.split("@")[0] || "-",
      noHp: t.noHp || "",
      foto: t.foto || null,
      divisi: (t.divisi || activeAssignment?.divisi || "Umum").trim(),
      jabatan: t.jabatan || "Teknisi",
      projectNama: project?.nama || "Belum ada project",
      projectLokasi: project?.lokasi || "-",
      status: statusLabel,
    };
  });

  // Statistik keseluruhan, bukan hanya hasil filter.
  const totalTeknisi = dataTeknisi.length;

  const totalProjectAktif = dataTeknisi.filter(
    (t) => t.status === "Aktif",
  ).length;

  const totalStandby = dataTeknisi.filter((t) => t.status === "Standby").length;

  const totalTidakAktif = dataTeknisi.filter(
    (t) => t.status === "Tidak Aktif",
  ).length;

  return (
    <DaftarTeknisiClient
      teknisiList={dataTeknisi}
      listProjectDb={listProjectDb}
      totalTeknisi={totalTeknisi}
      totalProjectAktif={totalProjectAktif}
      totalStandby={totalStandby}
      totalTidakAktif={totalTidakAktif}
    />
  );
}
