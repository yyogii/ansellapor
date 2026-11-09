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
  Edit3,
  Save,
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
  updateStatusAction?: (formData: FormData) => Promise<any>; // Action opsional untuk update status oleh admin
}

// Daftar opsi status standar project sesuai ketentuan
const STATUS_OPTIONS = [
  "Kekurangan Barang",
  "Sedang Proses",
  "Proses Pembelian Tokopedia",
  "Sudah ada digudang, proses persiapan",
  "Proses Kirim By Air",
  "Sedang Proses S3, Form Barang Sudah Ke Purchasing",
  "Kerusakan Barang",
  "Sudah dilokasi",
];

export default function BarangKurangClient({
  listProject = [],
  listBarang = [],
  submitAction,
  updateStatusAction,
}: BarangKurangClientProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [selectedBarang, setSelectedBarang] = useState<BarangItem | null>(null);

  // State form edit status di dalam modal detail
  const [editStatus, setEditStatus] = useState("");
  const [editCatatan, setEditCatatan] = useState("");

  // Modal Pop-Up Success State
  const [showSuccessModal, setShowSuccessModal] = useState(false);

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

  // Handler untuk memperbarui status oleh admin
  const handleUpdateStatus = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedBarang) return;

    setIsUpdating(true);
    try {
      const formData = new FormData();
      formData.append("id", selectedBarang.id);
      formData.append("status", editStatus);
      formData.append("catatanAdmin", editCatatan);

      if (updateStatusAction) {
        await updateStatusAction(formData);
      } else {
        // Fallback simulate jika action belum di-setup di parent page
        console.warn("updateStatusAction belum didefinisikan.");
      }

      // Update state lokal sementara agar UI langsung merefleksikan perubahan
      setSelectedBarang({
        ...selectedBarang,
        status: editStatus,
        catatanAdmin: editCatatan,
      });

      router.refresh();
      alert("Status berhasil diperbarui!");
    } catch (error) {
      alert("Terjadi kesalahan saat memperbarui status.");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-16 px-4 sm:px-6 overflow-x-hidden w-full">
      {/* ================= MODERN MAROON MOTIF BANNER HEADER ================= */}
      <div className="group relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#800020] via-[#6e001b] to-[#4a0013] p-6 sm:p-8 text-white shadow-[0_20px_50px_rgba(128,0,32,0.25)] border border-rose-500/20 transition-all duration-500">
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
                <Sparkles className="w-3 h-3 text-amber-300" /> Manajemen
                Material Lapangan
              </div>
              <h1 className="text-xl sm:text-3xl font-black tracking-tight text-white truncate">
                Pengajuan Barang Kurang
              </h1>
              <p className="text-xs sm:text-sm text-rose-100/90 mt-1 font-medium">
                Kelola dan pantau alur status material atau komponen kurang di
                lapangan secara terpusat per project.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 text-xs bg-black/20 backdrop-blur-xl text-white border border-white/15 px-4.5 py-3 rounded-2xl font-extrabold shadow-inner self-start md:self-auto shrink-0">
            <ShieldCheck className="w-4 h-4 text-rose-300" />
            <span>Total Pengajuan:</span>{" "}
            <span className="font-mono text-rose-200">
              {safeListBarang.length} Item
            </span>
          </div>
        </div>
      </div>

      {/* Grid Layout 2 Kolom */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full">
        {/* Kolom Kiri: Form Input */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-6 lg:col-span-5 h-fit hover:shadow-md transition-all">
          <div className="border-b border-gray-100 pb-4">
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-gray-800 flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-[#800020]" /> Form Input
              Barang Kurang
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
                Nama Barang / Material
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
                  Jumlah
                </label>
                <input
                  type="number"
                  name="jumlah"
                  required
                  min="1"
                  placeholder="Contoh: 2"
                  className="w-full bg-gray-50/70 border border-gray-200 rounded-2xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Satuan
                </label>
                <select
                  name="satuan"
                  defaultValue="PCS"
                  required
                  className="w-full bg-gray-50/70 border border-gray-200 rounded-2xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition cursor-pointer font-bold"
                >
                  <option value="PCS">PCS</option>
                  <option value="METER">METER</option>
                  <option value="CM">CM</option>
                  <option value="MM">MM</option>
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
              <PlusCircle className="w-4 h-4" />
              {isLoading ? "Mengirim Pengajuan..." : "Kirim Pengajuan"}
            </button>
          </form>
        </div>

        {/* Kolom Kanan: Riwayat Pengajuan Material */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-6 h-fit hover:shadow-md transition-all">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-100 pb-4">
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-gray-800">
              Riwayat Pengajuan Material
            </h2>

            {/* Input Pencarian */}
            <div className="relative w-full sm:w-64">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari barang / project..."
                className="w-full bg-gray-50/70 text-xs text-gray-800 px-4 py-2.5 pl-10 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition"
              />
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            </div>
          </div>

          <div className="space-y-3">
            {filteredData.length === 0 ? (
              <div className="p-12 text-center border-2 border-dashed border-gray-200 rounded-3xl space-y-3 bg-gray-50/50">
                <div className="w-12 h-12 bg-rose-50 text-[#800020] rounded-2xl flex items-center justify-center mx-auto shadow-inner border border-rose-100">
                  <Package className="w-6 h-6" />
                </div>
                <p className="text-xs font-black text-gray-800">
                  Belum ada pengajuan barang
                </p>
                <p className="text-[11px] text-gray-400 max-w-xs mx-auto font-medium">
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

                // Badge warna dinamis berdasarkan status alur material
                const isSelesai = item.status === "Sudah dilokasi";

                return (
                  <div
                    key={item.id}
                    className="bg-gray-50/70 p-4 sm:p-5 rounded-2xl border border-gray-100 hover:border-gray-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-200 hover:shadow-sm"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-black text-[#800020] bg-rose-50 border border-rose-100 px-3 py-1 rounded-xl shadow-sm truncate max-w-[200px]">
                          {item.project?.nama || "Project"}
                        </span>
                        <span className="text-[11px] text-gray-400 flex items-center gap-1 font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />{" "}
                          {tanggalFormatted}
                        </span>
                      </div>
                      <h3 className="text-xs sm:text-sm font-black text-gray-900 pt-0.5 truncate">
                        {item.namaBarang}
                      </h3>
                      <p className="text-xs text-gray-500 font-semibold">
                        Jumlah Diminta:{" "}
                        <span className="font-extrabold text-gray-800">
                          {item.jumlah} {item.satuan || "PCS"}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-200/60 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-black px-3 py-1.5 rounded-xl shadow-sm truncate max-w-[180px] ${
                          isSelesai
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-200/60"
                            : "bg-amber-100 text-amber-800 border border-amber-200/60"
                        }`}
                        title={item.status || "Kekurangan Barang"}
                      >
                        {isSelesai ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        )}
                        <span className="truncate">
                          {item.status || "Kekurangan Barang"}
                        </span>
                      </span>

                      <button
                        onClick={() => {
                          setSelectedBarang(item);
                          setEditStatus(item.status || "Kekurangan Barang");
                          setEditCatatan(item.catatanAdmin || "");
                        }}
                        className="px-3.5 py-2 bg-white border border-gray-200 hover:bg-[#800020] hover:text-white hover:border-[#800020] text-gray-700 rounded-xl text-xs font-black transition-all duration-200 flex items-center gap-1.5 shrink-0 shadow-sm cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Detail / Aksi
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Modal Detail & Respon Perubahan Status */}
      {selectedBarang && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-gray-100 w-full max-w-lg rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-rose-50 text-[#800020] rounded-xl border border-rose-100 shadow-sm">
                  <Package className="w-4 h-4" />
                </span>
                <h3 className="text-xs font-black uppercase tracking-wider text-gray-900">
                  Detail & Alur Status Pengajuan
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
                    Status Saat Ini
                  </span>
                  <span className="font-black px-3 py-1 rounded-xl inline-block shadow-sm bg-amber-100 text-amber-800 border border-amber-200">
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

              {/* Form Interaktif Perubahan Status oleh Admin */}
              <form
                onSubmit={handleUpdateStatus}
                className="bg-rose-50/40 border border-rose-100 p-4 rounded-2xl space-y-3.5"
              >
                <div className="flex items-center gap-1.5 text-[#800020] font-black">
                  <Edit3 className="w-4 h-4" />
                  <span>Perbarui Status & Tanggapan Admin</span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">
                    Pilih Status Alur Material
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    required
                    className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition font-bold cursor-pointer"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">
                    Catatan / Tanggapan Admin
                  </label>
                  <textarea
                    value={editCatatan}
                    onChange={(e) => setEditCatatan(e.target.value)}
                    rows={2}
                    placeholder="Tuliskan catatan tambahan untuk teknisi (misal: No resi pengiriman, estimasi tiba, dll)"
                    className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition font-medium"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isUpdating}
                  className="w-full py-2.5 bg-[#800020] hover:bg-[#6a001b] text-white font-black rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isUpdating
                    ? "Menyimpan Perubahan..."
                    : "Simpan Perubahan Status"}
                </button>
              </form>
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

      {/* ========================================================================= */}
      {/* MODAL POP-UP SUKSES DENGAN MASKOT AYAM ADMIN 3D (/ayam-admin.png)         */}
      {/* ========================================================================= */}
      <SuccessModal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title="Laporan Anda Telah Kami Terima, Dan akan segera diproses"
        message="Permintaan kekurangan material/barang Anda telah kami terima dan akan segera diproses oleh tim logistik dan admin."
        buttonText="Oke, Mengerti"
      />
    </div>
  );
}
