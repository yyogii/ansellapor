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
  const resolvedSearchParams = await searchParams;
  const requestedProjectId = resolvedSearchParams.projectId;

  // 1. Ambil session user aktif
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const currentTeknisi = {
    id: session.id,
    nama: session.nama,
    role: session.role || "TEKNISI",
  };

  const isAdmin =
    currentTeknisi.role === "ADMIN" || currentTeknisi.role === "SUPER_ADMIN";

  // 2. Ambil daftar project
  const allProjects = await db.project.findMany({
    orderBy: { createdAt: "desc" },
  });

  if (allProjects.length === 0) {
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

  // 3. Tentukan project aktif
  const currentProject =
    allProjects.find((p) => p.id === requestedProjectId) || allProjects[0];

  if (!requestedProjectId || requestedProjectId !== currentProject.id) {
    redirect(`/dashboard/kendala?projectId=${currentProject.id}`);
  }

  // 4. Filter Kueri: Jika TEKNISI, hanya ambil milik teknisi yang sedang login
  const kendalaWhereCondition: any = {
    projectId: currentProject.id,
  };
  const laporanHarianWhereCondition: any = {
    projectId: currentProject.id,
    catatanKendala: {
      not: null,
    },
  };

  if (!isAdmin) {
    kendalaWhereCondition.teknisiId = currentTeknisi.id;
    laporanHarianWhereCondition.teknisiId = currentTeknisi.id;
  }

  // 5. Fetch Kendala Khusus (LaporanKendala)
  const rawKendalaKhusus = await db.laporanKendala.findMany({
    where: kendalaWhereCondition,
    include: { teknisi: true },
    orderBy: { tanggalLaporan: "desc" },
  });

  // 6. Fetch Kendala dari Input Laporan Harian (LaporanHarian yang memuat kendala)
  const rawKendalaHarian = await db.laporanHarian.findMany({
    where: laporanHarianWhereCondition,
    include: { teknisi: true },
    orderBy: { createdAt: "desc" }, // Menggunakan createdAt agar sesuai skema Prisma LaporanHarian
  });

  // 7. Unifikasi Data dari Kedua Sumber
  const listKendalaKhususFormatted = (rawKendalaKhusus || []).map(
    (item: any) => ({
      id: item.id,
      projectId: item.projectId,
      tanggal: item.tanggalLaporan
        ? new Date(item.tanggalLaporan).toISOString().split("T")[0]
        : "-",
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
        item.catatanKendala.trim() !== "" &&
        item.catatanKendala !== "-",
    )
    .map((item: any) => {
      // Ambil nilai tanggal dari item.createdAt atau fallback ke item.tanggal jika berupa Date
      const dateVal = item.createdAt || item.tanggal;
      return {
        id: `harian-${item.id}`,
        projectId: item.projectId,
        tanggal: dateVal ? new Date(dateVal).toISOString().split("T")[0] : "-",
        lokasi: "Laporan Harian Kerja",
        deskripsiKendala: item.catatanKendala,
        status: "OPEN",
        catatanAdmin: null,
        teknisiId: item.teknisiId,
        namaPelapor: item.teknisi?.nama || currentTeknisi.nama,
        sumber: "LAPORAN_HARIAN" as const,
      };
    });

  // Gabung & Urutkan berdasarkan tanggal terbaru
  const combinedKendalaList = [
    ...listKendalaKhususFormatted,
    ...listKendalaHarianFormatted,
  ].sort(
    (a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime(),
  );

  // 8. Server Action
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
