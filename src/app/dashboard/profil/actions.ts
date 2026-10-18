"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";

export async function logoutAction() {
  const cookieStore = await cookies();

  cookieStore.delete("session");
  cookieStore.delete("token");

  redirect("/login");
}

export async function updateProfile(formData: FormData) {
  const session = await getSession();
  const sessionData = session as any;
  const userId = sessionData?.id || sessionData?.userId;

  if (!userId) {
    throw new Error("Unauthorized: Sesi pengguna tidak valid.");
  }

  const nama = formData.get("nama") as string;
  const noHp = formData.get("noHp") as string;
  const alamat = formData.get("alamat") as string;

  try {
    await db.user.update({
      where: { id: userId },
      data: {
        nama,
        noHp: noHp || null,
        alamat: alamat || null,
      },
    });

    revalidatePath("/dashboard/profil");
  } catch (err) {
    console.error("Gagal memperbarui profil:", err);
    throw new Error("Gagal menyimpan perubahan profil.");
  }
}
