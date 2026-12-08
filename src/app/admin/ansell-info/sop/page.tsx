import { cookies } from "next/headers";
import { db } from "@/lib/db";
import SopTeknisiClient from "./SopTeknisiClient";

export const dynamic = "force-dynamic";

function normalizeDivisi(val: unknown): string {
  return String(val ?? "")
    .trim()
    .toUpperCase();
}

export default async function SopTeknisiPage() {
  try {
    const cookieStore = await cookies();

    // Ambil informasi teknisi dari cookie session (sesuaikan key cookie jika berbeda)
    const cookieDivisi =
      cookieStore.get("divisi")?.value ||
      cookieStore.get("userDivisi")?.value ||
      cookieStore.get("teknisiDivisi")?.value ||
      "";
    const cookieUserId =
      cookieStore.get("userId")?.value ||
      cookieStore.get("teknisiId")?.value ||
      "";

    let teknisiDivisi = normalizeDivisi(cookieDivisi);
    let teknisiNama = "Teknisi Lapangan";

    if (cookieUserId) {
      const teknisi = await db.user?.findUnique?.({
        where: { id: cookieUserId },
        select: { nama: true, divisi: true },
      });
      if (teknisi) {
        if (teknisi.nama) teknisiNama = teknisi.nama;
        if (teknisi.divisi) teknisiDivisi = normalizeDivisi(teknisi.divisi);
      }
    }

    // Ambil semua item SOP & K3 lalu filter ketat sesuai divisi teknisi
    const allSopItems = await db.sopItem.findMany({
      orderBy: { createdAt: "desc" },
    });

    const filteredSopItems = allSopItems.filter((item) => {
      const target = normalizeDivisi(item.divisiTarget);
      const kategori = normalizeDivisi(item.kategori);

      // Dokumen umum untuk semua divisi
      if (!target || target === "ALL" || target === "SEMUA") {
        return true;
      }

      // Jika divisi teknisi belum terbaca, jangan bocorkan dokumen khusus divisi lain
      if (!teknisiDivisi) {
        return false;
      }

      // SOP Divisi atau K3 yang ditargetkan ke divisi tertentu hanya muncul untuk divisi tsb
      if (
        kategori === "SOP_DIVISI" ||
        kategori === "K3" ||
        kategori === "SOP_ALL"
      ) {
        return target === teknisiDivisi;
      }

      return target === teknisiDivisi;
    });

    const serializedItems = JSON.parse(JSON.stringify(filteredSopItems || []));

    return (
      <SopTeknisiClient
        sopList={serializedItems}
        teknisiDivisi={teknisiDivisi || "UMUM"}
        teknisiNama={teknisiNama}
      />
    );
  } catch (error) {
    console.error("Gagal memuat SOP & K3 teknisi:", error);
    return (
      <div className="mx-auto max-w-4xl p-8 text-center">
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-xs sm:text-sm font-bold text-[#800020]">
          Terjadi kesalahan saat memuat SOP & Panduan K3.
        </div>
      </div>
    );
  }
}
