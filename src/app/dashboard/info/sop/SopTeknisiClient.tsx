"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ShieldAlert,
  FileText,
  Search,
  ExternalLink,
  X,
  Calendar,
  Layers,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";
import { getSopByDivisiAction } from "./actions";

export interface SopItemData {
  id: string;
  judul: string;
  kategori: string; // "SOP_ALL" | "SOP_DIVISI" | "K3"
  divisiTarget: string; // "ALL" | "CAGES" | "VENTILASI" | "ELECTRICAL"
  linkFile?: string | null;
  deskripsi?: string | null;
  createdAt?: string | Date;
}

interface SopTeknisiClientProps {
  sopList?: SopItemData[];
  teknisiDivisi?: string;
  teknisiNama?: string;
}

const DIVISI_OPTIONS = ["CAGES", "VENTILASI", "ELECTRICAL"] as const;
const MANUAL_DIVISI_KEY = "ansell_teknisi_divisi";

function normalizeDivisiClient(val: unknown): string {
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

function detectSessionFromStorage(): { divisi: string; nama: string } {
  if (typeof window === "undefined") return { divisi: "", nama: "" };

  let foundDivisi = "";
  let foundNama = "";

  try {
    const manualDiv = normalizeDivisiClient(
      window.localStorage.getItem(MANUAL_DIVISI_KEY),
    );
    if (manualDiv) foundDivisi = manualDiv;
  } catch {
    // abaikan error akses storage
  }

  const storages = [window.localStorage, window.sessionStorage];

  for (const store of storages) {
    try {
      for (let i = 0; i < store.length; i++) {
        const key = store.key(i);
        if (!key) continue;
        const val = store.getItem(key);
        if (!val) continue;

        const keyLower = key.toLowerCase();
        if (
          !foundDivisi &&
          (keyLower.includes("divisi") || keyLower.includes("division"))
        ) {
          const norm = normalizeDivisiClient(val);
          if (norm) foundDivisi = norm;
        }
        if (
          !foundNama &&
          (keyLower.includes("nama") || keyLower.includes("name")) &&
          !keyLower.includes("username")
        ) {
          if (val.length < 100 && !val.startsWith("{")) {
            foundNama = val.replace(/^"|"$/g, "");
          }
        }

        if (val.trim().startsWith("{")) {
          try {
            const parsed = JSON.parse(val);
            const targetObj =
              parsed?.user || parsed?.teknisi || parsed?.data || parsed;
            if (targetObj && typeof targetObj === "object") {
              if (!foundDivisi && targetObj.divisi) {
                const norm = normalizeDivisiClient(targetObj.divisi);
                if (norm) foundDivisi = norm;
              }
              if (!foundNama && (targetObj.nama || targetObj.name)) {
                foundNama = String(targetObj.nama || targetObj.name);
              }
            }
          } catch {
            // abaikan jika bukan JSON valid
          }
        }
      }
    } catch {
      // abaikan error akses storage
    }
  }

  return { divisi: foundDivisi, nama: foundNama };
}

function formatTanggalId(dateInput?: string | Date) {
  if (!dateInput) return "-";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getKategoriLabel(kategori: string) {
  const k = String(kategori || "").toUpperCase();
  if (k === "K3") return "Panduan K3";
  if (k === "SOP_DIVISI") return "SOP Divisi";
  return "SOP Umum";
}

function getDivisiLabel(divisi: string) {
  const d = String(divisi || "").toUpperCase();
  if (!d || d === "ALL" || d === "SEMUA") return "Semua Divisi";
  return `Divisi ${d}`;
}

export default function SopTeknisiClient({
  sopList = [],
  teknisiDivisi = "",
  teknisiNama = "Teknisi Lapangan",
}: SopTeknisiClientProps) {
  const [currentDivisi, setCurrentDivisi] = useState(
    normalizeDivisiClient(teknisiDivisi),
  );
  const [currentNama, setCurrentNama] = useState(
    teknisiNama || "Teknisi Lapangan",
  );
  const [items, setItems] = useState<SopItemData[]>(sopList);
  const [selectedFilter, setSelectedFilter] = useState<"ALL" | "SOP" | "K3">(
    "ALL",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [activeArticle, setActiveArticle] = useState<SopItemData | null>(null);

  const applyDivisi = (divCode: string, saveManual = false) => {
    const clean = normalizeDivisiClient(divCode);
    if (!clean) return;
    setCurrentDivisi(clean);
    if (saveManual && typeof window !== "undefined") {
      try {
        window.localStorage.setItem(MANUAL_DIVISI_KEY, clean);
      } catch {
        // abaikan error akses storage
      }
    }
    getSopByDivisiAction(clean)
      .then((res) => {
        if (res?.items) {
          setItems(res.items);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    const normServer = normalizeDivisiClient(teknisiDivisi);
    setCurrentDivisi(normServer);
    setItems(sopList);
  }, [teknisiDivisi, sopList]);

  useEffect(() => {
    if (teknisiNama) setCurrentNama(teknisiNama);
  }, [teknisiNama]);

  useEffect(() => {
    if (currentDivisi) return;

    const detected = detectSessionFromStorage();
    if (detected.nama) {
      setCurrentNama(detected.nama);
    }
    if (detected.divisi) {
      applyDivisi(detected.divisi, false);
    }
  }, [currentDivisi]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveArticle(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const divisiBadgeText = currentDivisi || "BELUM TERDETEKSI";

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return items.filter((item) => {
      const kat = String(item.kategori || "").toUpperCase();
      if (selectedFilter === "K3" && kat !== "K3") return false;
      if (selectedFilter === "SOP" && kat === "K3") return false;

      if (!q) return true;

      return (
        String(item.judul || "")
          .toLowerCase()
          .includes(q) ||
        String(item.deskripsi || "")
          .toLowerCase()
          .includes(q) ||
        String(item.divisiTarget || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [items, selectedFilter, searchQuery]);

  const articleParagraphs = useMemo(() => {
    if (!activeArticle?.deskripsi) {
      return ["Belum ada rincian isi artikel untuk dokumen ini."];
    }
    return String(activeArticle.deskripsi)
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
  }, [activeArticle]);

  const hasValidLink =
    activeArticle?.linkFile &&
    activeArticle.linkFile.trim() !== "" &&
    activeArticle.linkFile.trim() !== "#";

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-12 font-sans">
      {/* ================= BANNER SOP HEADER ================= */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#800020] via-[#500010] to-[#2B0009] p-6 sm:p-8 text-white shadow-2xl border border-white/10">
        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold tracking-widest text-rose-200 border border-white/10 uppercase">
                <BookOpen className="h-3.5 w-3.5 text-rose-300" />
                Standard Operating Procedure & K3
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1 text-[10px] font-extrabold text-rose-100 border border-white/15">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                Divisi Anda: {divisiBadgeText}
              </span>
            </div>

            <h1 className="text-2xl font-black text-white sm:text-3xl tracking-tight">
              Manual Book & Panduan Kerja
            </h1>
            <p className="text-xs font-normal text-rose-100/85 leading-relaxed">
              Dokumen SOP & K3 resmi untuk{" "}
              <span className="font-bold text-white">{currentNama}</span> sesuai
              pembagian divisi. Klik kartu dokumen untuk membaca artikel
              lengkap.
            </p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-black/25 px-4 py-3 text-xs font-extrabold text-rose-100 backdrop-blur-md shrink-0 self-start lg:self-auto">
            Dokumen Aktif:{" "}
            <span className="font-mono text-white">{filteredBooks.length}</span>
          </div>
        </div>
      </div>

      {/* ================= FILTER & SEARCH BAR ================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {(
            [
              { id: "ALL", label: "Semua Dokumen" },
              { id: "SOP", label: "SOP Kerja" },
              { id: "K3", label: "Panduan K3" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedFilter(tab.id)}
              className={`shrink-0 inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
                selectedFilter === tab.id
                  ? "bg-[#800020] text-white shadow-md shadow-rose-950/20"
                  : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari modul / panduan SOP & K3..."
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition shadow-sm"
          />
        </div>
      </div>

      {/* ================= GRID CARDS SOP & K3 ================= */}
      {filteredBooks.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-4 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-[#800020] border border-rose-100">
            <FileText className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-slate-800">
              {currentDivisi
                ? `Belum ada SOP atau Panduan K3 untuk divisi ${currentDivisi}`
                : "Divisi teknisi belum terdeteksi pada sesi login"}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {currentDivisi
                ? `Dokumen yang ditambahkan admin untuk divisi ${currentDivisi} atau semua divisi akan tampil di sini.`
                : "Pilih divisi kerja Anda di bawah ini agar dokumen SOP sesuai divisi langsung dimuat:"}
            </p>
          </div>

          {!currentDivisi && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {DIVISI_OPTIONS.map((divOpt) => (
                <button
                  key={divOpt}
                  type="button"
                  onClick={() => applyDivisi(divOpt, true)}
                  className="rounded-2xl bg-[#800020] hover:bg-[#600018] text-white px-4 py-2 text-xs font-extrabold shadow-xs transition cursor-pointer"
                >
                  Divisi {divOpt}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBooks.map((book) => {
            const isK3 = String(book.kategori || "").toUpperCase() === "K3";

            return (
              <div
                key={book.id}
                role="button"
                tabIndex={0}
                onClick={() => setActiveArticle(book)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveArticle(book);
                  }
                }}
                className="group relative rounded-3xl bg-white p-6 border border-slate-200/80 shadow-md hover:shadow-xl hover:border-rose-200 transition-all duration-300 flex flex-col justify-between space-y-4 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#800020]/30"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-black uppercase ${
                        isK3
                          ? "bg-amber-100 text-amber-900"
                          : "bg-rose-50 text-[#800020]"
                      }`}
                    >
                      {isK3 ? (
                        <ShieldAlert className="h-3 w-3" />
                      ) : (
                        <FileText className="h-3 w-3" />
                      )}
                      {getKategoriLabel(book.kategori)}
                    </span>

                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                      {getDivisiLabel(book.divisiTarget)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#800020] transition-colors leading-snug">
                      {book.judul}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed line-clamp-3">
                      {book.deskripsi ||
                        "Klik kartu untuk membaca detail artikel SOP / K3."}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold text-slate-400">
                    {formatTanggalId(book.createdAt)}
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 group-hover:bg-[#800020] group-hover:text-white px-3 py-2 text-[11px] font-bold text-slate-700 transition">
                    <span>Baca Artikel</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= TAMPILAN ARTIKEL SAAT CARD DIKLIK ================= */}
      {activeArticle && (
        <div
          onClick={() => setActiveArticle(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-md overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="my-auto flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl border border-rose-100 animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Header Artikel */}
            <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#500010] via-[#800020] to-[#30000A] px-6 py-5 text-white">
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-100">
                    {getKategoriLabel(activeArticle.kategori)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-3 py-0.5 text-[10px] font-bold text-rose-200">
                    <Layers className="h-3 w-3" />
                    {getDivisiLabel(activeArticle.divisiTarget)}
                  </span>
                </div>
                <h2 className="text-lg sm:text-2xl font-black leading-snug text-white">
                  {activeArticle.judul}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Tutup Artikel"
                className="rounded-full p-2 text-rose-100 hover:bg-white/15 hover:text-white transition cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Metadata Artikel */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-6 py-3 text-[11px] font-semibold text-slate-500">
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#800020]" />
                <span>
                  Diterbitkan: {formatTanggalId(activeArticle.createdAt)}
                </span>
              </div>
              <span className="text-slate-400">
                Tekan ESC atau klik luar untuk menutup
              </span>
            </div>

            {/* Isi Artikel */}
            <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8 sm:py-7">
              <article className="space-y-4 text-sm leading-relaxed text-slate-700 font-medium">
                {articleParagraphs.map((paragraph, idx) => (
                  <p key={idx} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </article>
            </div>

            {/* Footer Artikel */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
              {hasValidLink ? (
                <a
                  href={activeArticle.linkFile!}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#800020] hover:bg-[#600018] px-5 py-2.5 text-xs font-bold text-white shadow-md transition"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Buka Dokumen / PDF</span>
                </a>
              ) : (
                <span className="text-xs font-medium text-slate-400">
                  Tidak ada lampiran tautan dokumen tambahan.
                </span>
              )}

              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
