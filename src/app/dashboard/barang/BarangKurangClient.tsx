"use client";

import { useState } from "react";
import {
  Package,
  PlusCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Search,
  Eye,
  X,
  MessageSquare,
  Image as ImageIcon,
  ShieldCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";

interface BarangItem {
  id: string;
  tanggalPengajuan: string;
  namaBarang: string;
  jumlah: number;
  status: string;
  fotoLampiran?: string | null;
  catatanAdmin?: string | null;
  project?: {
    nama: string;
    lokasi?: string;
  } | null;
}

interface ProjectItem {
  id: string;
  nama: string;
  lokasi?: string;
}

interface BarangKurangClientProps {
  listProject?: ProjectItem[];
  listBarang?: BarangItem[];
  submitAction: (formData: FormData) => Promise<void>;
}

export default function BarangKurangClient({
  listProject = [],
  listBarang = [],
  submitAction,
}: BarangKurangClientProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedBarang, setSelectedBarang] = useState<BarangItem | null>(null);

  const safeListBarang = Array.isArray(listBarang) ? listBarang : [];
  const filteredData = safeListBarang.filter((item) => {
    const q = searchQuery.toLowerCase();
    const matchBarang = item?.namaBarang?.toLowerCase().includes(q) ?? false;
    const matchProject =
      item?.project?.nama?.toLowerCase().includes(q) ?? false;
    return matchBarang || matchProject;
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formElement = e.currentTarget;
    const formData = new FormData(formElement);

    setIsLoading(true);
    try {
      await submitAction(formData);
      formElement.reset();
      router.refresh();
    } catch (error) {
      alert("Terjadi kesalahan saat mengirim pengajuan barang.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-16 px-4 sm:px-6">
      {/* Modern Maroon Gradient Banner Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-red-900 via-red-800 to-rose-900 p-6 sm:p-8 rounded-3xl shadow-xl text-white space-y-6">
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-white/10 backdrop-blur-md text-white rounded-2xl border border-white/10 shadow-inner shrink-0">
              <Package className="w-7 h-7" />
            </div>
            <div>
              <span className="text-[10px] tracking-wider uppercase font-semibold text-red-200">
                Manajemen Material Lapangan
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Pengajuan Barang Kurang
              </h1>
              <p className="text-xs sm:text-sm text-red-100 mt-1 font-medium">
                Laporkan material atau komponen yang kurang di lapangan agar
                segera ditindaklanjuti Admin.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 text-xs bg-white/10 backdrop-blur-md text-white border border-white/10 px-4 py-2.5 rounded-2xl font-bold shadow-sm self-start md:self-auto">
            <ShieldCheck className="w-4 h-4 text-red-300" />
            Total Pengajuan:{" "}
            <span className="font-mono">{safeListBarang.length} Item</span>
          </div>
        </div>
      </div>

      {/* Grid Layout 2 Kolom */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Kolom Kiri: Form Input */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-6 lg:col-span-5 h-fit">
          <div className="border-b border-gray-100 pb-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-800 flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-red-600" /> Form Input Barang
              Kurang
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Pilih Project
              </label>
              <select
                name="projectId"
                required
                className="w-full bg-gray-50/70 border border-gray-200 rounded-2xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 transition"
              >
                <option value="">-- Pilih Project --</option>
                {(listProject || []).map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.nama} {proj.lokasi ? `(${proj.lokasi})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Nama Barang / Material
              </label>
              <input
                type="text"
                name="namaBarang"
                required
                placeholder="Contoh: Kipas Ventilasi 36 inch"
                className="w-full bg-gray-50/70 border border-gray-200 rounded-2xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Jumlah (Unit)
              </label>
              <input
                type="number"
                name="jumlah"
                required
                min="1"
                placeholder="Contoh: 2"
                className="w-full bg-gray-50/70 border border-gray-200 rounded-2xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                URL Foto Lampiran (Opsional)
              </label>
              <input
                type="url"
                name="fotoLampiran"
                placeholder="https://example.com/foto.jpg"
                className="w-full bg-gray-50/70 border border-gray-200 rounded-2xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 transition"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-red-900 to-rose-900 hover:from-red-800 hover:to-rose-800 text-white font-bold py-3.5 rounded-2xl text-xs transition shadow-lg hover:shadow-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
            >
              <PlusCircle className="w-4 h-4" />
              {isLoading ? "Mengirim Pengajuan..." : "Kirim Pengajuan"}
            </button>
          </form>
        </div>

        {/* Kolom Kanan: Riwayat Pengajuan Material */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-6 h-fit">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-100 pb-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-800">
              Riwayat Pengajuan Material
            </h2>

            {/* Input Pencarian */}
            <div className="relative w-full sm:w-64">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari barang / project..."
                className="w-full bg-gray-50/70 text-xs text-gray-800 px-4 py-2.5 pl-10 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 transition"
              />
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            </div>
          </div>

          <div className="space-y-3">
            {filteredData.length === 0 ? (
              <div className="p-12 text-center border-2 border-dashed border-gray-200 rounded-3xl space-y-3 bg-gray-50/50">
                <div className="w-12 h-12 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
                  <Package className="w-6 h-6" />
                </div>
                <p className="text-xs font-extrabold text-gray-800">
                  Belum ada pengajuan barang
                </p>
                <p className="text-[11px] text-gray-400 max-w-xs mx-auto">
                  Gunakan form di samping untuk mengajukan kekurangan material
                  di lapangan dengan cepat dan akurat.
                </p>
              </div>
            ) : (
              filteredData.map((item) => {
                const tanggalFormatted = item?.tanggalPengajuan
                  ? new Date(item.tanggalPengajuan).toLocaleDateString(
                      "id-ID",
                      {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      },
                    )
                  : "-";

                const isSelesai = item.status === "SELESAI";

                return (
                  <div
                    key={item.id}
                    className="bg-gray-50/70 p-4 sm:p-5 rounded-2xl border border-gray-100 hover:border-gray-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-200 hover:shadow-sm"
                  >
                    <div className="space-y-1.5 overflow-hidden">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-extrabold text-red-800 bg-red-100/80 border border-red-200/50 px-3 py-1 rounded-xl">
                          {item.project?.nama || "Project"}
                        </span>
                        <span className="text-[11px] text-gray-400 flex items-center gap-1 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />{" "}
                          {tanggalFormatted}
                        </span>
                      </div>
                      <h3 className="text-xs sm:text-sm font-extrabold text-gray-900 pt-0.5 truncate">
                        {item.namaBarang}
                      </h3>
                      <p className="text-xs text-gray-500 font-medium">
                        Jumlah Diminta:{" "}
                        <span className="font-bold text-gray-800">
                          {item.jumlah} Unit
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-200/60">
                      {isSelesai ? (
                        <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 border border-emerald-200/60 text-xs font-extrabold px-3 py-1.5 rounded-xl shadow-sm">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />{" "}
                          Selesai
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-800 border border-amber-200/60 text-xs font-extrabold px-3 py-1.5 rounded-xl shadow-sm">
                          <Clock className="w-3.5 h-3.5 text-amber-700" />{" "}
                          Menunggu
                        </span>
                      )}

                      <button
                        onClick={() => setSelectedBarang(item)}
                        className="px-3.5 py-2 bg-white border border-gray-200 hover:bg-red-900 hover:text-white hover:border-red-900 text-gray-700 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 shrink-0 shadow-sm cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Detail
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Modal Detail */}
      {selectedBarang && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-100 w-full max-w-lg rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-red-50 text-red-700 rounded-xl border border-red-100">
                  <Package className="w-4 h-4" />
                </span>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-900">
                  Detail Pengajuan Barang
                </h3>
              </div>
              <button
                onClick={() => setSelectedBarang(null)}
                className="p-2 text-gray-400 hover:text-gray-700 rounded-xl bg-gray-50 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4 bg-gray-50/70 p-4 rounded-2xl border border-gray-100">
                <div>
                  <span className="text-gray-400 font-medium block mb-1">
                    Project
                  </span>
                  <strong className="text-gray-900 font-extrabold text-sm">
                    {selectedBarang.project?.nama || "-"}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-400 font-medium block mb-1">
                    Status
                  </span>
                  <span
                    className={`font-bold px-3 py-1 rounded-xl inline-block shadow-sm ${
                      selectedBarang.status === "SELESAI"
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        : "bg-amber-100 text-amber-800 border border-amber-200"
                    }`}
                  >
                    {selectedBarang.status}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-gray-500 font-bold block mb-1.5">
                  Nama Barang / Material
                </span>
                <div className="bg-gray-50/70 p-3.5 rounded-2xl border border-gray-100 text-gray-900 font-extrabold text-sm">
                  {selectedBarang.namaBarang} ({selectedBarang.jumlah} Unit)
                </div>
              </div>

              {selectedBarang.fotoLampiran && (
                <div>
                  <span className="text-gray-500 font-bold block mb-1.5">
                    Foto Lampiran
                  </span>
                  <a
                    href={selectedBarang.fotoLampiran}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-red-700 bg-red-50 border border-red-100 px-4 py-2.5 rounded-2xl font-bold hover:bg-red-100 transition shadow-sm"
                  >
                    <ImageIcon className="w-4 h-4" /> Lihat Foto Lampiran
                  </a>
                </div>
              )}

              {/* Respon Admin */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-emerald-800 font-extrabold">
                  <MessageSquare className="w-4 h-4 text-emerald-600" />
                  <span>Respon / Tanggapan Admin</span>
                </div>
                <div className="bg-emerald-50/60 border border-emerald-100/80 p-4 rounded-2xl text-emerald-950 leading-relaxed font-medium">
                  {selectedBarang.catatanAdmin ? (
                    selectedBarang.catatanAdmin
                  ) : (
                    <span className="text-gray-400 italic">
                      Belum ada tanggapan atau respons dari admin.
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setSelectedBarang(null)}
                className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-2xl text-xs font-bold transition cursor-pointer shadow-sm"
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
