"use server";

import { db } from "@/lib/db";
import { Divisi } from "@prisma/client";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";

// --- ACTION TEKNISI ---
export async function createTeknisi(formData: FormData) {
  const nama = formData.get("nama") as string;
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;
  const noHp = formData.get("noHp") as string;
  const divisi = formData.get("divisi") as Divisi;

  await db.user.create({
    data: {
      nama,
      username,
      password,
      noHp,
      divisi,
      role: "TEKNISI",
    },
  });

  redirect("/admin/teknisi");
}

// --- ACTION PROJECT ---
export async function createProject(formData: FormData) {
  const nama = formData.get("nama") as string;
  const lokasi = formData.get("lokasi") as string;
  const quotationNumber = formData.get("quotationNumber") as string;
  const status = formData.get("status") as string;
  const tipe = (formData.get("tipe") as string) || "Standard"; // Menangkap field tipe

  if (!nama || !quotationNumber) {
    return;
  }

  // 1. Buat project baru di database dengan menyertakan field tipe
  const newProject = await db.project.create({
    data: {
      nama,
      lokasi,
      quotationNumber,
      tipe,
      status: status || "Aktif",
      targetHari: 30, // Default target hari jika tidak diisi
    },
  });

  // 2. Ambil seluruh data dari MasterPekerjaanGlobal untuk dimasukkan ke project ini secara default
  const globalTasks = await db.masterPekerjaanGlobal.findMany();

  // 3. Masukkan secara massal (bulk insert) ke tabel MasterPekerjaanProject
  if (globalTasks.length > 0) {
    const projectTasksData = globalTasks.map((task) => ({
      projectId: newProject.id,
      kategori: task.kategori,
      subKategori: task.subKategori,
      namaTugas: task.namaTugas,
    }));

    await db.masterPekerjaanProject.createMany({
      data: projectTasksData,
    });
  }

  redirect("/admin/project");
}

export async function logoutAction() {
  // 1. Hapus cookie session
  const cookieStore = await cookies();
  cookieStore.delete("session");

  // 2. Lakukan redirect ke halaman login
  redirect("/login");
}
