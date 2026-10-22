"use client";

import { useState } from "react";
import {
  BookOpen,
  Download,
  Eye,
  FileText,
  Search,
  CheckCircle2,
  Wrench,
  Zap,
  Wind,
  Layers,
  X,
  ExternalLink,
} from "lucide-react";

interface ManualBookItem {
  id: string;
  judul: string;
  divisi: "CAGES" | "ELECTRICAL" | "VENTILASI";
  versi: string;
  ukuranFile: string;
  deskripsi: string;
  pdfUrl: string; // Link file PDF manual book di Cloudinary / Storage
}

const MANUAL_BOOKS: ManualBookItem[] = [
  {
    id: "mb-cages-1",
    judul: "Manual Book Pemasangan & Assembly Cages",
    divisi: "CAGES",
    versi: "v2.1 - 2026",
    ukuranFile: "4.2 MB",
    deskripsi:
      "Panduan langkah-demi-langkah perakitan struktur cages, kelurusan frame, dan spesifikasi pengencangan baut penopang.",
    pdfUrl: "#",
  },
  {
    id: "mb-electrical-1",
    judul: "Manual Book Installation Electrical & Main Panel",
    divisi: "ELECTRICAL",
    versi: "v3.0 - 2026",
    ukuranFile: "6.8 MB",
    deskripsi:
      "Standar instalasi kelistrikan, skema wiring diagram panel kontrol, sertifikasi grounding, dan sistem proteksi beban arus.",
    pdfUrl: "#",
  },
  {
    id: "mb-ventilasi-1",
    judul: "Manual Book Pemasangan & Sizing Ventilasi",
    divisi: "VENTILASI",
    versi: "v1.8 - 2026",
    ukuranFile: "3.5 MB",
    deskripsi:
      "Panduan perhitungan air velocity, kalibrasi exhaust fan, pemasangan cooling pad, dan pengaturan deflector angin.",
    pdfUrl: "#",
  },
];

export default function SopPage() {
  const [selectedDivisi, setSelectedDivisi] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [activePreview, setActivePreview] = useState<ManualBookItem | null>(
    null,
  );

  const filteredBooks = MANUAL_BOOKS.filter((book) => {
    const matchDivisi =
      selectedDivisi === "ALL" || book.divisi === selectedDivisi;
    const matchSearch =
      book.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.deskripsi.toLowerCase().includes(searchQuery.toLowerCase());
    return matchDivisi && matchSearch;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* ================= BANNER SOP HEADER ================= */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#800020] via-[#500010] to-[#2B0009] p-6 sm:p-8 text-white shadow-2xl border border-white/10">
        <div className="relative z-10 space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold tracking-widest text-rose-200 border border-white/10 uppercase">
            <BookOpen className="h-3.5 w-3.5 text-rose-300" />
            Standard Operating Procedure (SOP)
          </div>
          <h1 className="text-2xl font-black text-white sm:text-3xl tracking-tight">
            Manual Book & Panduan Kerja
          </h1>
          <p className="text-xs font-normal text-rose-100/80 leading-relaxed">
            Acuan baku standar pemasangan dan instalasi alat untuk seluruh tim
            teknisi lapangan PT Ansell Jaya Indonesia. Gunakan dokumen resmi ini
            sebagai panduan utama pekerjaan.
          </p>
        </div>
      </div>

      {/* ================= FILTER & SEARCH BAR ================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* TABS DIVISI */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: "ALL", label: "Semua Manual Book" },
            { id: "CAGES", label: "Team Cages", icon: Layers },
            { id: "ELECTRICAL", label: "Team Electrical", icon: Zap },
            { id: "VENTILASI", label: "Team Ventilasi", icon: Wind },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedDivisi(tab.id)}
                className={`shrink-0 inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
                  selectedDivisi === tab.id
                    ? "bg-[#800020] text-white shadow-md shadow-rose-950/20"
                    : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* INPUT CARI */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari modul / panduan SOP..."
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition shadow-sm"
          />
        </div>
      </div>

      {/* ================= GRID CARDS MANUAL BOOK ================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredBooks.map((book) => (
          <div
            key={book.id}
            className="group relative rounded-3xl bg-white p-6 border border-slate-200/80 shadow-md hover:shadow-xl hover:border-rose-200 transition-all duration-300 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[9px] font-black uppercase ${
                    book.divisi === "CAGES"
                      ? "bg-amber-100 text-amber-900"
                      : book.divisi === "ELECTRICAL"
                        ? "bg-blue-100 text-blue-900"
                        : "bg-emerald-100 text-emerald-900"
                  }`}
                >
                  Team {book.divisi}
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  {book.versi}
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#800020] transition-colors leading-snug">
                  {book.judul}
                </h3>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  {book.deskripsi}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold text-slate-400">
                PDF &bull; {book.ukuranFile}
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActivePreview(book)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-[#800020] hover:text-white px-3 py-2 text-[11px] font-bold text-slate-700 transition cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Baca Manual</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ================= MODAL PREVIEW MANUAL BOOK ================= */}
      {activePreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-2xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-rose-100 space-y-6">
            <button
              onClick={() => setActivePreview(null)}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="space-y-2 border-b border-slate-100 pb-4">
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-0.5 text-[10px] font-bold text-[#800020]">
                Dokumen Resmi SOP &bull; Team {activePreview.divisi}
              </span>
              <h2 className="text-lg font-black text-slate-900">
                {activePreview.judul}
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                {activePreview.versi}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <h4 className="text-xs font-bold text-slate-800">
                Ringkasan Instruksi:
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                {activePreview.deskripsi}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setActivePreview(null)}
                className="rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                Tutup
              </button>
              <a
                href={activePreview.pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#800020] hover:bg-[#600018] px-5 py-2.5 text-xs font-bold text-white shadow-lg transition"
              >
                <ExternalLink className="h-4 w-4" />
                <span>Buka PDF Penuh</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
