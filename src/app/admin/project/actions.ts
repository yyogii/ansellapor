"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

const DIVISIONS = ["Electrical", "Cages", "Ventilasi"] as const;

function hitungProgressProjectInternal(project: {
  masterPekerjaan?: { id: string; kategori?: string | null }[];
  teknisiList?: { teknisiId: string; divisi?: string | null }[];
  laporanHarian?: {
    teknisiId: string;
    detailPekerjaan?: { masterPekerjaanId: string; isCompleted: boolean }[];
  }[];
}) {
  const masterPekerjaan = project.masterPekerjaan || [];
  const teknisiList = project.teknisiList || [];
  const laporanHarian = project.laporanHarian || [];

  const divisionProgress: Record<string, number> = {};

  for (const divName of DIVISIONS) {
    const divTasks = masterPekerjaan.filter((mp) =>
      mp.kategori?.toLowerCase().includes(divName.toLowerCase()),
    );
    if (divTasks.length === 0) {
      divisionProgress[divName] = 0;
      continue;
    }

    const divTechIds = new Set(
      teknisiList
        .filter((t) => t.divisi?.toLowerCase().includes(divName.toLowerCase()))
        .map((t) => t.teknisiId),
    );

    const completedTaskIds = new Set<string>();
    for (const lap of laporanHarian) {
      if (!divTechIds.has(lap.teknisiId)) continue;
      for (const det of lap.detailPekerjaan || []) {
        if (det.isCompleted) completedTaskIds.add(det.masterPekerjaanId);
      }
    }

    divisionProgress[divName] = Math.min(
      100,
      Math.round((completedTaskIds.size / divTasks.length) * 100),
    );
  }

  const totalAccumulated = Math.round(
    (divisionProgress.Electrical +
      divisionProgress.Cages +
      divisionProgress.Ventilasi) /
      3,
  );

  return { divisionProgress, totalAccumulated };
}

export async function selesaikanProjectAction(projectId: string) {
  try {
    const project = await db.project.findUnique({
      where: { id: projectId },
      include: {
        teknisiList: true,
        masterPekerjaan: true,
        laporanHarian: {
          include: {
            detailPekerjaan: true,
          },
        },
      },
    });

    if (!project) {
      return { success: false, error: "Project tidak ditemukan." };
    }

    if (project.status === "Selesai") {
      return { success: true };
    }

    const { totalAccumulated } = hitungProgressProjectInternal(project);
    if (totalAccumulated < 100) {
      return {
        success: false,
        error: `Akumulasi progress masih ${totalAccumulated}%. Project baru bisa diselesaikan saat 100%.`,
      };
    }

    await db.project.update({
      where: { id: projectId },
      data: { status: "Selesai" },
    });

    revalidatePath("/admin/project");
    revalidatePath(`/admin/project/${projectId}`);
    revalidatePath("/admin/teknisi");

    return { success: true };
  } catch (error: any) {
    console.error("Gagal menyelesaikan project:", error);
    return {
      success: false,
      error: error?.message || "Terjadi kesalahan saat menyelesaikan project.",
    };
  }
}
