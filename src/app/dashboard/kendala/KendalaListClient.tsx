// src/app/dashboard/kendala/KendalaListClient.tsx
"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Calendar,
  MapPin,
  Search,
  Send,
  Eye,
  X,
  MessageSquare,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";

interface KendalaItem {
  id: string;
  projectId: string;
  tanggal: string;
  lokasi: string;
  deskripsiKendala: string;
  status: string;
  catatanAdmin?: string | null;
  teknisiId?: string;
  namaPelapor?: string;
}

interface ProjectItem {
  id: string;
  nama: string;
  lokasi?: string;
}

interface KendalaListClientProps {
  projects: ProjectItem[];
  daftarKendala: KendalaItem[];
  teknisi: {
    id: string;
    nama: string;
  };
  currentProjectId: string;
  createKendalaAction: (data: {
    projectId: string;
    lokasi: string;
    catatanKendala: string;
  }) => Promise<void>;
}

export default function KendalaListClient({
  projects,
  daftarKendala,
  teknisi,
  currentProjectId,
  createKendalaAction,
}: KendalaListClientProps) {
  const router = useRouter();

  const [selectedProject, setSelectedProject] =
    useState<string>(currentProjectId);
  const [searchQuery, setSearchQuery] = useState("");
  const [lokasi, setLokasi] = useState("");
  const [catatanKendala, setCatatanKendala] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedKendala, setSelectedKendala] = useState<KendalaItem | null>(
    null,
  );

  const handleProjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newId = e.target.value;
    setSelectedProject(newId);
    router.push(`/dashboard/kendala?projectId=${newId}`);
  };

  const filteredData = daftarKendala.filter(
    (item) =>
      item.deskripsiKendala.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.lokasi.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.namaPelapor &&
        item.namaPelapor.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !lokasi || !catatanKendala) {
      alert("Mohon lengkapi semua field form!");
      return;
    }

    setIsLoading(true);
    try {
      await createKendalaAction({
        projectId: selectedProject,
        lokasi,
        catatanKendala,
      });
      setLokasi("");
      setCatatanKendala("");
      router.refresh();
    } catch (error) {
      alert("Terjadi kesalahan saat mengirim data.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 px-4 sm:px-6">
      {/* Banner Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-red-900 via-red-800 to-rose-900 p-6 sm:p-8 rounded-3xl shadow-lg text-white space-y-4">
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-start sm:items-center gap-4">
            <div className="p-3 bg-white/10 backdrop-blur-md text-white rounded-2xl border border-white/10 shadow-inner shrink-0 mt-1 sm:mt-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div>
                <span className="text-[10px] tracking-wider uppercase font-semibold text-red-200 bg-black/20 px-2.5 py-0.5 rounded-full border border-white/10 inline-block">
                  Pusat Bantuan & Hambatan Lapangan
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                Pusat Kendala Lapangan
              </h1>
              <p className="text-xs sm:text-sm text-red-100 font-medium">
                Laporkan hambatan atau masalah teknis di project aktif Anda agar
                segera ditindaklanjuti Admin.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 text-xs bg-white/10 backdrop-blur-md text-white border border-white/10 px-4 py-2.5 rounded-2xl font-bold shadow-sm self-start md:self-auto">
            <ShieldCheck className="w-4 h-4 text-red-300" />
            Total Kendala Project Ini:{" "}
            <span className="font-mono">{filteredData.length}</span>
          </div>
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Input Kendala */}
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-gray-100 shadow-sm space-y-5 lg:col-span-5">
          <div className="border-b border-gray-100 pb-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-800 flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-red-600" /> Form Input Kendala
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Pilih Project Penempatan Anda
              </label>
              <select
                value={selectedProject}
                onChange={handleProjectChange}
                required
                className="w-full bg-gray-50/70 border border-gray-200 rounded-2xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 transition cursor-pointer font-bold"
              >
                {projects.map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.nama} {proj.lokasi ? `(${proj.lokasi})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Lokasi / Titik Kendala
              </label>
              <input
                type="text"
                value={lokasi}
                onChange={(e) => setLokasi(e.target.value)}
                required
                placeholder="Contoh: Lantai 2, Ruang Panel Utama"
                className="w-full bg-gray-50/70 border border-gray-200 rounded-2xl px-4 py-3 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Deskripsi Kendala
              </label>
              <textarea
                rows={4}
                value={catatanKendala}
                onChange={(e) => setCatatanKendala(e.target.value)}
                required
                placeholder="Jelaskan detail kendala yang dialami di lapangan..."
                className="w-full bg-gray-50/70 border border-gray-200 rounded-2xl p-4 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 transition resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || projects.length === 0}
              className="w-full bg-gradient-to-r from-red-900 to-rose-900 hover:from-red-800 hover:to-rose-800 text-white font-bold py-3.5 rounded-2xl text-xs transition shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
            >
              <Send className="w-4 h-4" />
              {isLoading ? "Mengirim Kendala..." : "Kirim Pengajuan Kendala"}
            </button>
          </form>
        </div>

        {/* Riwayat Kendala */}
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-gray-100 shadow-sm space-y-5 lg:col-span-7">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-gray-100 pb-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-800">
              Riwayat Kendala Project Ini
            </h2>

            <div className="relative w-full sm:w-60">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kendala / lokasi..."
                className="w-full bg-gray-50/70 text-xs text-gray-800 px-4 py-2.5 pl-9 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 transition"
              />
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
            </div>
          </div>

          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {filteredData.length === 0 ? (
              <div className="p-10 text-center border-2 border-dashed border-gray-200 rounded-3xl space-y-3 bg-gray-50/50">
                <div className="w-10 h-10 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <p className="text-xs font-extrabold text-gray-800">
                  Belum ada kendala yang dilaporkan pada project ini
                </p>
                <p className="text-[11px] text-gray-400 max-w-xs mx-auto">
                  Silakan gunakan form di samping jika ingin melaporkan hambatan
                  atau kendala baru pada project ini.
                </p>
              </div>
            ) : (
              filteredData.map((item) => (
                <div
                  key={item.id}
                  className="bg-gray-50/70 p-4 rounded-2xl border border-gray-100 hover:border-gray-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-200 hover:shadow-sm"
                >
                  <div className="space-y-1.5 overflow-hidden w-full sm:w-auto">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-extrabold text-amber-800 bg-amber-100/80 border border-amber-200/60 px-2.5 py-0.5 rounded-lg">
                        {item.status}
                      </span>
                      <span className="text-[11px] text-gray-400 flex items-center gap-1 font-medium">
                        <Calendar className="w-3 h-3 text-gray-400" />{" "}
                        {item.tanggal}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-gray-900">
                      <MapPin className="w-4 h-4 text-red-600 shrink-0" />
                      <span className="truncate">{item.lokasi}</span>
                    </div>

                    <div className="text-[11px] text-gray-500 font-medium">
                      Pelapor:{" "}
                      <span className="text-gray-800 font-bold">
                        {item.namaPelapor || teknisi.nama}
                      </span>
                    </div>

                    <p className="text-xs text-gray-500 line-clamp-1 font-medium">
                      {item.deskripsiKendala}
                    </p>
                  </div>

                  <button
                    onClick={() => setSelectedKendala(item)}
                    className="px-3.5 py-2 bg-white border border-gray-200 hover:bg-red-900 hover:text-white hover:border-red-900 text-gray-700 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 shrink-0 shadow-sm cursor-pointer w-full sm:w-auto justify-center"
                  >
                    <Eye className="w-3.5 h-3.5" /> Detail
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Modal Detail */}
      {selectedKendala && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-100 w-full max-w-lg rounded-3xl p-6 sm:p-7 space-y-5 shadow-2xl relative">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-2 bg-red-50 text-red-700 rounded-xl border border-red-100">
                  <AlertTriangle className="w-4 h-4" />
                </span>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-900">
                  Detail Kendala
                </h3>
              </div>
              <button
                onClick={() => setSelectedKendala(null)}
                className="p-2 text-gray-400 hover:text-gray-700 rounded-xl bg-gray-50 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-gray-50/70 p-3.5 rounded-2xl border border-gray-100">
                <div>
                  <span className="text-gray-400 font-medium block mb-1">
                    Tanggal Laporan
                  </span>
                  <strong className="text-gray-900 font-extrabold">
                    {selectedKendala.tanggal}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-400 font-medium block mb-1">
                    Status
                  </span>
                  <span className="text-amber-800 font-bold bg-amber-100 border border-amber-200 px-2.5 py-0.5 rounded-lg inline-block shadow-sm">
                    {selectedKendala.status}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-gray-500 font-bold block mb-1">
                  Pelapor
                </span>
                <div className="bg-gray-50/70 p-3 rounded-2xl border border-gray-100 text-gray-900 font-extrabold">
                  {selectedKendala.namaPelapor || teknisi.nama}
                </div>
              </div>

              <div>
                <span className="text-gray-500 font-bold block mb-1">
                  Lokasi / Titik Kendala
                </span>
                <div className="bg-gray-50/70 p-3 rounded-2xl border border-gray-100 text-gray-900 font-extrabold">
                  {selectedKendala.lokasi}
                </div>
              </div>

              <div>
                <span className="text-gray-500 font-bold block mb-1">
                  Deskripsi Kendala
                </span>
                <div className="bg-gray-50/70 p-3.5 rounded-2xl border border-gray-100 text-gray-900 whitespace-pre-wrap leading-relaxed font-medium">
                  {selectedKendala.deskripsiKendala}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-emerald-800 font-extrabold">
                  <MessageSquare className="w-4 h-4 text-emerald-600" />
                  <span>Respon / Tanggapan Admin</span>
                </div>
                <div className="bg-emerald-50/60 border border-emerald-100/80 p-3.5 rounded-2xl text-emerald-950 leading-relaxed font-medium">
                  {selectedKendala.catatanAdmin ? (
                    selectedKendala.catatanAdmin
                  ) : (
                    <span className="text-gray-400 italic">
                      Belum ada tanggapan atau respons dari admin.
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-1">
              <button
                onClick={() => setSelectedKendala(null)}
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
