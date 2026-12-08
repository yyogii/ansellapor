"use client";

import { useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  PackageMinus,
  MapPin,
  Clock,
  Search,
  Edit3,
  Save,
  Building,
  ChevronDown,
  ChevronUp,
  X,
  FileDown,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { updateBarangStatus } from "./actions";
import SuccessModal from "@/components/SuccessModal";

interface BarangItem {
  id: string;
  tanggalPengajuan: string;
  namaBarang: string;
  jumlah: number;
  satuan?: string;
  status: string;
  alasan?: string | null;
  fotoLampiran?: string | null;
  catatanAdmin?: string | null;
  teknisi?: {
    nama: string;
    username: string;
  } | null;
}

interface ProjectItem {
  id: string;
  nama: string;
  lokasi?: string;
  laporanBarang?: BarangItem[];
}

interface AdminBarangKurangClientProps {
  listProjects?: ProjectItem[];
}

const STATUS_OPTIONS = [
  "Kekurangan Barang",
  "Sedang Proses",
  "Proses Pembelian Tokopedia",
  "Sudah ada digudang, proses persiapan",
  "Proses Kirim By Air",
  "Sedang Proses S3, Form Barang Sudah Ke Purchasing",
  "Kerusakan Barang",
  "Barang sudah sampai dilokasi (Diterima)",
];

function formatTanggalId(dateStr: string) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AdminBarangKurangClient({
  listProjects = [],
}: AdminBarangKurangClientProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  const [expandedProjects, setExpandedProjects] = useState<
    Record<string, boolean>
  >(listProjects.reduce((acc, p) => ({ ...acc, [p.id]: true }), {}));

  const [selectedBarang, setSelectedBarang] = useState<{
    barang: BarangItem;
    projectName: string;
  } | null>(null);

  const [editStatus, setEditStatus] = useState("");
  const [editCatatan, setEditCatatan] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const toggleProjectDropdown = (projectId: string) => {
    setExpandedProjects((prev) => ({
      ...prev,
      [projectId]: !prev[projectId],
    }));
  };

  const totalPengajuan = listProjects.reduce(
    (acc, proj) => acc + (proj.laporanBarang?.length || 0),
    0,
  );

  const filteredProjects = listProjects
    .map((proj) => {
      const q = searchQuery.toLowerCase();
      const matchProjectName = proj.nama.toLowerCase().includes(q);
      const filteredBarang = (proj.laporanBarang || []).filter(
        (item) =>
          item.namaBarang.toLowerCase().includes(q) ||
          matchProjectName ||
          item.teknisi?.nama?.toLowerCase().includes(q),
      );
      return {
        ...proj,
        displayBarang: matchProjectName
          ? proj.laporanBarang || []
          : filteredBarang,
      };
    })
    .filter(
      (proj) =>
        proj.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (proj.displayBarang && proj.displayBarang.length > 0),
    );

  const totalFilteredBarang = filteredProjects.reduce(
    (acc, proj) => acc + (proj.displayBarang?.length || 0),
    0,
  );

  const handleDownloadAllPdf = () => {
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const nowText = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    doc.setFillColor(128, 0, 32);
    doc.rect(0, 0, 297, 26, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("ANSELLAPOR — REKAP PENGAJUAN BARANG KURANG", 14, 12);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(
      `Filter: ${searchQuery.trim() ? `"${searchQuery.trim()}"` : "Semua Data"}  |  Total Item: ${totalFilteredBarang}  |  Dicetak: ${nowText}`,
      14,
      20,
    );

    const rows: (string | number)[][] = [];
    let counter = 1;

    filteredProjects.forEach((proj) => {
      const items = proj.displayBarang || [];
      items.forEach((item) => {
        rows.push([
          counter++,
          proj.nama || "-",
          proj.lokasi || "-",
          item.namaBarang || "-",
          `${item.jumlah} ${item.satuan || "PCS"}`,
          item.teknisi?.nama
            ? `${item.teknisi.nama} (@${item.teknisi.username || "-"})`
            : "-",
          formatTanggalId(item.tanggalPengajuan),
          item.status || "Kekurangan Barang",
          item.catatanAdmin || "-",
        ]);
      });
    });

    autoTable(doc, {
      startY: 32,
      head: [
        [
          "No",
          "Project",
          "Lokasi",
          "Nama Barang",
          "Jumlah",
          "Teknisi",
          "Tanggal",
          "Status Alur",
          "Catatan Admin",
        ],
      ],
      body:
        rows.length > 0
          ? rows
          : [
              [
                "-",
                "-",
                "-",
                "Tidak ada data pengajuan barang kurang.",
                "-",
                "-",
                "-",
                "-",
                "-",
              ],
            ],
      styles: {
        fontSize: 8,
        cellPadding: 2.2,
        textColor: [30, 30, 30],
      },
      headStyles: {
        fillColor: [128, 0, 32],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: [250, 245, 246],
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 10 },
        4: { fontStyle: "bold", cellWidth: 22 },
      },
    });

    doc.save(
      `rekap-barang-kurang-${new Date().toISOString().slice(0, 10)}.pdf`,
    );
  };

  const handleDownloadProjectPdf = (
    proj: ProjectItem & { displayBarang?: BarangItem[] },
  ) => {
    const items = proj.displayBarang ?? proj.laporanBarang ?? [];
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const nowText = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    doc.setFillColor(128, 0, 32);
    doc.rect(0, 0, 297, 26, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(
      `ANSELLAPOR — PENGAJUAN BARANG KURANG (${String(proj.nama || "PROJECT").toUpperCase()})`,
      14,
      12,
    );

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(
      `Lokasi: ${proj.lokasi || "-"}  |  Total Item: ${items.length}  |  Dicetak: ${nowText}`,
      14,
      20,
    );

    const rows =
      items.length > 0
        ? items.map((item, idx) => [
            idx + 1,
            item.namaBarang || "-",
            `${item.jumlah} ${item.satuan || "PCS"}`,
            item.teknisi?.nama
              ? `${item.teknisi.nama} (@${item.teknisi.username || "-"})`
              : "-",
            formatTanggalId(item.tanggalPengajuan),
            item.status || "Kekurangan Barang",
            item.catatanAdmin || "-",
          ])
        : [
            [
              "-",
              "Belum ada pengajuan barang kurang untuk project ini.",
              "-",
              "-",
              "-",
              "-",
              "-",
            ],
          ];

    autoTable(doc, {
      startY: 32,
      head: [
        [
          "No",
          "Nama Barang",
          "Jumlah",
          "Teknisi",
          "Tanggal",
          "Status Alur",
          "Catatan Admin",
        ],
      ],
      body: rows,
      styles: {
        fontSize: 8.5,
        cellPadding: 2.5,
        textColor: [30, 30, 30],
      },
      headStyles: {
        fillColor: [128, 0, 32],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: [250, 245, 246],
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 10 },
        2: { fontStyle: "bold", cellWidth: 24 },
      },
    });

    const slug = String(proj.nama || "project")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    doc.save(`barang-kurang-${slug || "project"}.pdf`);
  };

  const handleUpdateStatus = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedBarang) return;

    setIsUpdating(true);
    try {
      const formData = new FormData();
      formData.append("id", selectedBarang.barang.id);
      formData.append("status", editStatus);
      formData.append("catatanAdmin", editCatatan);

      const res = await updateBarangStatus(formData);
      if (res && res.success === false) {
        alert(res.error || "Gagal memperbarui status.");
      } else {
        setSelectedBarang(null);
        setSuccessMessage("Status pengajuan barang berhasil diperbarui!");
        setShowSuccessModal(true);
        router.refresh();
      }
    } catch (error) {
      alert("Terjadi kesalahan sistem saat memperbarui status.");
    } finally {
      setIsUpdating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Barang sudah sampai dilokasi (Diterima)":
      case "Sudah dilokasi":
      case "SELESAI":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Proses Kirim By Air":
        return "bg-sky-50 text-sky-700 border-sky-200";
      case "Proses Pembelian Tokopedia":
        return "bg-orange-50 text-orange-700 border-orange-200";
      case "Sudah ada digudang, proses persiapan":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "Sedang Proses S3, Form Barang Sudah Ke Purchasing":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "Kerusakan Barang":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-amber-50 text-amber-700 border-amber-200";
    }
  };

  return (
    <div className="space-y-8 pb-12 font-sans max-w-7xl mx-auto px-4 sm:px-6">
      {/* ================= HEADER BANNER MODERN MAROON ================= */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-8 text-white shadow-xl border border-rose-950/20">
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-center gap-5">
            <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-md border border-white/10 shadow-2xs">
              <PackageMinus className="h-7 w-7 text-rose-200" />
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-rose-200 backdrop-blur-md border border-white/10 shadow-2xs">
                Manajemen Logistik
              </span>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-white">
                Pengajuan Barang Kurang
              </h1>
              <p className="text-xs sm:text-sm text-rose-100/80 max-w-xl font-medium leading-relaxed">
                Kelola status alur material dari teknisi lapangan melalui
                dropdown interaktif berdasarkan project.
              </p>
            </div>
          </div>

          <div className="bg-black/20 backdrop-blur-md border border-white/15 px-4 py-3 rounded-2xl text-xs font-extrabold text-rose-100 shrink-0">
            Total Pengajuan:{" "}
            <span className="font-mono text-white">{totalPengajuan} Item</span>
          </div>
        </div>
        <div className="absolute -right-12 -bottom-12 h-48 w-48 rounded-full bg-rose-500/10 blur-3xl pointer-events-none"></div>
      </div>

      {/* ================= PENCARIAN, FILTER & DOWNLOAD PDF ================= */}
      <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
        <div>
          <h2 className="text-sm font-extrabold text-gray-900">
            Daftar Project & Dropdown Material
          </h2>
          <p className="text-xs text-gray-500">
            Klik pada baris project untuk membuka atau menutup detail daftar
            pengajuan barang.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari project, barang, atau teknisi..."
              className="w-full bg-gray-50 text-xs text-gray-800 px-4 py-2.5 pl-10 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition font-medium"
            />
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          </div>

          <button
            type="button"
            onClick={handleDownloadAllPdf}
            disabled={totalFilteredBarang === 0}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#800020] hover:bg-[#600018] text-white px-4 py-2.5 text-xs font-extrabold shadow-xs transition cursor-pointer disabled:opacity-40 shrink-0"
          >
            <FileDown className="h-4 w-4" />
            Download PDF ({totalFilteredBarang})
          </button>
        </div>
      </div>

      {/* ================= DAFTAR DROPDOWN PROJECT ================= */}
      <div className="space-y-4">
        {filteredProjects.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-3xl border border-gray-200/80 text-gray-400 font-medium">
            Tidak ada project atau data pengajuan yang cocok dengan pencarian.
          </div>
        ) : (
          filteredProjects.map((proj) => {
            const listBarangProj = proj.displayBarang || [];
            const hasPengajuan = listBarangProj.length > 0;
            const isOpen = !!expandedProjects[proj.id];

            return (
              <div
                key={proj.id}
                className="bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden transition"
              >
                {/* HEADLINE DROPDOWN PROJECT (KLIK UNTUK TOGGLE) */}
                <div
                  onClick={() => toggleProjectDropdown(proj.id)}
                  className="bg-gray-50/90 hover:bg-gray-100/80 px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3 cursor-pointer select-none transition"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-rose-50 text-[#800020] flex items-center justify-center font-bold border border-rose-100 shrink-0 shadow-2xs">
                      <Building className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-gray-900 truncate">
                        {proj.nama}
                      </h3>
                      {proj.lokasi && (
                        <p className="text-[11px] text-gray-500 flex items-center gap-1 font-medium mt-0.5 truncate">
                          <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />{" "}
                          {proj.lokasi}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black shadow-2xs ${
                        hasPengajuan
                          ? "bg-rose-100 text-[#800020] border border-rose-200"
                          : "bg-gray-200/70 text-gray-600 border border-gray-300"
                      }`}
                    >
                      {hasPengajuan
                        ? `${listBarangProj.length} Laporan Barang Kurang`
                        : "Permintaan Barang Belum Ada"}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownloadProjectPdf(proj);
                      }}
                      title={`Download PDF ${proj.nama}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-[#800020] border border-gray-200 hover:border-rose-200 text-xs font-extrabold shadow-2xs transition cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">PDF</span>
                    </button>

                    <div className="w-8 h-8 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-gray-600 shadow-2xs">
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </div>
                </div>

                {/* KONTEN DROPDOWN (TABEL DETAIL BARANG) */}
                {isOpen && (
                  <div className="p-6 animate-in fade-in duration-150">
                    {!hasPengajuan ? (
                      <div className="text-center py-6 text-gray-400 italic text-xs font-medium bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
                        Belum ada pengajuan barang kurang untuk project ini
                        (status kosong / belum ada permintaan).
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-gray-100 text-gray-400 uppercase tracking-wider font-bold text-[11px]">
                              <th className="py-3 px-3 w-10 text-center">No</th>
                              <th className="py-3 px-3">Nama Barang</th>
                              <th className="py-3 px-3">Jumlah</th>
                              <th className="py-3 px-3">Teknisi</th>
                              <th className="py-3 px-3">Tanggal</th>
                              <th className="py-3 px-3 text-center">
                                Status Alur
                              </th>
                              <th className="py-3 px-3 text-center">
                                Aksi / Ubah Status
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {listBarangProj.map((item, idx) => {
                              const badgeStyle = getStatusBadge(item.status);
                              return (
                                <tr
                                  key={item.id}
                                  className="hover:bg-gray-50/50 transition"
                                >
                                  <td className="py-3.5 px-3 text-center font-bold text-gray-400">
                                    {idx + 1}
                                  </td>
                                  <td className="py-3.5 px-3 font-bold text-gray-900">
                                    {item.namaBarang}
                                  </td>
                                  <td className="py-3.5 px-3 font-extrabold text-[#800020]">
                                    {item.jumlah} {item.satuan || "PCS"}
                                  </td>
                                  <td className="py-3.5 px-3 text-gray-700">
                                    <p className="font-bold">
                                      {item.teknisi?.nama || "-"}
                                    </p>
                                    <p className="text-[10px] text-gray-400">
                                      @{item.teknisi?.username || "-"}
                                    </p>
                                  </td>
                                  <td className="py-3.5 px-3 text-gray-500">
                                    {formatTanggalId(item.tanggalPengajuan)}
                                  </td>
                                  <td className="py-3.5 px-3 text-center">
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-black border shadow-2xs ${badgeStyle}`}
                                      title={item.status || "Kekurangan Barang"}
                                    >
                                      <Clock className="w-3.5 h-3.5 shrink-0" />
                                      <span className="truncate max-w-[180px]">
                                        {item.status || "Kekurangan Barang"}
                                      </span>
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-3 text-center">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedBarang({
                                          barang: item,
                                          projectName: proj.nama,
                                        });
                                        setEditStatus(
                                          item.status || "Kekurangan Barang",
                                        );
                                        setEditCatatan(item.catatanAdmin || "");
                                      }}
                                      className="px-3.5 py-2 bg-white hover:bg-[#800020] hover:text-white text-gray-700 border border-gray-200 hover:border-[#800020] rounded-xl text-xs font-black transition shadow-2xs cursor-pointer inline-flex items-center gap-1.5"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" /> Ubah
                                      Status
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* ================= MODAL UBAH STATUS ADMIN ================= */}
      {selectedBarang && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-gray-100 w-full max-w-lg rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-rose-50 text-[#800020] rounded-xl border border-rose-100 shadow-2xs">
                  <Edit3 className="w-4 h-4" />
                </span>
                <h3 className="text-xs font-black uppercase tracking-wider text-gray-900">
                  Ubah Status & Tanggapan Admin
                </h3>
              </div>
              <button
                onClick={() => setSelectedBarang(null)}
                className="p-2 text-gray-400 hover:text-gray-700 rounded-xl bg-gray-50 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateStatus} className="space-y-4 text-xs">
              <div className="bg-gray-50/70 p-4 rounded-2xl border border-gray-100 space-y-2">
                <div>
                  <span className="text-gray-400 font-semibold block">
                    Project
                  </span>
                  <strong className="text-gray-900 font-black text-sm">
                    {selectedBarang.projectName}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-400 font-semibold block">
                    Barang Diminta
                  </span>
                  <strong className="text-gray-900 font-black text-sm">
                    {selectedBarang.barang.namaBarang} (
                    {selectedBarang.barang.jumlah}{" "}
                    {selectedBarang.barang.satuan || "PCS"})
                  </strong>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1.5">
                  Pilih Status Alur Material *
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
                <label className="block font-bold text-gray-700 mb-1.5">
                  Catatan / Tanggapan Admin (Opsional)
                </label>
                <textarea
                  value={editCatatan}
                  onChange={(e) => setEditCatatan(e.target.value)}
                  rows={3}
                  placeholder="Tuliskan catatan tambahan untuk teknisi (misal: No resi pengiriman, estimasi tiba, dll)"
                  className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition font-medium"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedBarang(null)}
                  className="w-1/2 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-2xl text-xs font-black transition cursor-pointer shadow-2xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  style={{ backgroundColor: "#800020" }}
                  className="w-1/2 py-3 hover:opacity-95 text-white font-black rounded-2xl text-xs transition flex items-center justify-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {isUpdating ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= SUCCESS MODAL CUSTOM ================= */}
      <SuccessModal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title="Berhasil Diperbarui"
        message={successMessage}
        buttonText="Oke, Mengerti"
      />
    </div>
  );
}
