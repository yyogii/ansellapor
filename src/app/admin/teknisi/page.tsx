import { db } from "@/lib/db";
import DaftarTeknisiClient, {
  type TeknisiItem,
  type ProjectOption,
} from "./DaftarTeknisiClient";

export const dynamic = "force-dynamic";

export default async function DaftarTeknisiPage() {
  let listProjectDb: ProjectOption[] = [];
  let teknisiList: any[] = [];

  try {
    [listProjectDb, teknisiList] = await Promise.all([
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
  } catch (error) {
    console.error("Gagal memuat data daftar teknisi:", error);
  }

  const dataTeknisi: TeknisiItem[] = teknisiList.map((t: any) => {
    // Ambil HANYA assignment pada project yang benar-benar masih "Aktif"
    const activeAssignments = (t.projectAssignments ?? []).filter(
      (pa: any) => String(pa?.project?.status ?? "").toLowerCase() === "aktif",
    );

    const activeAssignment = activeAssignments[0] || null;
    const project = activeAssignment?.project || null;

    // Kumpulkan semua nama project aktif (jika teknisi punya >1 project aktif)
    const activeProjectNames = Array.from(
      new Set(
        activeAssignments
          .map((pa: any) => String(pa?.project?.nama ?? "").trim())
          .filter(Boolean),
      ),
    );

    let statusLabel: TeknisiItem["status"] = "Standby";

    if (t.status === "TIDAK_AKTIF" || t.isAktif === false) {
      statusLabel = "Tidak Aktif";
    } else if (activeAssignment && project) {
      statusLabel = "Aktif";
    }

    return {
      id: String(t.id),
      nama: t.nama || "Tanpa Nama",
      username: t.username || t.email?.split("@")[0] || "-",
      noHp: t.noHp || "",
      foto: t.foto || null,
      divisi: String(t.divisi || activeAssignment?.divisi || "Umum").trim(),
      jabatan: t.jabatan || "Teknisi",
      projectNama:
        activeProjectNames.length > 0
          ? activeProjectNames.join(", ")
          : "Belum ada project",
      projectLokasi: project?.lokasi || "-",
      status: statusLabel,
    };
  });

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
