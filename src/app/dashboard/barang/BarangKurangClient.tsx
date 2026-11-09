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
  Sparkles,
  Truck,
  Send,
  AlertCircle,
  FileText,
} from "lucide-react";
import { useRouter } from "next/navigation";
import SuccessModal from "@/components/SuccessModal";

interface BarangItem {
  id: string;
  tanggalPengajuan: string;
  namaBarang: string;
  jumlah: number;
  satuan?: string;
  status: string;
  fotoLampiran?: string | null;
  catatanAdmin?: string | null;
  project?: {
    id: string;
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
  submitAction: (formData: FormData) => Promise<any>;
  updateStatusAction?: (formData: FormData) => Promise<any>;
}

export default function BarangKurangClient({
  listProject = [],
  listBarang = [],
  submitAction,
}: BarangKurangClientProps) {
  const router = useRouter();
  const [selectedProjectFilter, setSelectedProjectFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedBarang, setSelectedBarang] = useState<BarangItem | null>(null);

  // Modal Pop-Up Success State
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const safeListBarang = Array.isArray(listBarang) ? listBarang : [];

  // Filter data berdasarkan project dan keyword pencarian
  const filteredData = safeListBarang.filter((item) => {
    const matchProject =
      selectedProjectFilter === "ALL" ||
      item?.project?.id === selectedProjectFilter;
    const q = searchQuery.toLowerCase();
    const matchSearch =
      item?.namaBarang?.toLowerCase().includes(q) ||
      item?.project?.nama?.toLowerCase().includes(q);
    return matchProject && matchSearch;
  });

  // Hitung Statistik Ringkasan
  const totalPengajuan = safeListBarang.length;
  const dalamProses = safeListBarang.filter(
    (i) =>
      i.status === "Sedang Proses" ||
      i.status === "Proses Pembelian Tokopedia" ||
      i.status === "Sudah ada digudang, proses persiapan" ||
      i.status === "Sedang Proses S3, Form Barang Sudah Ke Purchasing",
  ).length;
  const dalamPengiriman = safeListBarang.filter(
    (i) =>
      i.status === "Proses Kirim By Air" || i.status === "Kerusakan Barang",
  ).length;
  const sudahDiterima = safeListBarang.filter(
    (i) => i.status === "Sudah dilokasi",
  ).length;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formElement = e.currentTarget;
    const formData = new FormData(formElement);

    setIsLoading(true);
    try {
      const result = await submitAction(formData);

      if (result && typeof result === "object" && result.success === false) {
        alert(result.error || "Gagal mengirim pengajuan barang.");
      } else {
        formElement.reset();
        setShowSuccessModal(true);
        router.refresh();
      }
    } catch (error) {
      formElement.reset();
      setShowSuccessModal(true);
      router.refresh();
    } finally {
      setIsLoading(false);
    }
  };

  // Helper untuk menentukan warna & ikon badge status alur
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Sudah dilokasi":
        return {
          bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
          label: "Sudah Diterima (Dilokasi)",
        };
      case "Proses Kirim By Air":
        return {
          bg: "bg-sky-50 text-sky-700 border-sky-200",
          icon: <Truck className="w-3.5 h-3.5 text-sky-600" />,
          label: "Proses Kirim By Air",
        };
      case "Proses Pembelian Tokopedia":
        return {
          bg: "bg-orange-50 text-orange-700 border-orange-200",
          icon: <Clock className="w-3.5 h-3.5 text-orange-600" />,
          label: "Pembelian Tokopedia",
        };
      case "Sudah ada digudang, proses persiapan":
        return {
          bg: "bg-indigo-50 text-indigo-700 border-indigo-200",
          icon: <Package className="w-3.5 h-3.5 text-indigo-600" />,
          label: "Persiapan Gudang",
        };
      case "Kerusakan Barang":
        return {
          bg: "bg-red-50 text-red-700 border-red-200",
          icon: <AlertCircle className="w-3.5 h-3.5 text-red-600" />,
          label: "Kendala / Kerusakan",
        };
      default:
        return {
          bg: "bg-amber-50 text-amber-700 border-amber-200",
          icon: <Clock className="w-3.5 h-3.5 text-amber-600" />,
          label: status || "Kekurangan Barang",
        };
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-16 px-4 sm:px-6 overflow-x-hidden w-full">
      {/* ================= BANNER HEADER ================= */}
      <div className="group relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#800020] via-[#6e001b] to-[#4a0013] p-6 sm:p-8 text-white shadow-[0_20px_50px_rgba(128,0,32,0.25)] border border-rose-500/20">
        <div
          className="absolute inset-0 opacity-15 pointer-events-none mix-blend-overlay"
          style={{
            backgroundImage: `radial-gradient(circle at 2px 2px, rgba(255,255,255,0.8) 1px, transparent 0)`,
            backgroundSize: "24px 24px",
          }}
        />
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-rose-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 -bottom-16 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <div className="p-3.5 sm:p-4 bg-white/10 backdrop-blur-md text-white rounded-2xl border border-white/20 shadow-inner shrink-0">
              <Package className="w-7 h-7 sm:w-8 sm:h-8 text-rose-100" />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/15 text-[10px] font-bold uppercase tracking-wider text-rose-200 mb-1.5">
                <Sparkles className="w-3 h-3 text-amber-300" /> Dashboard
                Pelacakan Barang
              </div>
              <h1 className="text-xl sm:text-3xl font-black tracking-tight text-white truncate">
                Pengajuan & Pelacakan Material
              </h1>
              <p className="text-xs sm:text-sm text-rose-100/90 mt-1 font-medium">
                Ajukan dan pantau progres pengadaan serta pengiriman material
                project secara real-time.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 text-xs bg-black/20 backdrop-blur-xl text-white border border-white/15 px-4.5 py-3 rounded-2xl font-extrabold shadow-inner self-start md:self-auto shrink-0">
            <ShieldCheck className="w-4 h-4 text-rose-300" />
            <span>Monitoring Aktif</span>
          </div>
        </div>
      </div>

      {/* ================= STATISTIK CARDS ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-[#800020] flex items-center justify-center font-bold shrink-0 border border-rose-100">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Total Pengajuan
            </p>
            <h3 className="text-xl font-black text-gray-900 mt-0.5">
              {totalPengajuan}
            </h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold shrink-0 border border-amber-100">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Dalam Proses
            </p>
            <h3 className="text-xl font-black text-gray-900 mt-0.5">
              {dalamProses}
            </h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold shrink-0 border border-sky-100">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Dalam Pengiriman
            </p>
            <h3 className="text-xl font-black text-gray-900 mt-0.5">
              {dalamPengiriman}
            </h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold shrink-0 border border-emerald-100">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Sudah Diterima
            </p>
            <h3 className="text-xl font-black text-gray-900 mt-0.5">
              {sudahDiterima}
            </h3>
          </div>
        </div>
      </div>

      {/* ================= GRID UTAMA: FORM & TRACKING LIST ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full">
        {/* Kolom Kiri: Form Input Pengajuan Barang Baru */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-6 lg:col-span-5 h-fit">
          <div className="border-b border-gray-100 pb-4">
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-gray-800 flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-[#800020]" /> Ajukan Barang
              Baru
            </h2>
            <p className="text-[11px] text-gray-400 mt-1">
              Lengkapi form berikut untuk mengajukan kebutuhan material.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Project *
              </label>
              <select
                name="projectId"
                required
                className="w-full bg-gray-50/70 border border-gray-200 rounded-2xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition cursor-pointer"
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
                Nama Barang *
              </label>
              <input
                type="text"
                name="namaBarang"
                required
                placeholder="Contoh: Kipas Ventilasi 36 inch"
                className="w-full bg-gray-50/70 border border-gray-200 rounded-2xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Jumlah *
                </label>
                <input
                  type="number"
                  name="jumlah"
                  required
                  min="1"
                  placeholder="Masukkan jumlah"
                  className="w-full bg-gray-50/70 border border-gray-200 rounded-2xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Satuan *
                </label>
                <select
                  name="satuan"
                  defaultValue="PCS"
                  required
                  className="w-full bg-gray-50/70 border border-gray-200 rounded-2xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition cursor-pointer font-bold"
                >
                  <option value="PCS">PCS</option>
                  <option value="METER">METER</option>
                  <option value="ROLL">ROLL</option>
                  <option value="UNIT">UNIT</option>
                  <option value="SET">SET</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                URL Foto Lampiran (Opsional)
              </label>
              <input
                type="url"
                name="fotoLampiran"
                placeholder="https://example.com/foto.jpg"
                className="w-full bg-gray-50/70 border border-gray-200 rounded-2xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#800020] hover:bg-[#6a001b] text-white font-black py-3.5 rounded-2xl text-xs transition-all shadow-lg shadow-[#800020]/25 hover:shadow-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2 active:scale-95"
            >
              <Send className="w-4 h-4" />
              {isLoading ? "Mengirim Pengajuan..." : "Kirim Pengajuan"}
            </button>
          </form>
        </div>

        {/* Kolom Kanan: Tracking Pengajuan Barang */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-6 h-fit">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-100 pb-4">
            <div>
              <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-gray-800 flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#800020]" /> Tracking Pengajuan
                Barang
              </h2>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Pantau progres pengadaan dan pengiriman barang Anda.
              </p>
            </div>

            {/* Filter Project & Search */}
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <select
                value={selectedProjectFilter}
                onChange={(e) => setSelectedProjectFilter(e.target.value)}
                className="bg-gray-50/70 text-xs text-gray-800 px-3 py-2 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 font-bold cursor-pointer"
              >
                <option value="ALL">Semua Project</option>
                {(listProject || []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama}
                  </option>
                ))}
              </select>

              <div className="relative w-full sm:w-48">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari barang..."
                  className="w-full bg-gray-50/70 text-xs text-gray-800 px-4 py-2 pl-9 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 transition"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {filteredData.length === 0 ? (
              <div className="p-12 text-center border-2 border-dashed border-gray-200 rounded-3xl space-y-3 bg-gray-50/50">
                <div className="w-12 h-12 bg-rose-50 text-[#800020] rounded-2xl flex items-center justify-center mx-auto shadow-inner border border-rose-100">
                  <Package className="w-6 h-6" />
                </div>
                <p className="text-xs font-black text-gray-800">
                  Tidak ada data pelacakan barang
                </p>
                <p className="text-[11px] text-gray-400 max-w-xs mx-auto font-medium">
                  Belum ada pengajuan material yang sesuai dengan filter atau
                  pencarian Anda.
                </p>
              </div>
            ) : (
              filteredData.map((item) => {
                const badge = getStatusBadge(item.status);
                const tanggalFormatted = item?.tanggalPengajuan
                  ? new Date(item.tanggalPengajuan).toLocaleDateString(
                      "id-ID",
                      {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      },
                    )
                  : "-";

                return (
                  <div
                    key={item.id}
                    className="bg-gray-50/80 p-4 rounded-2xl border border-gray-100 hover:border-gray-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-black text-[#800020] bg-rose-50 border border-rose-100 px-2.5 py-0.5 rounded-lg">
                          {item.project?.nama || "Project"}
                        </span>
                        <span className="text-[11px] text-gray-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {tanggalFormatted}
                        </span>
                      </div>
                      <h3 className="text-xs sm:text-sm font-black text-gray-900 truncate">
                        {item.namaBarang}
                      </h3>
                      <p className="text-xs text-gray-500 font-semibold">
                        Jumlah:{" "}
                        <span className="text-gray-800 font-extrabold">
                          {item.jumlah} {item.satuan || "PCS"}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-200/60 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-black px-3 py-1.5 rounded-xl border shadow-sm ${badge.bg}`}
                      >
                        {badge.icon}
                        <span className="truncate">{badge.label}</span>
                      </span>

                      <button
                        onClick={() => setSelectedBarang(item)}
                        className="px-3 py-2 bg-white border border-gray-200 hover:bg-[#800020] hover:text-white hover:border-[#800020] text-gray-700 rounded-xl text-xs font-black transition-all flex items-center gap-1 shrink-0 shadow-sm cursor-pointer"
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

      {/* ================= MODAL DETAIL & TRACKING FLOW ================= */}
      {selectedBarang && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-gray-100 w-full max-w-lg rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-rose-50 text-[#800020] rounded-xl border border-rose-100 shadow-sm">
                  <Package className="w-4 h-4" />
                </span>
                <h3 className="text-xs font-black uppercase tracking-wider text-gray-900">
                  Detail & Alur Pelacakan Barang
                </h3>
              </div>
              <button
                onClick={() => setSelectedBarang(null)}
                className="p-2 text-gray-400 hover:text-gray-700 rounded-xl bg-gray-50 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs max-h-[70vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50/70 p-4 rounded-2xl border border-gray-100">
                <div>
                  <span className="text-gray-400 font-semibold block mb-1">
                    Project Tujuan
                  </span>
                  <strong className="text-gray-900 font-black text-sm">
                    {selectedBarang.project?.nama || "-"}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-400 font-semibold block mb-1">
                    Status Flow Saat Ini
                  </span>
                  <span className="font-black px-3 py-1 rounded-xl inline-block shadow-sm bg-rose-100 text-[#800020] border border-rose-200">
                    {selectedBarang.status || "Kekurangan Barang"}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-gray-500 font-black block mb-1.5">
                  Nama Barang / Material
                </span>
                <div className="bg-gray-50/70 p-3.5 rounded-2xl border border-gray-100 text-gray-900 font-black text-sm">
                  {selectedBarang.namaBarang} ({selectedBarang.jumlah}{" "}
                  {selectedBarang.satuan || "PCS"})
                </div>
              </div>

              {selectedBarang.fotoLampiran && (
                <div>
                  <span className="text-gray-500 font-black block mb-1.5">
                    Foto Lampiran
                  </span>
                  <a
                    href={selectedBarang.fotoLampiran}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-[#800020] bg-rose-50 border border-rose-100 px-4 py-2.5 rounded-2xl font-black hover:bg-rose-100 transition shadow-sm"
                  >
                    <ImageIcon className="w-4 h-4" /> Lihat Foto Lampiran
                  </a>
                </div>
              )}

              {/* Catatan / Tanggapan dari Admin */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-gray-800 font-black">
                  <MessageSquare className="w-4 h-4 text-[#800020]" />
                  <span>Catatan & Respons Admin Logistik</span>
                </div>
                <div className="bg-rose-50/40 border border-rose-100 p-4 rounded-2xl text-gray-800 leading-relaxed font-semibold">
                  {selectedBarang.catatanAdmin ? (
                    selectedBarang.catatanAdmin
                  ) : (
                    <span className="text-gray-400 italic">
                      Belum ada catatan tambahan dari admin logistik.
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setSelectedBarang(null)}
                className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-2xl text-xs font-black transition cursor-pointer shadow-sm"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL SUCCESS ================= */}
      <SuccessModal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title="Laporan Anda Telah Kami Terima"
        message="Permintaan kekurangan material/barang Anda telah tercatat dan akan segera diproses oleh tim logistik dan admin."
        buttonText="Oke, Mengerti"
      />
    </div>
  );
}
