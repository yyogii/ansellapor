"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function updateProject(formData: FormData) {
  const id = formData.get("id") as string;
  const nama = formData.get("nama") as string;
  const quotationNumber = formData.get("quotationNumber") as string;
  const lokasi = formData.get("lokasi") as string;
  const targetHari = parseInt(formData.get("targetHari") as string) || 0;
  const tipe = formData.get("tipe") as string;
  const qty = (formData.get("qty") as string) || "1";
  const lokasiDetail = formData.get("lokasiDetail") as string;
  const status = formData.get("status") as string;
  const keterangan = formData.get("keterangan") as string;

  try {
    await db.project.update({
      where: { id },
      data: {
        nama,
        quotationNumber,
        lokasi,
        targetHari,
        tipe,
        qty,
        lokasiDetail,
        status,
        keterangan,
      },
    });
  } catch (error) {
    console.error("Gagal mengupdate project:", error);
    throw new Error("Gagal menyimpan perubahan project.");
  }

  revalidatePath("/admin/project");
  redirect("/admin/project");
}

export async function deleteProject(projectId: string) {
  try {
    await db.project.delete({
      where: { id: projectId },
    });

    revalidatePath("/admin/project");
    return { success: true, message: "Project berhasil dihapus." };
  } catch (error) {
    console.error("Gagal menghapus project:", error);
    return {
      success: false,
      message: "Gagal menghapus project dari database.",
    };
  }
}
