import { cookies } from "next/headers";
import { db } from "@/lib/db";
import SopTeknisiClient, { SopItemData } from "./SopTeknisiClient";

export const dynamic = "force-dynamic";

function normalizeDivisi(val: unknown): string {
  const raw = String(val ?? "")
    .trim()
    .toUpperCase();

  if (!raw) return "";
  if (raw.includes("VENTIL")) return "VENTILASI";
  if (raw.includes("ELEC")) return "ELECTRICAL";
  if (raw.includes("CAGE")) return "CAGES";
  if (raw === "ALL" || raw === "SEMUA" || raw === "UMUM") return raw;
  return raw;
}

function tryParseJson(value?: string): Record<string, any> | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    if (parsed && typeof parsed === "object") return parsed;
    return null;
  } catch {
    try {
      const decoded = decodeURIComponent(value);
      const parsed = JSON.parse(decoded);
      if (parsed && typeof parsed === "object") return parsed;
    } catch {
      return null;
    }
    return null;
  }
}

export default async function SopTeknisiPage() {
  try {
    const cookieStore = await cookies();
    const allCookies = cookieStore.getAll();

    let teknisiDivisi = "";
    let teknisiNama = "Teknisi Lapangan";
    let userId = "";
    let username = "";

    // 1. Cek cookie langsung & cookie yang berisi JSON session/user
    for (const c of allCookies) {
      const nameLower = c.name.toLowerCase();

      if (
        (nameLower.includes("divisi") || nameLower.includes("division")) &&
        !teknisiDivisi
      ) {
        teknisiDivisi = normalizeDivisi(c.value);
      }

      if (
        (nameLower.includes("userid") ||
          nameLower.includes("user_id") ||
          nameLower.includes("teknisiid") ||
          nameLower.includes("teknisi_id")) &&
        !userId
      ) {
        userId = c.value;
      }

      if (nameLower.includes("username") && !username) {
        username = c.value;
      }

      const parsed = tryParseJson(c.value);
      if (parsed) {
        const candidateUser = parsed.user || parsed.teknisi || parsed;
        if (!teknisiDivisi && candidateUser?.divisi) {
          teknisiDivisi = normalizeDivisi(candidateUser.divisi);
        }
        if (candidateUser?.nama) {
          teknisiNama = String(candidateUser.nama);
        }
        if (!userId && candidateUser?.id) {
          userId = String(candidateUser.id);
        }
        if (!username && candidateUser?.username) {
          username = String(candidateUser.username);
        }
      }
    }

    // 2. Jika divisi belum didapat dari cookie, cek ke database (user / teknisi)
    if (!teknisiDivisi && (userId || username)) {
      const dbAny = db as any;
      if (dbAny.teknisi?.findFirst) {
        const foundTeknisi = await dbAny.teknisi.findFirst({
          where: {
            OR: [
              ...(userId ? [{ id: userId }] : []),
              ...(username ? [{ username }] : []),
            ],
          },
          select: { nama: true, divisi: true },
        });
        if (foundTeknisi) {
          if (foundTeknisi.nama) teknisiNama = foundTeknisi.nama;
          if (foundTeknisi.divisi) {
            teknisiDivisi = normalizeDivisi(foundTeknisi.divisi);
          }
        }
      }

      if (!teknisiDivisi && dbAny.user?.findFirst) {
        const foundUser = await dbAny.user.findFirst({
          where: {
            OR: [
              ...(userId ? [{ id: userId }] : []),
              ...(username ? [{ username }] : []),
            ],
          },
          select: { nama: true, divisi: true },
        });
        if (foundUser) {
          if (foundUser.nama) teknisiNama = foundUser.nama;
          if (foundUser.divisi) {
            teknisiDivisi = normalizeDivisi(foundUser.divisi);
          }
        }
      }
    }

    const rawItems = await db.sopItem.findMany({
      orderBy: { createdAt: "desc" },
    });

    // Filter dokumen sesuai divisi teknisi (ALL tampil untuk semua, divisi spesifik hanya untuk divisinya)
    const filteredItems = rawItems.filter((item) => {
      const target = normalizeDivisi(item.divisiTarget);

      if (
        !target ||
        target === "ALL" ||
        target === "SEMUA" ||
        target === "UMUM"
      ) {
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
