"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Users,
  FolderKanban,
  Clock,
  Ban,
  Plus,
  Filter,
  RotateCcw,
  ArrowUpDown,
  FileDown,
  Pencil,
  MoreHorizontal,
  Layers,
  Briefcase,
  User,
  X,
  Search,
  Trash2,
} from "lucide-react";

export interface TeknisiItem {
  id: string;
  nama: string;
  username: string;
  noHp: string;
  foto: string | null;
  divisi: string;
  jabatan: string;
  projectNama: string;
  projectLokasi: string;
  status: "Aktif" | "Standby" | "Tidak Aktif" | string;
}

export interface ProjectOption {
  id: string;
  nama: string;
}

interface DaftarTeknisiClientProps {
  teknisiList: TeknisiItem[];
  listProjectDb: ProjectOption[];
  totalTeknisi: number;
  totalProjectAktif: number;
  totalStandby: number;
  totalTidakAktif: number;
  onDeleteTeknisi?: (id: string) => Promise<void> | void;
}

type SortField = "nama" | "divisi" | "jabatan" | "projectNama" | "status";
type SortOrder = "asc" | "desc";

function formatTanggalExport(date = new Date()) {
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatFileDate(date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function DaftarTeknisiClient({
  teknisiList = [],
  listProjectDb = [],
  totalTeknisi = 0,
  totalProjectAktif = 0,
  totalStandby = 0,
  totalTidakAktif = 0,
  onDeleteTeknisi,
}: DaftarTeknisiClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDivisi, setSelectedDivisi] = useState("ALL");
  const [selectedJabatan, setSelectedJabatan] = useState("ALL");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [sortBy, setSortBy] = useState<SortField>("nama");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [detailTeknisi, setDetailTeknisi] = useState<TeknisiItem | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const divisiOptions = useMemo(() => {
    const set = new Set<string>();
    teknisiList.forEach((t) => {
      if (t.divisi) set.add(t.divisi);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
  }, [teknisiList]);

  const jabatanOptions = useMemo(() => {
    const set = new Set<string>();
    teknisiList.forEach((t) => {
      if (t.jabatan) set.add(t.jabatan);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
  }, [teknisiList]);

  const filteredAndSortedTeknisi = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const targetProjectNama =
      selectedProject !== "ALL"
        ? listProjectDb.find((p) => p.id === selectedProject)?.nama || ""
        : "";

    const filtered = teknisiList.filter((t) => {
      if (normalizedQuery) {
        const haystack = [t.nama, t.username, t.noHp, t.projectNama]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(normalizedQuery)) {
          return false;
        }
      }

      if (
        selectedDivisi !== "ALL" &&
        t.divisi.toUpperCase() !== selectedDivisi.toUpperCase()
      ) {
        return false;
      }

      if (
        selectedJabatan !== "ALL" &&
        t.jabatan.toUpperCase() !== selectedJabatan.toUpperCase()
      ) {
        return false;
      }

      if (selectedProject !== "ALL") {
        if (targetProjectNama) {
          if (t.projectNama !== targetProjectNama) return false;
        } else if (t.projectNama !== selectedProject) {
          return false;
        }
      }

      if (selectedStatus !== "ALL" && t.status !== selectedStatus) {
        return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      const valA = String(a[sortBy] ?? "").toLowerCase();
      const valB = String(b[sortBy] ?? "").toLowerCase();
      const cmp = valA.localeCompare(valB, "id", { sensitivity: "base" });
      return sortOrder === "asc" ? cmp : -cmp;
    });
  }, [
    teknisiList,
    searchQuery,
    selectedDivisi,
    selectedJabatan,
    selectedProject,
    selectedStatus,
    listProjectDb,
    sortBy,
    sortOrder,
  ]);

  const handleResetFilter = () => {
    setSearchQuery("");
    setSelectedDivisi("ALL");
    setSelectedJabatan("ALL");
    setSelectedProject("ALL");
    setSelectedStatus("ALL");
    setSortBy("nama");
    setSortOrder("asc");
  };

  async function handleDeleteTeknisi(id: string) {
    if (!onDeleteTeknisi) return;
    const ok = window.confirm(
      "Yakin ingin menghapus data teknisi ini? Riwayat terkait juga akan terhapus.",
    );
    if (!ok) return;

    try {
      setDeleteError(null);
      setDeletingId(id);
      await onDeleteTeknisi(id);
      setDetailTeknisi((prev) => (prev?.id === id ? null : prev));
    } catch (error) {
      console.error("Gagal menghapus teknisi:", error);
      setDeleteError("Gagal menghapus teknisi. Coba lagi.");
    } finally {
      setDeletingId(null);
    }
  }

  const handleExportPdf = () => {
    try {
      setIsExporting(true);
      const now = new Date();
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });

      doc.setFillColor(128, 0, 32);
      doc.rect(0, 0, 297, 28, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.text("DATA TEKNISI — ANSELLAPOR", 14, 12);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.text(
        `Dicetak pada: ${formatTanggalExport(now)} | Menampilkan ${filteredAndSortedTeknisi.length} dari ${totalTeknisi} Teknisi`,
        14,
        20,
      );

      const filterNotes: string[] = [];
      if (searchQuery.trim()) filterNotes.push(`Cari: "${searchQuery.trim()}"`);
      if (selectedDivisi !== "ALL")
        filterNotes.push(`Divisi: ${selectedDivisi}`);
      if (selectedJabatan !== "ALL")
        filterNotes.push(`Jabatan: ${selectedJabatan}`);
      if (selectedProject !== "ALL") {
        const projLabel =
          listProjectDb.find((p) => p.id === selectedProject)?.nama ||
          selectedProject;
        filterNotes.push(`Project: ${projLabel}`);
      }
      if (selectedStatus !== "ALL")
        filterNotes.push(`Status: ${selectedStatus}`);
      filterNotes.push(
        `Urutan: ${sortBy.toUpperCase()} (${sortOrder === "asc" ? "A - Z" : "Z - A"})`,
      );

      doc.setTextColor(51, 65, 85);
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text(
        `Ringkasan: Total ${totalTeknisi} | Project Aktif ${totalProjectAktif} | Standby ${totalStandby} | Tidak Aktif ${totalTidakAktif}`,
        14,
        36,
      );

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.text(`Filter & Urutan: ${filterNotes.join(" • ")}`, 14, 41.5);

      const rows = filteredAndSortedTeknisi.map((item, idx) => [
        String(idx + 1),
        `${item.nama} (${item.noHp || "Tanpa Nomor HP"})`,
        item.username,
        item.divisi,
        item.jabatan,
        item.projectNama,
        item.status,
      ]);

      autoTable(doc, {
        startY: 45,
        head: [
          [
            "NO",
            "NAMA TEKNISI",
            "USERNAME",
            "DIVISI",
            "JABATAN",
            "PROJECT AKTIF",
            "STATUS",
          ],
        ],
        body:
          rows.length > 0
            ? rows
            : [
                [
                  "-",
                  "Tidak ada data teknisi sesuai filter",
                  "-",
                  "-",
                  "-",
                  "-",
                  "-",
                ],
              ],
        theme: "grid",
        styles: {
          font: "helvetica",
          fontSize: 8.5,
          cellPadding: 2.8,
          textColor: [30, 41, 59],
          valign: "middle",
        },
        headStyles: {
          fillColor: [128, 0, 32],
          textColor: [255, 255, 255],
          fontStyle: "bold",
          halign: "left",
        },
        alternateRowStyles: {
          fillColor: [255, 241, 242],
        },
        columnStyles: {
          0: { halign: "center", cellWidth: 12 },
          6: { halign: "center", cellWidth: 28 },
        },
        margin: { left: 14, right: 14 },
        didDrawPage: (data) => {
          const pageCount = doc.getNumberOfPages();
          doc.setFontSize(8);
          doc.setTextColor(100, 116, 139);
          doc.text(
            `AnsellLapor • Halaman ${data.pageNumber} dari ${pageCount}`,
            14,
            doc.internal.pageSize.getHeight() - 8,
          );
        },
      });

      doc.save(`data-teknisi-${formatFileDate(now)}.pdf`);
    } catch (error) {
      console.error("Gagal mengekspor PDF data teknisi:", error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-12 font-sans">
      {/* HERO BANNER MAROON */}
      <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#38000E] via-[#800020] to-[#260009] px-6 py-7 sm:px-8 sm:py-8 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 border border-white/15 text-white backdrop-blur-xs">
            <Users className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Daftar Teknisi
            </h1>
            <p className="text-xs sm:text-sm text-rose-100/85">
              Kelola data teknisi yang bertugas di setiap project.
            </p>
          </div>
        </div>

        <Link
          href="/admin/teknisi/tambah"
          className="inline-flex items-center justify-center gap-2 self-start sm:self-auto rounded-xl bg-white hover:bg-rose-50 px-4 py-2.5 text-xs font-extrabold text-[#1E293B] shadow-xs transition shrink-0"
        >
          <Plus className="h-4 w-4 text-[#1E293B]" />
          <span>Tambah Teknisi</span>
        </Link>
      </div>

      {/* 4 STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-2xs flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-50/90 border border-rose-100 text-[#800020]">
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              TOTAL TEKNISI
            </p>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-slate-900">
                {totalTeknisi}
              </span>
              <span className="text-xs font-medium text-slate-400">Semua</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-2xs flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50/90 border border-emerald-100 text-emerald-600">
            <FolderKanban className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              PROJECT AKTIF
            </p>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-slate-900">
                {totalProjectAktif}
              </span>
              <span className="text-xs font-medium text-slate-400">
                Bertugas
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-2xs flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50/90 border border-amber-100 text-amber-500">
            <Clock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              STANDBY
            </p>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-slate-900">
                {totalStandby}
              </span>
              <span className="text-xs font-medium text-slate-400">Siap</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-2xs flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 border border-slate-200/80 text-slate-500">
            <Ban className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              TIDAK AKTIF
            </p>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-slate-900">
                {totalTidakAktif}
              </span>
              <span className="text-xs font-medium text-slate-400">Cuti</span>
            </div>
          </div>
        </div>
      </div>

      {/* FILTER & PENGURUTAN DATA */}
      <div className="rounded-2xl bg-white p-5 sm:p-6 border border-slate-200/80 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-[#800020]" />
              <h2 className="text-sm font-extrabold text-slate-900">
                Filter &amp; Pengurutan Data
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Cari nama teknisi atau ubah filter — tabel diperbarui otomatis.
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetFilter}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
            <span>Reset Filter</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="search-teknisi"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-700"
          >
            <Search className="h-3.5 w-3.5 text-[#800020]" />
            <span>Cari Nama Teknisi</span>
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              id="search-teknisi"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ketik nama teknisi, username, no HP, atau project..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-10 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Layers className="h-3.5 w-3.5 text-[#800020]" />
              <span>Divisi</span>
            </label>
            <select
              value={selectedDivisi}
              onChange={(e) => setSelectedDivisi(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition cursor-pointer"
            >
              <option value="ALL">Semua Divisi</option>
              {divisiOptions.map((div) => (
                <option key={div} value={div}>
                  {div}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Briefcase className="h-3.5 w-3.5 text-[#800020]" />
              <span>Jabatan</span>
            </label>
            <select
              value={selectedJabatan}
              onChange={(e) => setSelectedJabatan(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition cursor-pointer"
            >
              <option value="ALL">Semua Jabatan</option>
              {jabatanOptions.map((jab) => (
                <option key={jab} value={jab}>
                  {jab}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <FolderKanban className="h-3.5 w-3.5 text-[#800020]" />
              <span>Project Aktif</span>
            </label>
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition cursor-pointer"
            >
              <option value="ALL">Semua Project</option>
              {listProjectDb.map((proj) => (
                <option key={proj.id} value={proj.id}>
                  {proj.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Users className="h-3.5 w-3.5 text-[#800020]" />
              <span>Status</span>
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition cursor-pointer"
            >
              <option value="ALL">Semua Status</option>
              <option value="Aktif">Aktif</option>
              <option value="Standby">Standby</option>
              <option value="Tidak Aktif">Tidak Aktif</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <ArrowUpDown className="h-3.5 w-3.5 text-[#800020]" />
              <span>Urutkan Berdasarkan</span>
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition cursor-pointer"
            >
              <option value="nama">Nama Teknisi</option>
              <option value="divisi">Divisi</option>
              <option value="jabatan">Jabatan</option>
              <option value="projectNama">Project Aktif</option>
              <option value="status">Status</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Urutan
            </label>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition cursor-pointer"
            >
              <option value="asc">A - Z</option>
              <option value="desc">Z - A</option>
            </select>
          </div>

          <div className="sm:col-span-2 flex items-center justify-between rounded-xl bg-rose-50/80 border border-rose-100/90 px-4 py-2.5 h-[40px]">
            <span className="text-xs font-semibold text-[#800020]">
              Hasil Filter
            </span>
            <span className="text-xs font-extrabold text-[#800020]">
              {filteredAndSortedTeknisi.length} Teknisi
            </span>
          </div>
        </div>
      </div>

      {/* CARD DATA TEKNISI & TABEL */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100">
          <div className="space-y-0.5">
            <h2 className="text-base font-extrabold text-slate-900">
              Data Teknisi
            </h2>
            <p className="text-xs text-slate-400">
              Menampilkan {filteredAndSortedTeknisi.length} dari {totalTeknisi}{" "}
              teknisi.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExporting}
            className="inline-flex items-center justify-center gap-2 self-start sm:self-auto rounded-xl bg-[#800020] hover:bg-[#66001A] disabled:opacity-60 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition cursor-pointer"
          >
            <FileDown className="h-4 w-4" />
            <span>{isExporting ? "Mengekspor..." : "Export PDF"}</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/40 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-5 w-14">NO</th>
                <th className="py-3.5 px-4">NAMA TEKNISI</th>
                <th className="py-3.5 px-4">USERNAME</th>
                <th className="py-3.5 px-4">DIVISI</th>
                <th className="py-3.5 px-4">JABATAN</th>
                <th className="py-3.5 px-4">PROJECT AKTIF</th>
                <th className="py-3.5 px-4">STATUS</th>
                <th className="py-3.5 px-5 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredAndSortedTeknisi.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-12 px-5 text-center text-xs text-slate-400"
                  >
                    Tidak ada data teknisi yang cocok dengan pencarian atau
                    filter yang dipilih.
                  </td>
                </tr>
              ) : (
                filteredAndSortedTeknisi.map((t, index) => {
                  const isAktif = t.status === "Aktif";
                  const isStandby = t.status === "Standby";

                  return (
                    <tr
                      key={t.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-4 px-5 font-medium text-slate-400">
                        {index + 1}
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-xs font-extrabold text-[#800020] border border-rose-100/80">
                            {t.nama.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">
                              {t.nama}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {t.noHp || "Tanpa Nomor HP"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 font-medium text-slate-700">
                        {t.username}
                      </td>

                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700">
                          <Layers className="h-3 w-3 text-slate-500" />
                          <span>{t.divisi.toUpperCase()}</span>
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-100/80 px-2.5 py-1 text-[11px] font-bold text-[#800020]">
                          <Briefcase className="h-3 w-3 text-[#800020]" />
                          <span>{t.jabatan}</span>
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={
                            t.projectNama &&
                            t.projectNama !== "Belum ada project"
                              ? "font-semibold text-slate-800"
                              : "italic text-slate-400"
                          }
                        >
                          {t.projectNama || "Belum ada project"}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            isAktif
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                              : isStandby
                                ? "bg-amber-50/90 text-amber-600 border border-amber-200/70"
                                : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isAktif
                                ? "bg-emerald-500"
                                : isStandby
                                  ? "bg-amber-500"
                                  : "bg-slate-400"
                            }`}
                          />
                          <span>{t.status}</span>
                        </span>
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/admin/teknisi/edit/${t.id}`}
                            title="Edit Teknisi"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#800020] transition"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError(null);
                              setDetailTeknisi(t);
                            }}
                            title="Detail Teknisi"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#800020] transition cursor-pointer"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL DETAIL TEKNISI */}
      {detailTeknisi && (
        <div
          onClick={() => setDetailTeknisi(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between bg-gradient-to-r from-[#400010] to-[#800020] px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <User className="h-4 w-4 text-rose-200" />
                <h3 className="text-sm font-extrabold">Detail Teknisi</h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailTeknisi(null)}
                className="rounded-lg p-1 text-rose-100 hover:bg-white/15 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              {deleteError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-700 font-semibold">
                  {deleteError}
                </div>
              )}

              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-medium">Nama</span>
                <span className="font-bold text-slate-900">
                  {detailTeknisi.nama}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-medium">Username</span>
                <span className="font-semibold text-slate-700">
                  {detailTeknisi.username}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-medium">No. HP</span>
                <span className="font-semibold text-slate-700">
                  {detailTeknisi.noHp || "-"}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-medium">Divisi</span>
                <span className="font-bold text-[#800020]">
                  {detailTeknisi.divisi}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-medium">Jabatan</span>
                <span className="font-semibold text-slate-700">
                  {detailTeknisi.jabatan}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-medium">
                  Project Aktif
                </span>
                <span className="font-semibold text-slate-800 text-right max-w-[60%]">
                  {detailTeknisi.projectNama}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-medium">Lokasi</span>
                <span className="font-semibold text-slate-700 text-right max-w-[60%]">
                  {detailTeknisi.projectLokasi}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-400 font-medium">Status</span>
                <span className="font-bold text-slate-900">
                  {detailTeknisi.status}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3.5 bg-slate-50 border-t border-slate-100 text-xs">
              {onDeleteTeknisi && (
                <button
                  type="button"
                  disabled={deletingId === detailTeknisi.id}
                  onClick={() => handleDeleteTeknisi(detailTeknisi.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 px-4 py-2 font-bold text-white transition cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>
                    {deletingId === detailTeknisi.id ? "Menghapus..." : "Hapus"}
                  </span>
                </button>
              )}
              <Link
                href={`/admin/teknisi/edit/${detailTeknisi.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#800020] hover:bg-[#66001A] px-4 py-2 font-bold text-white transition"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit Data</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
