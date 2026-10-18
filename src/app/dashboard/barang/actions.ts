"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { notifyAllAdmins } from "@/lib/notification";

export async function submitBarangKurang(formData: FormData) {
  try {
    const session = await getSession();
    if (!session) {
      throw new Error("Unauthorized: Sesi login tidak valid.");
    }

    const sessionData = session as any;
    const userId = sessionData.id || sessionData.userId || sessionData.sub;

    if (!userId) {
      throw new Error("Sesi pengguna tidak valid, silakan login ulang.");
    }

    // Ambil data user dari database untuk mendapatkan 'divisi'-nya
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { divisi: true, role: true },
    });

    if (!user) {
      throw new Error("Data pengguna tidak ditemukan di database.");
    }

    const projectId = formData.get("projectId") as string;
    const namaBarang = formData.get("namaBarang") as string;
    const jumlahStr = formData.get("jumlah") as string;
    const fotoLampiran = (formData.get("fotoLampiran") as string) || null;

    if (!projectId || !namaBarang || !jumlahStr) {
      throw new Error("Project, Nama Barang, dan Jumlah wajib diisi!");
    }

    const jumlah = parseInt(jumlahStr, 10);
    if (isNaN(jumlah) || jumlah <= 0) {
      throw new Error("Jumlah barang harus berupa angka yang valid!");
    }

    const divisiBarang = user.divisi || "ELECTRICAL";

    // Simpan ke database menggunakan Prisma
    await db.laporanBarang.create({
      data: {
        projectId,
        teknisiId: userId,
        namaBarang,
        divisi: divisiBarang,
        jumlah,
        fotoLampiran,
        status: "KURANG",
      },
    });

    try {
      await notifyAllAdmins({
        title: "Pengajuan Barang Kurang Baru",
        message: `Teknisi mengajukan kekurangan barang "${namaBarang}" (Jumlah: ${jumlah}) untuk project terkait.`,
        link: "/admin/barang", // Sesuaikan link tujuan di panel admin jika diperlukan
      });
    } catch (notifError) {
      console.error("Gagal mengirim notifikasi admin:", notifError);
    }

    console.log("Pengajuan barang kurang berhasil disimpan.");

    revalidatePath("/dashboard/barang");
    revalidatePath("/dashboard");
  } catch (error: any) {
    // Jangan tangkap error redirect Next.js
    if (error.message?.includes("NEXT_REDIRECT")) {
      throw error;
    }

    console.error("Gagal mengajukan barang kurang:", error);
    throw new Error(
      error.message || "Terjadi kesalahan saat mengajukan barang kurang.",
    );
  }

  // Pindahkan redirect ke sini (di luar try-catch) agar aman
  redirect("/dashboard/barang");
}
