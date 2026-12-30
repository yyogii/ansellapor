"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

type BaseDivision = "ELECTRICAL" | "CAGES" | "VENTILASI";

interface TaskWithCategory {
  id: string;
  kategori?: string | null;
  subKategori?: string | null;
}

function normalize(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toUpperCase();
}

function parseCustomCategoryName(subKategori?: string | null): string | null {
  const clean = normalize(subKategori);
  if (!clean.startsWith("CAT:")) return null;
  const parts = clean.split(":").filter(Boolean);
  return parts[1] || null;
}

function toBaseDivision(raw?: string | null): BaseDivision {
  const upper = normalize(raw);
  if (upper.includes("CAGE")) return "CAGES";
  if (upper.includes("VENT")) return "VENTILASI";
  return "ELECTRICAL";
}

function hitungProgressProjectInternal(project: {
  masterPekerjaan?: TaskWithCategory[];
  teknisiList?: { teknisiId: string; divisi?: string | null }[];
  laporanHarian?: {
    teknisiId: string;
    detailPekerjaan?: { masterPekerjaanId: string; isCompleted: boolean }[];
  }[];
}) {
  const masterPekerjaan = project.masterPekerjaan || [];
  const teknisiList = project.teknisiList || [];
  const laporanHarian = project.laporanHarian || [];

  const completedTaskIds = new Set<string>();
  for (const lap of laporanHarian) {
    for (const det of lap.detailPekerjaan || []) {
      if (det.isCompleted && det.masterPekerjaanId) {
        completedTaskIds.add(String(det.masterPekerjaanId));
      }
    }
  }

  // Kelompokkan modul/kategori aktif dari masterPekerjaan (termasuk CAT:...)
  const moduleBuckets = new Map<
    string,
    {
      key: string;
      label: string;
      isCustom: boolean;
      baseDivision: BaseDivision;
      taskIds: Set<string>;
    }
  >();

  for (const mp of masterPekerjaan) {
    const customName = parseCustomCategoryName(mp.subKategori);
    const baseDivision = toBaseDivision(mp.kategori);
    const key = customName ? `CAT:${customName}` : baseDivision;
    const label = customName
      ? customName.replace(/_/g, " ")
      : baseDivision === "ELECTRICAL"
        ? "Electrical"
        : baseDivision === "CAGES"
          ? "Cages"
          : "Ventilasi";

    const current = moduleBuckets.get(key) ?? {
      key,
      label,
      isCustom: Boolean(customName),
      baseDivision,
      taskIds: new Set<string>(),
    };

    if (mp.id) {
      current.taskIds.add(String(mp.id));
    }
    moduleBuckets.set(key, current);
  }

  // Fallback jika belum ada masterPekerjaan: pakai divisi teknisi yang ditugaskan
  if (moduleBuckets.size === 0 && teknisiList.length > 0) {
    for (const tech of teknisiList) {
      const baseDivision = toBaseDivision(tech.divisi);
      if (!moduleBuckets.has(baseDivision)) {
        moduleBuckets.set(baseDivision, {
          key: baseDivision,
          label:
            baseDivision === "ELECTRICAL"
              ? "Electrical"
              : baseDivision === "CAGES"
                ? "Cages"
                : "Ventilasi",
          isCustom: false,
          baseDivision,
          taskIds: new Set<string>(),
        });
      }
    }
  }

  const modules = Array.from(moduleBuckets.values());
  const divisionProgress: Record<string, number> = {};

  for (const mod of modules) {
    const totalTasks = mod.taskIds.size;
    if (totalTasks === 0) {
      divisionProgress[mod.label] = 0;
      continue;
    }

    let doneCount = 0;
    for (const taskId of mod.taskIds) {
      if (completedTaskIds.has(taskId)) {
        doneCount += 1;
      }
    }

    divisionProgress[mod.label] = Math.min(
      100,
      Math.round((doneCount / totalTasks) * 100),
    );
  }

  const totalAccumulated =
    modules.length > 0
      ? Math.min(
          100,
          Math.round(
            modules.reduce(
              (sum, mod) => sum + (divisionProgress[mod.label] ?? 0),
              0,
            ) / modules.length,
          ),
        )
      : 0;

  return {
    divisionProgress,
    totalAccumulated,
    activeModuleCount: modules.length,
  };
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

    const { totalAccumulated, activeModuleCount } =
      hitungProgressProjectInternal(project);

    if (activeModuleCount === 0) {
      return {
        success: false,
        error: "Project belum memiliki kategori atau modul pekerjaan aktif.",
      };
    }

    if (totalAccumulated < 100) {
      return {
        success: false,
        error: `Akumulasi progress masih ${totalAccumulated}% (dari ${activeModuleCount} kategori aktif). Project baru bisa diselesaikan saat 100%.`,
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
