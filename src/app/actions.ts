"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// --- MANAJEMEN PROJECT (ADMIN) ---

export async function addProject(formData: FormData) {
  const nama = formData.get("nama") as string;
  const tipe = formData.get("tipe") as string;
  const quotationNumber = formData.get("quotationNumber") as string;
  const targetHari = parseInt(formData.get("targetHari") as string) || 0;
  const qty = (formData.get("qty") as string) || "1";
  const lokasi = formData.get("lokasi") as string;
  const keterangan = formData.get("keterangan") as string;

  if (!nama || !quotationNumber || !lokasi) {
    return;
  }

  await db.project.create({
    data: {
      nama,
      tipe,
      quotationNumber,
      targetHari,
      qty,
      lokasi,
      keterangan,
    },
  });

  // Refresh data di halaman dashboard otomatis
  revalidatePath("/");
}

export async function deleteProject(id: string) {
  await db.project.delete({
    where: { id },
  });
  revalidatePath("/");
}

// --- AUTENTIKASI ---

export async function logoutAction() {
  // 1. Hapus cookie session (gunakan await untuk Next.js versi terbaru)
  const cookieStore = await cookies();
  cookieStore.delete("session");

  // 2. Lakukan redirect ke halaman login
  redirect("/login");
}

// --- LAPORAN HARIAN & KENDALA (TEKNISI) ---

export async function submitLaporanHarian(formData: FormData) {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("session")?.value;

    // Ambil ID teknisi dari session
    const sessionData = sessionCookie ? JSON.parse(sessionCookie) : null;
    const teknisiId = sessionData?.id || sessionData?.userId;

    if (!teknisiId) {
      throw new Error("Sesi teknisi tidak valid.");
    }

    const projectId = formData.get("projectId") as string;
    const tanggalLaporanStr = formData.get("tanggalLaporan") as string;
    const jamKerja = parseFloat(formData.get("jamKerja") as string) || 0;
    const jumlahTenagaBantu =
      parseInt(formData.get("jumlahTenagaBantu") as string) || 0;
    const laporanKendalaText = formData.get("laporanKendala") as string;
    const catatanHarian = formData.get("catatanHarian") as string;
    const fotoDokumentasi = formData.get("fotoDokumentasi") as string;

    // Mengambil daftar ID checklist master pekerjaan yang dicentang
    const selectedMasterPekerjaanIds = formData.getAll(
      "masterPekerjaanIds",
    ) as string[];

    if (!projectId) {
      throw new Error("Project ID wajib dipilih.");
    }

    const tanggalLaporan = tanggalLaporanStr
      ? new Date(tanggalLaporanStr)
      : new Date();

    // Gunakan Transaction agar seluruh data tersimpan serentak dan aman
    await db.$transaction(async (tx) => {
      // 1. Simpan Laporan Harian Utama
      const laporanBaru = await tx.laporanHarian.create({
        data: {
          projectId,
          teknisiId,
          tanggalLaporan,
          jamKerja,
          jumlahTenagaBantu,
          laporanKendala: laporanKendalaText || null,
          catatanHarian: catatanHarian || null,
          fotoDokumentasi: fotoDokumentasi || null,
        },
      });

      // 2. Jika teknisi mengisi kendala, masukkan otomatis ke LaporanKendala agar muncul di Pusat Kendala
      if (laporanKendalaText && laporanKendalaText.trim() !== "") {
        await tx.laporanKendala.create({
          data: {
            projectId,
            teknisiId,
            lokasi: "Area Lapangan",
            tanggalLaporan,
            catatanKendala: laporanKendalaText,
            status: "OPEN",
          },
        });
      }

      // 3. Simpan daftar pekerjaan/checklist yang dipilih ke DetailLaporanPekerjaan
      if (selectedMasterPekerjaanIds && selectedMasterPekerjaanIds.length > 0) {
        const detailData = selectedMasterPekerjaanIds.map(
          (masterPekerjaanId) => ({
            laporanHarianId: laporanBaru.id,
            masterPekerjaanId: masterPekerjaanId,
            isCompleted: true,
          }),
        );

        await tx.detailLaporanPekerjaan.createMany({
          data: detailData,
        });
      }
    });

    // Refresh halaman dashboard dan history agar terupdate secara real-time
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/history");

    return { success: true, message: "Laporan harian berhasil dikirim!" };
  } catch (error: any) {
    console.error("Gagal submit laporan harian:", error);
    return {
      success: false,
      message: error.message || "Terjadi kesalahan pada server.",
    };
  }
}
