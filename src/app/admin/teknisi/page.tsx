import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import DaftarTeknisiClient, {
  type TeknisiItem,
  type ProjectOption,
} from "./DaftarTeknisiClient";

export const dynamic = "force-dynamic";

async function deleteTeknisiAction(id: string) {
  "use server";
  const cleanId = String(id || "").trim();
  if (!cleanId) {
    throw new Error("ID teknisi tidak valid.");
  }

  const existing = await db.user.findUnique({
    where: { id: cleanId },
    select: { id: true, role: true },
  });

  if (!existing || existing.role !== "TEKNISI") {
    throw new Error("Data teknisi tidak ditemukan.");
  }

  await db.user.delete({
    where: { id: cleanId },
  });

  revalidatePath("/admin/teknisi");
}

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
    const activeAssignments = (t.projectAssignments ?? []).filter(
      (pa: any) => String(pa?.project?.status ?? "").toLowerCase() === "aktif",
    );

    const activeAssignment = activeAssignments[0] || null;
    const project = activeAssignment?.project || null;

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
      onDeleteTeknisi={deleteTeknisiAction}
    />
  );
}
