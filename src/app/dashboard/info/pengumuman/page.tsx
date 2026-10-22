"use client";

import { useState } from "react";
import {
  Megaphone,
  Target,
  Compass,
  Users,
  BellRing,
  Calendar,
  ChevronRight,
  ShieldAlert,
  Search,
  Sparkles,
  Zap,
} from "lucide-react";

interface PengumumanItem {
  id: string;
  judul: string;
  kategori: "ALL" | "CAGES" | "ELECTRICAL" | "VENTILASI";
  tanggal: string;
  isi: string;
  isImportant?: boolean;
}

const SAMPLE_PENGUMUMAN: PengumumanItem[] = [
  {
    id: "1",
    judul: "Wajib Menggunakan Alat Pelindung Diri (APD) Lengkap",
    kategori: "ALL",
    tanggal: "20 Oktober 2026",
    isi: "Diberitahukan kepada seluruh teknisi lapangan di semua project untuk wajib menggunakan helm safety, sepatu safety, dan vest selama berada di area kerja.",
    isImportant: true,
  },
  {
    id: "2",
    judul: "Pembaruan Standar Penataan Material Cages",
    kategori: "CAGES",
    tanggal: "18 Oktober 2026",
    isi: "Pengiriman unit Cages ke area Sijunjung wajib ditumpuk maksimal 3 layer untuk mencegah kerusakan kompartemen bawaan.",
  },
  {
    id: "3",
    judul: "Prosedur Testing Panel Utama & Grounding",
    kategori: "ELECTRICAL",
    tanggal: "15 Oktober 2026",
    isi: "Sebelum melakukan power-on pada main panel, teknisi wajib melakukan pengujian resistansi grounding dan melampirkan foto hasil uji di Laporan Harian.",
  },
  {
    id: "4",
    judul: "SOP Kalibrasi Deflector & Airflow Ventilasi",
    kategori: "VENTILASI",
    tanggal: "10 Oktober 2026",
    isi: "Pastikan celah katup ventilasi dikalibrasi sesuai angka toleransi 2mm sebelum penyerahan project kepada supervisor.",
  },
];

export default function PengumumanPage() {
  const [selectedKategori, setSelectedKategori] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredPengumuman = SAMPLE_PENGUMUMAN.filter((item) => {
    const matchKategori =
      selectedKategori === "ALL" ||
      item.kategori === "ALL" ||
      item.kategori === selectedKategori;
    const matchSearch =
      item.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.isi.toLowerCase().includes(searchQuery.toLowerCase());
    return matchKategori && matchSearch;
  });

  return (
    <div className="space-y-8 pb-12">
      {/* ================= BANNER VISI & MISI ANSELL ================= */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#800020] via-[#500010] to-[#2B0009] p-6 sm:p-8 text-white shadow-2xl border border-white/10">
        <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold tracking-widest text-rose-200 border border-white/10 uppercase">
            <Sparkles className="h-3.5 w-3.5 text-rose-300" />
            PT Ansell Jaya Indonesia
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* VISI */}
            <div className="lg:col-span-5 rounded-2xl bg-white/10 p-5 backdrop-blur-md border border-white/10 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-rose-300 text-xs font-bold uppercase tracking-wider">
                  <Target className="h-4 w-4" />
                  Visi Perusahaan
                </div>
                <h2 className="text-xl font-black text-white leading-snug tracking-tight">
                  "MEMBERIKAN KEHIDUPAN YANG LEBIH BAIK"
                </h2>
              </div>
              <p className="text-[11px] text-rose-100/70 font-normal leading-relaxed">
                Menjadi garda terdepan dalam menghadirkan solusi teknologi
                peternakan modern yang berkelanjutan.
              </p>
            </div>

            {/* MISI */}
            <div className="lg:col-span-7 rounded-2xl bg-white/10 p-5 backdrop-blur-md border border-white/10 space-y-3">
              <div className="flex items-center gap-2 text-rose-300 text-xs font-bold uppercase tracking-wider">
                <Compass className="h-4 w-4" />
                Misi Perusahaan
              </div>
              <ul className="space-y-2 text-xs font-medium text-rose-100/90">
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-rose-500/20 text-[10px] font-bold text-rose-200">
                    1
                  </span>
                  <span>
                    Mengembangkan Sumber Daya Manusia yang andal dan berkinerja
                    tinggi dalam lingkungan yang kondusif.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-rose-500/20 text-[10px] font-bold text-rose-200">
                    2
                  </span>
                  <span>
                    Membangun hubungan baik dengan pelanggan dan pemasok.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-rose-500/20 text-[10px] font-bold text-rose-200">
                    3
                  </span>
                  <span>Perbaikan terus menerus (Continuous Improvement).</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* ================= PENGUMUMAN DIREKTORI ================= */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-[#800020]" />
              Pengumuman & Info Lapangan
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Update informasi instruksi kerja & pemberitahuan resmi untuk
              teknisi.
            </p>
          </div>

          {/* BAR PENCARIAN */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari pengumuman..."
              className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition shadow-sm"
            />
          </div>
        </div>

        {/* TAB FILTER DIVISI */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: "ALL", label: "Semua Teknisi" },
            { id: "CAGES", label: "Team Cages" },
            { id: "ELECTRICAL", label: "Team Electrical" },
            { id: "VENTILASI", label: "Team Ventilasi" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedKategori(tab.id)}
              className={`shrink-0 rounded-2xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                selectedKategori === tab.id
                  ? "bg-[#800020] text-white shadow-md shadow-rose-950/20"
                  : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* LIST CARDS PENGUMUMAN */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPengumuman.map((item) => (
            <div
              key={item.id}
              className={`group relative rounded-3xl p-5 bg-white border transition-all duration-300 shadow-sm hover:shadow-xl hover:-translate-y-0.5 space-y-3 ${
                item.isImportant
                  ? "border-rose-300 ring-2 ring-rose-500/10"
                  : "border-slate-200/80 hover:border-rose-200"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[9px] font-black uppercase tracking-wide ${
                    item.kategori === "ALL"
                      ? "bg-rose-100 text-[#800020]"
                      : item.kategori === "CAGES"
                        ? "bg-amber-100 text-amber-900"
                        : item.kategori === "ELECTRICAL"
                          ? "bg-blue-100 text-blue-900"
                          : "bg-emerald-100 text-emerald-900"
                  }`}
                >
                  {item.kategori === "ALL"
                    ? "All Teknisi"
                    : `Team ${item.kategori}`}
                </span>

                <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                  <Calendar className="h-3 w-3" />
                  {item.tanggal}
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#800020] transition-colors leading-snug">
                  {item.judul}
                </h3>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">
                  {item.isi}
                </p>
              </div>

              {item.isImportant && (
                <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-[10px] font-bold text-rose-600">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Instruksi Penting - Wajib Dipatuhi
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
