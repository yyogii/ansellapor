import { db } from "@/lib/db";
import KendalaListClient from "./KendalaListClient";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { notifyAllAdmins } from "@/lib/notification";

export const dynamic = "force-dynamic";

export default async function LaporanKendalaPage({
  searchParams,
}: {
  searchParams: Promise<{ projectId?: string }>;
}) {
  // 1. Resolve searchParams secara aman
  const resolvedSearchParams = await searchParams;
  const requestedProjectId = resolvedSearchParams?.projectId;

  // 2. Ambil session user aktif
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const currentTeknisi = {
    id: session.id,
    nama: session.nama || "Teknisi",
    role: session.role || "TEKNISI",
  };

  const isAdmin =
    currentTeknisi.role === "ADMIN" || currentTeknisi.role === "SUPER_ADMIN";

  // 3. Ambil daftar project dari database
  let allProjects: any[] = [];
  try {
    allProjects = await db.project.findMany({
      orderBy: { createdAt: "desc" },
    });
  } catch (err) {
    console.error("Gagal mengambil data project:", err);
  }

  if (!allProjects || allProjects.length === 0) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-6">
        <div className="max-w-md rounded-3xl border border-rose-100 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            ⚠️
          </div>
          <h1 className="text-lg font-black text-slate-900">
            Project Tidak Ditemukan
          </h1>
          <p className="mt-2 text-xs font-medium text-slate-500">
            Belum ada project aktif yang terdaftar di database sistem
            ANSELLAPOR.
          </p>
        </div>
      </div>
    );
  }

  // 4. Tentukan project aktif
  const currentProject =
    allProjects.find((p) => p.id === requestedProjectId) || allProjects[0];

  if (!requestedProjectId || requestedProjectId !== currentProject.id) {
    redirect(`/dashboard/kendala?projectId=${currentProject.id}`);
  }

  // 5. Query Data Kendala Khusus (LaporanKendala) - Sangat Aman
  let rawKendalaKhusus: any[] = [];
  try {
    const whereKhusus: any = { projectId: currentProject.id };
    if (!isAdmin) {
      whereKhusus.teknisiId = currentTeknisi.id;
    }

    rawKendalaKhusus = await db.laporanKendala.findMany({
      where: whereKhusus,
      include: { teknisi: true },
      orderBy: { tanggalLaporan: "desc" },
    });
  } catch (err) {
    console.error("Error fetching LaporanKendala:", err);
  }

  // 6. Query Data Kendala dari Laporan Harian - Sangat Aman
  let rawKendalaHarian: any[] = [];
  try {
    const whereHarian: any = { projectId: currentProject.id };
    if (!isAdmin) {
      whereHarian.teknisiId = currentTeknisi.id;
    }

    rawKendalaHarian = await db.laporanHarian.findMany({
      where: whereHarian,
      include: { teknisi: true },
      orderBy: { createdAt: "desc" },
    });
  } catch (err) {
    console.error("Error fetching LaporanHarian:", err);
  }

  // 7. Safe Date Parser Helper (Menghindari RangeError: Invalid time value)
  const safeFormatDate = (dateVal: any) => {
    if (!dateVal) return "-";
    try {
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return "-";
      return d.toISOString().split("T")[0];
    } catch {
      return "-";
    }
  };

  // 8. Unifikasi Data
  const listKendalaKhususFormatted = (rawKendalaKhusus || []).map(
    (item: any) => ({
      id: item.id,
      projectId: item.projectId,
      tanggal: safeFormatDate(item.tanggalLaporan || item.createdAt),
      lokasi: item.lokasi || "Lokasi Project",
      deskripsiKendala: item.catatanKendala || "-",
      status: item.status || "OPEN",
      catatanAdmin: item.catatanAdmin || null,
      teknisiId: item.teknisiId,
      namaPelapor: item.teknisi?.nama || currentTeknisi.nama,
      sumber: "LAPORAN_KENDALA" as const,
    }),
  );

  const listKendalaHarianFormatted = (rawKendalaHarian || [])
    .filter(
      (item: any) =>
        item.catatanKendala &&
        typeof item.catatanKendala === "string" &&
        item.catatanKendala.trim() !== "" &&
        item.catatanKendala.trim() !== "-",
    )
    .map((item: any) => ({
      id: `harian-${item.id}`,
      projectId: item.projectId,
      tanggal: safeFormatDate(item.createdAt || item.tanggal),
      lokasi: "Laporan Harian Kerja",
      deskripsiKendala: item.catatanKendala,
      status: "OPEN",
      catatanAdmin: null,
      teknisiId: item.teknisiId,
      namaPelapor: item.teknisi?.nama || currentTeknisi.nama,
      sumber: "LAPORAN_HARIAN" as const,
    }));

  const combinedKendalaList = [
    ...listKendalaKhususFormatted,
    ...listKendalaHarianFormatted,
  ].sort((a, b) => {
    const timeA = a.tanggal !== "-" ? new Date(a.tanggal).getTime() : 0;
    const timeB = b.tanggal !== "-" ? new Date(b.tanggal).getTime() : 0;
    return timeB - timeA;
  });

  // 9. Server Action
  const teknisiId = currentTeknisi.id;
  const currentTeknisiNama = currentTeknisi.nama;

  async function handleCreateKendala(formData: {
    projectId: string;
    lokasi: string;
    catatanKendala: string;
  }) {
    "use server";

    await db.laporanKendala.create({
      data: {
        projectId: formData.projectId,
        teknisiId: teknisiId,
        lokasi: formData.lokasi,
        catatanKendala: formData.catatanKendala,
        status: "OPEN",
        tanggalLaporan: new Date(),
      },
    });

    try {
      await notifyAllAdmins({
        title: "Laporan Kendala Baru",
        message: `Teknisi ${currentTeknisiNama} melaporkan kendala di lokasi "${formData.lokasi}": "${formData.catatanKendala}"`,
        link: "/admin/laporan",
      });
    } catch (notifError) {
      console.error("Gagal mengirim notifikasi admin:", notifError);
    }

    revalidatePath(`/dashboard/kendala?projectId=${formData.projectId}`);
  }

  return (
    <KendalaListClient
      projects={allProjects.map((p) => ({
        id: p.id,
        nama: p.nama,
        lokasi: p.lokasi || "",
      }))}
      daftarKendala={combinedKendalaList}
      teknisi={{
        id: currentTeknisi.id,
        nama: currentTeknisi.nama,
      }}
      currentProjectId={currentProject.id}
      createKendalaAction={handleCreateKendala}
    />
  );
}
