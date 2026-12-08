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
  if (raw === "ALL" || raw === "SEMUA") return "ALL";
  return raw;
}

function tryParseObject(value?: string): Record<string, any> | null {
  if (!value) return null;
  const trimmed = value.trim();

  const candidates = [trimmed];
  try {
    const decoded = decodeURIComponent(trimmed);
    if (decoded !== trimmed) candidates.push(decoded);
  } catch {
    // abaikan jika bukan URI encoded
  }

  for (const raw of candidates) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed;
    } catch {
      // lanjut cek format JWT / Base64
    }

    // Jika format JWT (3 bagian dipisah titik), ambil bagian payload (index 1)
    const parts = raw.split(".");
    const b64Candidate = parts.length === 3 ? parts[1] : raw;
    try {
      const normalizedB64 = b64Candidate.replace(/-/g, "+").replace(/_/g, "/");
      const padded = normalizedB64.padEnd(
        normalizedB64.length + ((4 - (normalizedB64.length % 4)) % 4),
        "=",
      );
      const decodedText = Buffer.from(padded, "base64").toString("utf8");
      const parsed = JSON.parse(decodedText);
      if (parsed && typeof parsed === "object") return parsed;
    } catch {
      // abaikan jika bukan base64 JSON valid
    }
  }

  return null;
}

export default async function SopTeknisiPage() {
  try {
    const cookieStore = await cookies();
    const allCookies = cookieStore.getAll();

    let teknisiDivisi = "";
    let teknisiNama = "";
    let userId = "";
    let username = "";

    // 1. Cek dari cookie langsung & cookie yang berisi JSON / Base64 / JWT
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

      if (
        (nameLower.includes("nama") || nameLower.includes("name")) &&
        !nameLower.includes("username") &&
        !teknisiNama
      ) {
        try {
          teknisiNama = decodeURIComponent(c.value);
        } catch {
          teknisiNama = c.value;
        }
      }

      const parsed = tryParseObject(c.value);
      if (parsed) {
        const candidateUser =
          parsed.user || parsed.teknisi || parsed.data || parsed;
        if (!teknisiDivisi && candidateUser?.divisi) {
          teknisiDivisi = normalizeDivisi(candidateUser.divisi);
        }
        if (!teknisiNama && (candidateUser?.nama || candidateUser?.name)) {
          teknisiNama = String(candidateUser.nama || candidateUser.name);
        }
        if (!userId && (candidateUser?.id || candidateUser?.userId)) {
          userId = String(candidateUser.id || candidateUser.userId);
        }
        if (!username && candidateUser?.username) {
          username = String(candidateUser.username);
        }
      }
    }

    const dbAny = db as any;

    // 2. Cari di tabel teknisi / user / akun berdasarkan id atau username
    const modelCandidates = [dbAny.teknisi, dbAny.user, dbAny.akun].filter(
      Boolean,
    );

    if (!teknisiDivisi && (userId || username)) {
      for (const model of modelCandidates) {
        if (!model?.findFirst) continue;
        const found = await model.findFirst({
          where: {
            OR: [
              ...(userId ? [{ id: userId }] : []),
              ...(username ? [{ username }] : []),
            ],
          },
        });
        if (found) {
          if (!teknisiNama && found.nama) teknisiNama = String(found.nama);
          if (found.divisi) {
            teknisiDivisi = normalizeDivisi(found.divisi);
          }
          if (teknisiDivisi) break;
        }
      }
    }

    // 3. Fallback: cek penugasan divisi teknisi di projectTeknisi jika ada
    if (!teknisiDivisi && userId && dbAny.projectTeknisi?.findFirst) {
      const assignment = await dbAny.projectTeknisi.findFirst({
        where: { teknisiId: userId },
        orderBy: { createdAt: "desc" },
      });
      if (assignment?.divisi) {
        teknisiDivisi = normalizeDivisi(assignment.divisi);
      }
    }

    const rawItems = await db.sopItem.findMany({
      orderBy: { createdAt: "desc" },
    });

    const filteredItems: SopItemData[] = rawItems
      .filter((item) => {
        const target = normalizeDivisi(item.divisiTarget);

        if (!target || target === "ALL" || target === "SEMUA") {
          return true;
        }

        if (!teknisiDivisi) {
          return false;
        }

        return target === teknisiDivisi;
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

    return (
      <SopTeknisiClient
        sopList={filteredItems}
        teknisiDivisi={teknisiDivisi}
        teknisiNama={teknisiNama || "Teknisi Lapangan"}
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
