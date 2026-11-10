"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";

const ADMIN_PAGE_PATH = "/admin/barang";
const TEKNISI_PAGE_PATH = "/dashboard/barang";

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
