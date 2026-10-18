"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";

// Fungsi helper untuk menghapus gambar dari Cloudinary berdasarkan URL
async function deleteCloudinaryImage(imageUrl: string) {
  try {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret || !imageUrl) return;

    // Menggunakan regex untuk mengambil public_id secara akurat dari URL Cloudinary
    // Contoh URL: https://res.cloudinary.com/ansellfoto/image/upload/v1711234567/laporan_foto/abc123xyz.jpg
    const regex = /\/upload\/(?:v\d+\/)?([^\.]+)/;
    const match = imageUrl.match(regex);

    if (!match || !match[1]) {
      console.log("Gagal mengekstrak public_id dari URL:", imageUrl);
      return;
    }

    const publicId = match[1];
    console.log("Mencoba menghapus Cloudinary public_id:", publicId);

    // Buat timestamp dan signature untuk autentikasi Cloudinary Admin API
    const timestamp = Math.round(new Date().getTime() / 1000);
    const stringToSign = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;

    // Buat SHA-1 hash menggunakan Web Crypto API di lingkungan Node.js / Next.js
    const encoder = new TextEncoder();
    const data = encoder.encode(stringToSign);
    const hashBuffer = await crypto.subtle.digest("SHA-1", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const signature = hashArray
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    const formData = new URLSearchParams();
    formData.append("public_id", publicId);
    formData.append("timestamp", timestamp.toString());
    formData.append("api_key", apiKey);
    formData.append("signature", signature);

    // Kirim request penghapusan ke Cloudinary Admin API
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`,
      {
        method: "POST",
        body: formData,
      },
    );

    const result = await response.json();
    console.log("Cloudinary Delete Result:", result);
  } catch (error) {
    console.error("Gagal menghapus foto dari Cloudinary:", error);
  }
}

export async function deleteLaporanHarian(laporanId: string) {
  try {
    const session = await getSession();
    if (!session) {
      throw new Error("Unauthorized: Sesi login tidak valid.");
    }

    const sessionData = session as any;
    const userId = sessionData.id || sessionData.userId || sessionData.sub;

    // 1. Ambil data laporan untuk mendapatkan URL foto dokumentasi
    const laporan = await db.laporanHarian.findFirst({
      where: {
        id: laporanId,
        teknisiId: userId, // Keamanan: pastikan hanya pemiliknya yang bisa hapus
      },
    });

    if (!laporan) {
      throw new Error(
        "Laporan tidak ditemukan atau Anda tidak memiliki akses.",
      );
    }

    // 2. Jika ada foto dokumentasi, hapus file fisiknya dari Cloudinary satu per satu
    if (laporan.fotoDokumentasi) {
      const urls = laporan.fotoDokumentasi.split(",").map((u) => u.trim());
      for (const url of urls) {
        await deleteCloudinaryImage(url);
      }
    }

    // 3. Hapus data dari database menggunakan transaksi Prisma
    await db.$transaction(async (tx) => {
      await tx.detailLaporanPekerjaan.deleteMany({
        where: { laporanHarianId: laporanId },
      });

      await tx.laporanHarian.delete({
        where: { id: laporanId },
      });
    });

    // Revalidate halaman history agar data ter-update otomatis
    revalidatePath("/dashboard/history");
    revalidatePath("/dashboard");

    return { success: true, message: "Laporan dan foto berhasil dihapus." };
  } catch (error: any) {
    console.error("Gagal menghapus laporan:", error);
    return {
      success: false,
      message: error.message || "Terjadi kesalahan saat menghapus laporan.",
    };
  }
}
