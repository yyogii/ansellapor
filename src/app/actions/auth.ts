"use server";

import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { createSession, logout as deleteSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export async function loginAction(prevState: any, formData: FormData) {
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;

  if (!username || !password) {
    return { error: "Username dan password wajib diisi" };
  }

  const user = await db.user.findUnique({
    where: { username },
  });

  if (!user) {
    return { error: "Username atau password salah" };
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    return { error: "Username atau password salah" };
  }

  await createSession({
    id: user.id,
    username: user.username,
    nama: user.nama,
    role: user.role,
    divisi: user.divisi,
  });

  // --- REDIRECT BERDASARKAN ROLE ---
  if (user.role === "ADMIN") {
    redirect("/admin");
  } else {
    redirect("/dashboard");
  }
}

export async function logoutAction() {
  await deleteSession();
  redirect("/login");
}
