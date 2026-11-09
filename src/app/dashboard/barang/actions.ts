"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { notifyAllAdmins } from "@/lib/notification";

const ADMIN_PAGE_PATH = "/admin/barang";
const TEKNISI_PAGE_PATH = "/dashboard/barang";

// ==========================================
// SERVER ACTION: SUBMIT BARANG KURANG (TEKNISI)
// ==========================================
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
    const satuan = (formData.get("satuan") as string) || "PCS";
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

    // Simpan ke database menggunakan Prisma (Status awal sesuai alur: "Kekurangan Barang")
    await db.laporanBarang.create({
      data: {
        projectId,
        teknisiId: userId,
        namaBarang,
        divisi: divisiBarang,
        jumlah,
        satuan, // Pastikan kolom satuan sudah ada di schema Prisma Anda
        fotoLampiran,
        status: "Kekurangan Barang",
      },
    });

    try {
      await notifyAllAdmins({
        title: "Pengajuan Barang Kurang Baru",
        message: `Teknisi mengajukan kekurangan barang "${namaBarang}" (Jumlah: ${jumlah} ${satuan}) untuk project terkait.`,
        link: ADMIN_PAGE_PATH,
      });
    } catch (notifError) {
      console.error("Gagal mengirim notifikasi admin:", notifError);
    }

    revalidatePath(TEKNISI_PAGE_PATH);
    revalidatePath(ADMIN_PAGE_PATH);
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

// ==========================================
// SERVER ACTION: UPDATE STATUS BARANG (ADMIN)
// ==========================================
export async function updateBarangStatus(formData: FormData) {
  try {
    const session = await getSession();
    if (!session) {
      return { success: false, error: "Unauthorized: Sesi login tidak valid." };
    }

    const sessionData = session as any;
    const userRole = sessionData.role;

    // Validasi hak akses admin
    if (userRole !== "ADMIN" && userRole !== "SUPERADMIN") {
      return {
        success: false,
        error: "Akses ditolak. Hanya admin yang dapat mengubah status.",
      };
    }

    const id = formData.get("id") as string;
    const status = formData.get("status") as string;
    const catatanAdmin = (formData.get("catatanAdmin") as string) || null;

    if (!id || !status) {
      return {
        success: false,
        error: "ID Laporan dan Status baru wajib diisi!",
      };
    }

    // Update status di database menggunakan Prisma
    await db.laporanBarang.update({
      where: { id },
      data: {
        status,
        catatanAdmin,
      },
    });

    // Revalidate cache agar halaman admin dan teknisi langsung ter-update
    revalidatePath(ADMIN_PAGE_PATH);
    revalidatePath(TEKNISI_PAGE_PATH);

    return { success: true };
  } catch (error: any) {
    console.error("Gagal memperbarui status barang:", error);
    return {
      success: false,
      error:
        error.message || "Terjadi kesalahan saat memperbarui status barang.",
    };
  }
}
