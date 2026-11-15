"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { StatusKendala } from "@prisma/client";

export async function updateKendalaStatus(formData: FormData) {
  try {
    const id = formData.get("id") as string;
    const statusStr = formData.get("status") as string;
    const catatanAdmin = (formData.get("catatanAdmin") as string) || null;

    if (!id || !statusStr) {
      return { success: false, error: "ID dan Status wajib diisi!" };
    }

    // Pastikan casting ke tipe StatusKendala enum
    const status = statusStr as StatusKendala;

    await db.laporanKendala.update({
      where: { id },
      data: {
        status,
        catatanAdmin,
      },
    });

    revalidatePath("/admin/laporan");
    revalidatePath("/dashboard/laporan");

    return { success: true };
  } catch (error: any) {
    console.error("Gagal memperbarui status kendala:", error);
    return {
      success: false,
      error:
        error.message || "Terjadi kesalahan sistem saat memperbarui status.",
    };
  }
}
