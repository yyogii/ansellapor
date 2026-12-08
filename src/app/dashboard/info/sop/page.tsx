import { cookies } from "next/headers";
import { db } from "@/lib/db";
import SopTeknisiClient, { SopItemData } from "./SopTeknisiClient";

export const dynamic = "force-dynamic";

function normalizeDivisi(val: unknown): string {
  return String(val ?? "")
    .trim()
    .toUpperCase();
}

export default async function SopTeknisiPage() {
  try {
    const cookieStore = await cookies();

    // Ambil divisi & identitas teknisi dari cookie (sesuaikan nama cookie jika berbeda)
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

    const rawItems = await db.sopItem.findMany({
      orderBy: { createdAt: "desc" },
    });

    // Filter ketat sesuai divisi teknisi agar tidak bocor ke divisi lain
    const filteredItems = rawItems.filter((item) => {
      const target = normalizeDivisi(item.divisiTarget);

      if (!target || target === "ALL" || target === "SEMUA") {
        return true;
      }

      if (!teknisiDivisi) {
        return false;
      }

      return target === teknisiDivisi;
    });

    const serializedItems: SopItemData[] = JSON.parse(
      JSON.stringify(filteredItems || []),
    );

    return (
      <SopTeknisiClient
        sopList={serializedItems}
        teknisiDivisi={teknisiDivisi || "UMUM"}
        teknisiNama={teknisiNama}
      />
    );
  } catch (error) {
    console.error("Gagal memuat SOP teknisi:", error);
    return (
      <div className="mx-auto max-w-4xl p-8 text-center">
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-xs sm:text-sm font-bold text-[#800020]">
          Terjadi kesalahan saat memuat SOP & Panduan K3.
        </div>
      </div>
    );
  }
}
