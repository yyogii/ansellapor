import { db } from "@/lib/db";
import Link from "next/link";
import { Plus } from "lucide-react";
import AdminProjectDashboardClient from "@/components/AdminProjectDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminProjectPage() {
  let projects: any[] = [];

  try {
    projects = await db.project.findMany({
      include: {
        teknisiList: {
          include: {
            teknisi: true,
          },
        },
        masterPekerjaan: true,
        laporanHarian: {
          include: {
            teknisi: true,
            detailPekerjaan: {
              include: {
                masterPekerjaan: true,
              },
            },
          },
          orderBy: {
            tanggalLaporan: "asc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  } catch (error) {
    console.error("Gagal mengambil data project:", error);
  }

  // Hitung assignment project yang masih "Aktif" per teknisi
  const activeAssignmentsByTeknisi: Record<
    string,
    { projectId: string; projectNama: string }[]
  > = {};

  for (const proj of projects) {
    if (String(proj.status || "").toLowerCase() !== "aktif") continue;
    for (const assign of proj.teknisiList || []) {
      const techId = assign.teknisiId;
      if (!activeAssignmentsByTeknisi[techId]) {
        activeAssignmentsByTeknisi[techId] = [];
      }
      activeAssignmentsByTeknisi[techId].push({
        projectId: proj.id,
        projectNama: proj.nama,
      });
    }
  }

  const serializedProjects = JSON.parse(JSON.stringify(projects || []));
  const serializedAssignments = JSON.parse(
    JSON.stringify(activeAssignmentsByTeknisi),
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 sm:space-y-8 pb-12 font-sans px-2 sm:px-0">
      {/* ================= HEADER BANNER ================= */}
      <div className="relative flex flex-col gap-6 overflow-hidden rounded-[24px] sm:rounded-[30px] border border-rose-950/25 bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-6 sm:p-8 text-white shadow-xl lg:flex-row lg:items-center lg:justify-between">
        <div className="relative z-10 space-y-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[11px] sm:text-xs font-semibold text-rose-200 shadow-sm backdrop-blur-md">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            Sistem Manajemen Data
          </span>

          <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-white">
            Manajemen Project
          </h1>

          <p className="max-w-xl text-xs font-medium leading-relaxed text-rose-100/80 sm:text-sm">
            Kelola seluruh project konstruksi, pemantauan progress modul aktif,
            dan penugasan teknisi lapangan dengan mudah.
          </p>
        </div>

        <Link
          href="/admin/project/tambah"
          className="relative z-10 inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-2.5 rounded-2xl bg-white px-5 sm:px-6 py-3 text-xs sm:text-sm font-extrabold text-[#800020] shadow-lg transition-all hover:scale-[1.02] hover:bg-rose-50 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          Tambah Project Baru
        </Link>

        <div className="pointer-events-none absolute -bottom-12 -right-12 h-48 w-48 rounded-full bg-rose-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -top-20 h-48 w-48 rounded-full bg-white/5 blur-3xl" />
      </div>

      <AdminProjectDashboardClient
        projects={serializedProjects}
        activeAssignmentsByTeknisi={serializedAssignments}
      />
    </div>
  );
}
