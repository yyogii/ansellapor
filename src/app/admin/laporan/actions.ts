"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function updateKendalaStatus(formData: FormData) {
  try {
    const id = formData.get("id") as string;
    const status = formData.get("status") as string; // Menerima tipe String dengan bebas
    const catatanAdmin = (formData.get("catatanAdmin") as string) || null;

    if (!id || !status) {
      return { success: false, error: "ID dan Status wajib diisi!" };
    }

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
