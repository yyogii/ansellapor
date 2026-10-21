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
      return { success: false, error: "Unauthorized: Sesi login tidak valid." };
    }

    const sessionData = session as any;
    const userId = sessionData.id || sessionData.userId || sessionData.sub;

    if (!userId) {
      return {
        success: false,
        error: "Sesi pengguna tidak valid, silakan login ulang.",
      };
    }

    // Ambil data user dari database untuk mendapatkan 'divisi'-nya
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { divisi: true, role: true },
    });

    if (!user) {
      return {
        success: false,
        error: "Data pengguna tidak ditemukan di database.",
      };
    }

    const projectId = formData.get("projectId") as string;
    const namaBarang = formData.get("namaBarang") as string;
    const jumlahStr = formData.get("jumlah") as string;
    const satuan = (formData.get("satuan") as string) || "PCS"; // Menangkap input satuan baru
    const fotoLampiran = (formData.get("fotoLampiran") as string) || null;

    if (!projectId || !namaBarang || !jumlahStr) {
      return {
        success: false,
        error: "Project, Nama Barang, dan Jumlah wajib diisi!",
      };
    }

    const jumlah = parseInt(jumlahStr, 10);
    if (isNaN(jumlah) || jumlah <= 0) {
      return {
        success: false,
        error: "Jumlah barang harus berupa angka yang valid!",
      };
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
        // Jika schema prisma Anda memiliki kolom 'satuan', aktifkan baris bawah ini:
        // satuan,
        fotoLampiran,
        status: "KURANG",
      },
    });

    try {
      await notifyAllAdmins({
        title: "Pengajuan Barang Kurang Baru",
        message: `Teknisi mengajukan kekurangan barang "${namaBarang}" (Jumlah: ${jumlah} ${satuan}) untuk project terkait.`,
        link: "/admin/barang",
      });
    } catch (notifError) {
      console.error("Gagal mengirim notifikasi admin:", notifError);
    }

    revalidatePath("/dashboard/barang");
    revalidatePath("/dashboard");

    return { success: true };
  } catch (error: any) {
    console.error("Gagal mengajukan barang kurang:", error);
    return {
      success: false,
      error:
        error.message || "Terjadi kesalahan saat mengajukan barang kurang.",
    };
  }
}
