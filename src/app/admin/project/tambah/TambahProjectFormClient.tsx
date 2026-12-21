"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Upload,
  Users,
  CheckSquare,
  Info,
  FileText,
  MapPin,
  Layers,
  FileUp,
  Cpu,
  Flame,
  Wind,
  Shield,
  Sliders,
  MessageSquare,
  AlertTriangle,
  X,
} from "lucide-react";
import { createProjectAction } from "./actions";

interface TeknisiOption {
  id: string;
  nama: string;
  divisi: string | null;
}

interface TambahProjectFormClientProps {
  teknisiCagesList: TeknisiOption[];
  teknisiVentilasiList: TeknisiOption[];
  teknisiElectricalList: TeknisiOption[];
  tipeProjectOptions: string[];
  kuantitasOptions: string[];
  initialError?: string;
}

const KATEGORI_ITEMS = [
  {
    id: "CAGES",
    label: "Cages (Kandang)",
    desc: "Pemasangan kandang",
    icon: Layers,
  },
  {
    id: "ELECTRICAL",
    label: "Electrical",
    desc: "Instalasi listrik & panel",
    icon: Cpu,
  },
  {
    id: "VENTILASI_KIPAS",
    label: "Ventilasi: Kipas",
    desc: "Pemasangan kipas",
    icon: Wind,
  },
  {
    id: "VENTILASI_COOLINGPAD",
    label: "Ventilasi: Cooling Pad",
    desc: "Instalasi cooling pad",
    icon: Sliders,
  },
  {
    id: "VENTILASI_CURTAIN",
    label: "Ventilasi: Curtain",
    desc: "Pemasangan curtain",
    icon: Shield,
  },
  {
    id: "VENTILASI_DEFLECTOR",
    label: "Ventilasi: Deflector",
    desc: "Pemasangan deflector",
    icon: Flame,
  },
];

const KATEGORI_LABEL_MAP = Object.fromEntries(
  KATEGORI_ITEMS.map((item) => [item.id, item.label]),
);

export default function TambahProjectFormClient({
  teknisiCagesList,
  teknisiVentilasiList,
  teknisiElectricalList,
  tipeProjectOptions,
  kuantitasOptions,
  initialError,
}: TambahProjectFormClientProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [popupError, setPopupError] = useState<string | null>(
    initialError ?? null,
  );
  const [missingDates, setMissingDates] = useState<string[]>([]);

  function scrollToMissingDate(ids: string[]) {
    if (ids.length === 0) return;
    const firstId = ids[0];
    const el = document.getElementById(`tanggal_mulai_${firstId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.focus();
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    // Validasi cepat di client agar kategori tercentang tanpa tanggal mulai langsung ketahuan
    const checked = formData.getAll("pekerjaan") as string[];
    const clientMissing = checked.filter((id) => {
      const val = (
        (formData.get(`tanggal_mulai_${id}`) as string | null) ?? ""
      ).trim();
      return !val;
    });

    if (clientMissing.length > 0) {
      setMissingDates(clientMissing);
      setPopupError(
        "Ada kategori pekerjaan yang dicentang tetapi Mulai Tanggal belum diisi.",
      );
      return;
    }

    setIsSubmitting(true);
    setMissingDates([]);
    setPopupError(null);

    try {
      const res = await createProjectAction(formData);
      if (res && !res.ok) {
        setMissingDates(res.missingDates ?? []);
        setPopupError(res.error);
        setIsSubmitting(false);
      }
    } catch (err: any) {
      // redirect() di Next.js melempar NEXT_REDIRECT; biarkan browser pindah halaman
      if (err?.digest?.includes("NEXT_REDIRECT")) {
        return;
      }
      setPopupError(
        err?.message || "Gagal menyimpan project. Silakan coba lagi.",
      );
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {/* POP-UP PERINGATAN VALIDASI */}
      {popupError && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-rose-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-rose-50 text-[#800020] border border-rose-200">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-gray-900">
                    Data Belum Lengkap
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">{popupError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPopupError(null)}
                aria-label="Tutup peringatan"
                className="rounded-xl p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {missingDates.length > 0 && (
              <div className="rounded-2xl bg-rose-50/70 border border-rose-200/80 p-3.5 space-y-1.5">
                <p className="text-[11px] font-bold text-[#800020]">
                  Mulai Tanggal terlewat pada:
                </p>
                <ul className="list-disc list-inside text-xs text-gray-800 font-medium space-y-0.5">
                  {missingDates.map((id) => (
                    <li key={id}>{KATEGORI_LABEL_MAP[id] ?? id}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const targets = [...missingDates];
                  setPopupError(null);
                  scrollToMissingDate(targets);
                }}
                className="w-full rounded-2xl bg-gradient-to-r from-[#800020] to-[#500010] px-5 py-2.5 text-xs font-bold text-white shadow-md hover:opacity-95 cursor-pointer"
              >
                Lengkapi Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start"
      >
        {/* KOLOM KIRI */}
        <div className="lg:col-span-2 space-y-8 bg-white p-6 sm:p-8 rounded-3xl border border-gray-200/80 shadow-xs">
          {/* SECTION 1 */}
          <div className="space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100 text-[#800020]">
              <div className="p-2.5 bg-rose-50 rounded-2xl border border-rose-100 text-[#800020] shadow-xs">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-900">
                  Informasi Utama Project
                </h2>
                <p className="text-xs text-gray-400 font-medium mt-0.5">
                  Lengkapi data dasar project yang akan dikerjakan.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Nama Project <span className="text-[#800020]">*</span>
                </label>
                <input
                  type="text"
                  name="nama"
                  required
                  placeholder="Contoh: Kandang Ayam Modern A"
                  className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 bg-gray-50/50 hover:bg-white font-medium text-gray-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Nomor Quotation <span className="text-[#800020]">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="quotationNumber"
                    required
                    placeholder="Contoh: QT-2026-001"
                    className="w-full rounded-2xl border border-gray-200 pl-4 pr-10 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 bg-gray-50/50 hover:bg-white font-medium text-gray-900"
                  />
                  <FileText className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Lokasi Project <span className="text-[#800020]">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="lokasi"
                    required
                    placeholder="Contoh: Payakumbuh, Sumatera Barat"
                    className="w-full rounded-2xl border border-gray-200 pl-4 pr-10 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 bg-gray-50/50 hover:bg-white font-medium text-gray-900"
                  />
                  <MapPin className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Target Selesai Global (Deadline Utama){" "}
                  <span className="text-[#800020]">*</span>
                </label>
                <input
                  type="date"
                  name="targetSelesai"
                  required
                  className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all text-gray-900 bg-gray-50/50 hover:bg-white font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Tipe Project <span className="text-[#800020]">*</span>
                </label>
                <select
                  name="tipe"
                  required
                  defaultValue=""
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 hover:bg-white px-4 py-3 text-xs sm:text-sm text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                >
                  <option value="" disabled className="text-gray-400">
                    Pilih tipe project
                  </option>
                  {tipeProjectOptions.map((opt) => (
                    <option key={opt} value={opt} className="text-gray-900">
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Kuantitas (Qty) <span className="text-[#800020]">*</span>
                </label>
                <select
                  name="qty"
                  required
                  defaultValue=""
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 hover:bg-white px-4 py-3 text-xs sm:text-sm text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                >
                  <option value="" disabled className="text-gray-400">
                    Pilih kuantitas
                  </option>
                  {kuantitasOptions.map((opt) => (
                    <option key={opt} value={opt} className="text-gray-900">
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Lokasi Detail <span className="text-[#800020]">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="lokasiDetail"
                  placeholder="Contoh: Jl. Melati No. 12, Kelurahan..."
                  className="w-full rounded-2xl border border-gray-200 pl-4 pr-10 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 bg-gray-50/50 hover:bg-white font-medium text-gray-900"
                />
                <MapPin className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Keterangan / Catatan Project
              </label>
              <textarea
                name="keterangan"
                rows={3}
                placeholder="Jelaskan detail project, kebutuhan khusus, atau catatan penting lainnya..."
                className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all resize-none placeholder:text-gray-400 bg-gray-50/50 hover:bg-white font-medium text-gray-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Link Grup WhatsApp Project{" "}
                <span className="text-gray-400 font-medium">(Opsional)</span>
              </label>
              <div className="relative">
                <input
                  type="url"
                  name="whatsappGroupUrl"
                  placeholder="https://chat.whatsapp.com/..."
                  className="w-full rounded-2xl border border-gray-200 pl-4 pr-10 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 bg-gray-50/50 hover:bg-white font-medium text-gray-900"
                />
                <MessageSquare className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* SECTION 2 */}
          <div className="space-y-5 pt-4">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100 text-[#800020]">
              <div className="p-2.5 bg-rose-50 rounded-2xl border border-rose-100 text-[#800020] shadow-xs">
                <CheckSquare className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-900">
                  Kategori & Modul Pekerjaan (Deadline & Tanggal Mulai)
                </h2>
                <p className="text-xs text-gray-400 font-medium mt-0.5">
                  Centang kategori yang dibutuhkan lalu tentukan target hari
                  pengerjaan dan tanggal mulainya untuk dashboard teknisi.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {KATEGORI_ITEMS.map((item) => {
                const IconComponent = item.icon;
                const isMissing = missingDates.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`border p-4 rounded-2xl bg-white transition-all space-y-3 shadow-xs ${
                      isMissing
                        ? "border-rose-400 ring-2 ring-rose-500/20 bg-rose-50/20"
                        : "border-gray-200/80 hover:border-rose-300"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-rose-50 text-[#800020] rounded-xl border border-rose-100">
                          <IconComponent className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-900">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-gray-400 font-medium">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        name="pekerjaan"
                        value={item.id}
                        className="rounded-md text-[#800020] focus:ring-[#800020] h-4 w-4 border-gray-300 cursor-pointer"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 mb-1">
                          Target (Days)
                        </label>
                        <input
                          type="number"
                          name={`target_hari_${item.id}`}
                          defaultValue={5}
                          min={1}
                          placeholder="Cth: 5"
                          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs focus:ring-1 focus:ring-[#800020] outline-none bg-gray-50/50 font-medium text-gray-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 mb-1">
                          Mulai Tanggal
                        </label>
                        <input
                          id={`tanggal_mulai_${item.id}`}
                          type="date"
                          name={`tanggal_mulai_${item.id}`}
                          onChange={() => {
                            if (isMissing) {
                              setMissingDates((prev) =>
                                prev.filter((id) => id !== item.id),
                              );
                            }
                          }}
                          className={`w-full rounded-xl border px-2 py-2 text-[11px] outline-none font-medium text-gray-900 ${
                            isMissing
                              ? "border-rose-500 bg-rose-50/70 focus:ring-1 focus:ring-rose-500"
                              : "border-gray-200 bg-gray-50/50 focus:ring-1 focus:ring-[#800020]"
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION 3 */}
          <div className="space-y-5 pt-4">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100 text-[#800020]">
              <div className="p-2.5 bg-rose-50 rounded-2xl border border-rose-100 text-[#800020] shadow-xs">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-900">
                  Alokasi Tim Teknisi Lapangan
                </h2>
                <p className="text-xs text-gray-400 font-medium mt-0.5">
                  Pilih teknisi yang akan ditugaskan untuk setiap kategori
                  pekerjaan.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-700">
                  Teknisi Cages <span className="text-[#800020]">*</span>
                </label>
                <select
                  name="teknisi_cages"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 hover:bg-white px-4 py-3 text-xs text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                >
                  <option value="" className="text-gray-400">
                    Pilih teknisi
                  </option>
                  {teknisiCagesList.map((t) => (
                    <option key={t.id} value={t.id} className="text-gray-900">
                      {t.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-700">
                  Teknisi Ventilasi <span className="text-[#800020]">*</span>
                </label>
                <select
                  name="teknisi_ventilasi"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 hover:bg-white px-4 py-3 text-xs text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                >
                  <option value="" className="text-gray-400">
                    Pilih teknisi
                  </option>
                  {teknisiVentilasiList.map((t) => (
                    <option key={t.id} value={t.id} className="text-gray-900">
                      {t.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-700">
                  Teknisi Electrical <span className="text-[#800020]">*</span>
                </label>
                <select
                  name="teknisi_electrical"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 hover:bg-white px-4 py-3 text-xs text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                >
                  <option value="" className="text-gray-400">
                    Pilih teknisi
                  </option>
                  {teknisiElectricalList.map((t) => (
                    <option key={t.id} value={t.id} className="text-gray-900">
                      {t.nama}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* SECTION 4 */}
          <div className="space-y-5 pt-4">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100 text-[#800020]">
              <div className="p-2.5 bg-rose-50 rounded-2xl border border-rose-100 text-[#800020] shadow-xs">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-900">
                  Drawing Project
                </h2>
                <p className="text-xs text-gray-400 font-medium mt-0.5">
                  Upload file drawing project dalam format PDF.
                </p>
              </div>
            </div>

            <div className="border-2 border-dashed border-gray-200 rounded-2xl p-6 text-center bg-gray-50/50 hover:bg-rose-50/20 hover:border-rose-300 transition-all cursor-pointer relative group">
              <input
                type="file"
                accept="application/pdf"
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <div className="flex flex-col items-center justify-center space-y-2.5">
                <div className="p-3 bg-white rounded-2xl shadow-xs border border-gray-200 text-[#800020] group-hover:scale-105 transition-transform">
                  <FileUp className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-gray-800">
                    Drag & drop file PDF di sini
                  </p>
                  <p className="text-[11px] text-gray-400 font-medium">
                    atau klik untuk memilih file
                  </p>
                </div>
                <span className="inline-block px-3 py-1 rounded-full bg-gray-200/60 text-gray-600 text-[10px] font-semibold">
                  Maks. ukuran 10 MB
                </span>
              </div>
            </div>
          </div>

          {/* TOMBOL AKSI MOBILE */}
          <div className="pt-6 border-t border-gray-100 flex items-center justify-end gap-3 lg:hidden">
            <Link
              href="/admin/project"
              className="px-5 py-2.5 rounded-2xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-xs"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#800020] to-[#500010] text-xs font-bold text-white shadow-md hover:opacity-95 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? "Menyimpan..." : "Simpan Project"}
            </button>
          </div>
        </div>

        {/* KOLOM KANAN */}
        <div className="space-y-6 lg:sticky lg:top-8">
          <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5 text-[#800020]">
              <div className="p-2 bg-rose-50 rounded-xl border border-rose-100">
                <Info className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-900">
                Informasi Penting
              </h3>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed font-medium">
              Pastikan seluruh kolom wajib bertanda bintang maroon (*) dan
              target hari/tanggal mulai setiap kategori diisi dengan benar agar
              dashboard teknisi menampilkan pengingat deadline secara akurat.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 text-[#800020]">
              <div className="p-2 bg-rose-50 rounded-xl border border-rose-100">
                <FileText className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-900">
                Preview Project
              </h3>
            </div>
            <div className="border border-dashed border-gray-200 rounded-2xl p-6 text-center space-y-3 bg-gray-50/50">
              <div className="w-12 h-12 bg-white rounded-2xl shadow-xs border border-gray-200 flex items-center justify-center mx-auto text-gray-400">
                <Building2 className="h-6 w-6 text-gray-400" />
              </div>
              <p className="text-xs text-gray-400 font-medium leading-relaxed">
                Data project dan target pengerjaan spesifik akan otomatis
                terhubung ke akun masing-masing teknisi. Link grup WA (jika
                diisi) akan dipakai tombol kirim laporan harian.
              </p>
            </div>
          </div>

          <div className="hidden lg:flex items-center justify-end gap-3 pt-2">
            <Link
              href="/admin/project"
              className="px-5 py-3 rounded-2xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors bg-white shadow-xs"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#800020] to-[#500010] text-xs font-bold text-white shadow-md hover:opacity-95 transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? "Menyimpan..." : "Simpan Project"}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
