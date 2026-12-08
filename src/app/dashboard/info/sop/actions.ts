"use server";

import { db } from "@/lib/db";
import type { SopItemData } from "./SopTeknisiClient";

function normalizeDivisi(val: unknown): string {
  const raw = String(val ?? "")
    .trim()
    .toUpperCase();

  if (!raw) return "";
  if (raw.includes("VENTIL")) return "VENTILASI";
  if (raw.includes("ELEC")) return "ELECTRICAL";
  if (raw.includes("CAGE")) return "CAGES";
  if (raw === "ALL" || raw === "SEMUA") return "ALL";
  return raw;
}

export async function getSopByDivisiAction(divisiInput: string): Promise<{
  divisi: string;
  items: SopItemData[];
}> {
  const cleanDivisi = normalizeDivisi(divisiInput);

  try {
    const rawItems = await db.sopItem.findMany({
      orderBy: { createdAt: "desc" },
    });

    const filtered: SopItemData[] = rawItems
      .filter((item) => {
        const target = normalizeDivisi(item.divisiTarget);
        if (!target || target === "ALL" || target === "SEMUA") {
          return true;
        }
        if (!cleanDivisi || cleanDivisi === "ALL") {
          return false;
        }
        return target === cleanDivisi;
      })
      .map((item) => ({
        id: item.id,
        judul: item.judul,
        kategori: item.kategori,
        divisiTarget: item.divisiTarget,
        linkFile: item.linkFile,
        deskripsi: item.deskripsi,
        createdAt:
          item.createdAt instanceof Date
            ? item.createdAt.toISOString()
            : item.createdAt,
      }));

    return {
      divisi: cleanDivisi,
      items: filtered,
    };
  } catch (error) {
    console.error("Gagal mengambil SOP berdasarkan divisi:", error);
    return {
      divisi: cleanDivisi,
      items: [],
    };
  }
}
