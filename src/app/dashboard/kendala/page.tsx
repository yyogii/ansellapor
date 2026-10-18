// src/app/dashboard/kendala/page.tsx
import { db } from "@/lib/db";
import KendalaListClient from "./KendalaListClient";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { notifyAllAdmins } from "@/lib/notification";

// Definisikan tipe data user/teknisi agar tidak error "implicitly has type 'any'"
interface TeknisiType {
  id: string;
  nama: string;
  role: string;
}

export default async function LaporanKendalaPage({
  searchParams,
}: {
  searchParams: Promise<{ projectId?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const requestedProjectId = resolvedSearchParams.projectId;

  // 1. Ambil cookie login atau ambil teknisi pertama yang ada
  let currentTeknisi: TeknisiType | null = null;
  try {
    const cookieStore = await cookies();
    const userId =
      cookieStore.get("userId")?.value || cookieStore.get("user_id")?.value;
    if (userId) {
      const foundUser = await db.user.findUnique({ where: { id: userId } });
      if (foundUser) {
        currentTeknisi = {
          id: foundUser.id,
          nama: foundUser.nama,
          role: foundUser.role,
        };
      }
    }
  } catch (e) {
    console.error(e);
  }

  if (!currentTeknisi) {
    const firstTeknisi = await db.user.findFirst({
      where: { role: "TEKNISI" },
    });
    if (firstTeknisi) {
      currentTeknisi = {
        id: firstTeknisi.id,
        nama: firstTeknisi.nama,
        role: firstTeknisi.role,
      };
    }
  }

  if (!currentTeknisi) {
    return (
      <div className="p-8 text-white bg-gray-900 min-h-screen">
        <h1 className="text-xl font-bold text-red-500">
          Tidak ada data Teknisi di database.
        </h1>
      </div>
    );
  }

  // 2. Ambil langsung semua project dari tabel project
  const allProjects = await db.project.findMany({
    orderBy: { createdAt: "desc" },
  });

  if (allProjects.length === 0) {
    return (
      <div className="p-8 text-white bg-gray-900 min-h-screen">
        <h1 className="text-xl font-bold text-red-500">
          Tabel Project di database Anda kosong!
        </h1>
      </div>
    );
  }

  // 3. Tentukan project aktif
  const currentProject =
    allProjects.find((p) => p.id === requestedProjectId) || allProjects[0];

  if (!requestedProjectId || requestedProjectId !== currentProject.id) {
    redirect(`/dashboard/kendala?projectId=${currentProject.id}`);
  }

  // 4. Ambil laporan kendala
  const rawKendala = await db.laporanKendala.findMany({
    where: { projectId: currentProject.id },
    include: { teknisi: true },
    orderBy: { tanggalLaporan: "desc" },
  });

  const daftarKendala = (rawKendala || []).map((item: any) => ({
    id: item.id,
    projectId: item.projectId,
    tanggal: item.tanggalLaporan
      ? new Date(item.tanggalLaporan).toISOString().split("T")[0]
      : "-",
    lokasi: item.lokasi || "-",
    deskripsiKendala: item.catatanKendala || "-",
    status: item.status || "OPEN",
    catatanAdmin: item.catatanAdmin || null,
    teknisiId: item.teknisiId,
    namaPelapor: item.teknisi?.nama || currentTeknisi!.nama,
  }));

  // 5. Server action buat kendala dengan tipe data jelas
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
        link: "/admin/laporan", // Sesuaikan dengan halaman daftar kendala di panel admin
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
      daftarKendala={daftarKendala}
      teknisi={{
        id: currentTeknisi.id,
        nama: currentTeknisi.nama,
      }}
      currentProjectId={currentProject.id}
      createKendalaAction={handleCreateKendala}
    />
  );
}
