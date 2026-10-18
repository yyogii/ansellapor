"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function submitLaporanHarian(formData: FormData) {
  let redirectUrl = "/dashboard/history";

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

    const projectId = formData.get("projectId") as string;
    const tanggal = formData.get("tanggal") as string;

    const jamKerjaInput = formData.get("jamKerja");
    const jamKerja = jamKerjaInput ? parseFloat(jamKerjaInput as string) : 8.0;

    const helperInput = formData.get("jumlahHelper");
    const jumlahTenagaBantu = helperInput
      ? parseInt(helperInput as string, 10)
      : 0;

    const laporanKendala = (formData.get("kendala") as string) || null;
    const catatanHarian = (formData.get("catatanHarian") as string) || null;
    const pekerjaanIds = formData.getAll("pekerjaanIds") as string[];

    if (!projectId || !tanggal) {
      throw new Error("Project dan Tanggal Laporan wajib diisi!");
    }

    // --- PROSES UPLOAD MULTI-FOTO KE CLOUDINARY ---
    const rawFotos = formData.getAll("fotoDokumentasi") as File[];
    const uploadedUrls: string[] = [];

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const uploadPreset =
      process.env.CLOUDINARY_UPLOAD_PRESET ||
      process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ||
      "laporan_foto";

    for (const rawFoto of rawFotos) {
      if (rawFoto && rawFoto.size > 0) {
        if (!rawFoto.type.startsWith("image/")) {
          throw new Error("File dokumentasi harus berupa gambar!");
        }

        const arrayBuffer = await rawFoto.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const fileBase64 = `data:${rawFoto.type};base64,${buffer.toString("base64")}`;

        if (cloudName) {
          const dataUpload = new FormData();
          dataUpload.append("file", fileBase64);
          dataUpload.append("upload_preset", uploadPreset);

          const uploadResponse = await fetch(
            `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
            {
              method: "POST",
              body: dataUpload,
            },
          );

          const uploadResult = await uploadResponse.json();
          if (uploadResponse.ok && uploadResult.secure_url) {
            uploadedUrls.push(uploadResult.secure_url);
          } else {
            throw new Error(
              uploadResult.error?.message ||
                "Gagal mengunggah foto ke Cloudinary.",
            );
          }
        } else {
          console.warn(
            "CLOUDINARY_CLOUD_NAME belum disetel di environment variables.",
          );
        }
      }
    }

    // Gabungkan URL foto dengan koma jika ada lebih dari satu, atau jadikan null jika kosong
    const fotoDokumentasi =
      uploadedUrls.length > 0 ? uploadedUrls.join(",") : null;

    // --- VALIDASI PENTING: Cek duplikasi tanggal untuk project & teknisi yang sama ---
    const existingReport = await db.laporanHarian.findFirst({
      where: {
        projectId,
        teknisiId: userId,
        tanggalLaporan: new Date(tanggal),
      },
    });

    if (existingReport) {
      throw new Error(
        `Laporan untuk tanggal ${tanggal} sudah pernah dikirimkan.`,
      );
    }

    // Transaksi Database untuk Laporan Utama dan Detail
    await db.$transaction(async (tx) => {
      const laporanBaru = await tx.laporanHarian.create({
        data: {
          projectId,
          teknisiId: userId,
          tanggalLaporan: new Date(tanggal),
          jamKerja: isNaN(jamKerja) ? 8.0 : jamKerja,
          jumlahTenagaBantu: isNaN(jumlahTenagaBantu) ? 0 : jumlahTenagaBantu,
          laporanKendala,
          catatanHarian,
          fotoDokumentasi, // Menyimpan URL Cloudinary (bisa banyak dipisahkan koma) ke database
        },
      });

      if (pekerjaanIds && pekerjaanIds.length > 0) {
        for (const masterPekerjaanId of pekerjaanIds) {
          const statusPilihan =
            (formData.get(`status_${masterPekerjaanId}`) as string) ||
            "SEDANG_DIKERJAKAN";

          const isSelesai = statusPilihan === "SELESAI";

          await tx.detailLaporanPekerjaan.create({
            data: {
              laporanHarianId: laporanBaru.id,
              masterPekerjaanId,
              isCompleted: isSelesai,
            },
          });
        }
      }
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/history");
    revalidatePath("/dashboard/input");

    // Pindahkan redirect ke dalam blok try agar Next.js bisa mengeksekusi navigasi dengan benar
    redirect(redirectUrl);
  } catch (error: any) {
    // Abaikan jika error yang ditangkap adalah error bawaan redirect Next.js
    if (error?.message?.includes("NEXT_REDIRECT")) {
      throw error;
    }

    console.error("Gagal menyimpan laporan harian:", error);
    throw new Error(
      error.message || "Terjadi kesalahan saat menyimpan laporan.",
    );
  }
}
