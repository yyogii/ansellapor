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

  const rawItems = await db.sopItem.findMany({
    orderBy: { createdAt: "desc" },
  });

  const filtered = rawItems.filter((item) => {
    const target = normalizeDivisi(item.divisiTarget);
    if (!target || target === "ALL" || target === "SEMUA") {
      return true;
    }
    if (!cleanDivisi || cleanDivisi === "ALL") {
      return false;
    }
    return target === cleanDivisi;
  });

  return {
    divisi: cleanDivisi,
    items: JSON.parse(JSON.stringify(filtered || [])),
  };
}
