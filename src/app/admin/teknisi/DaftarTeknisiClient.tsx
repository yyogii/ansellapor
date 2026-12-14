"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Users,
  UserCheck,
  Clock,
  UserX,
  Search,
  FileDown,
  Plus,
  MapPin,
  Briefcase,
  Phone,
  Pencil,
  RotateCcw,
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
}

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
}: DaftarTeknisiClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDivisi, setSelectedDivisi] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedProject, setSelectedProject] = useState("ALL");
  const [isExporting, setIsExporting] = useState(false);

  const divisiOptions = useMemo(() => {
    const set = new Set<string>();
    teknisiList.forEach((t) => {
      if (t.divisi) set.add(t.divisi);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [teknisiList]);

  const filteredTeknisi = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return teknisiList.filter((t) => {
      if (
        selectedDivisi !== "ALL" &&
        t.divisi.toUpperCase() !== selectedDivisi.toUpperCase()
      ) {
        return false;
      }

      if (selectedStatus !== "ALL" && t.status !== selectedStatus) {
        return false;
      }

      if (selectedProject !== "ALL") {
        const targetProj = listProjectDb.find((p) => p.id === selectedProject);
        if (targetProj && t.projectNama !== targetProj.nama) {
          return false;
        }
      }

      if (!q) return true;

      return (
        t.nama.toLowerCase().includes(q) ||
        t.username.toLowerCase().includes(q) ||
        t.divisi.toLowerCase().includes(q) ||
        t.jabatan.toLowerCase().includes(q) ||
        t.projectNama.toLowerCase().includes(q) ||
        t.projectLokasi.toLowerCase().includes(q) ||
        t.noHp.toLowerCase().includes(q)
      );
    });
  }, [
    teknisiList,
    searchQuery,
    selectedDivisi,
    selectedStatus,
    selectedProject,
    listProjectDb,
  ]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedDivisi("ALL");
    setSelectedStatus("ALL");
    setSelectedProject("ALL");
  };

  const handleExportPdf = () => {
    try {
      setIsExporting(true);
      const now = new Date();
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });

      // Header Banner Maroon (#800020)
      doc.setFillColor(128, 0, 32);
      doc.rect(0, 0, 297, 28, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.text("REKAP DATA TEKNISI — ANSELLAPOR", 14, 12);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.text(
        `Dicetak pada: ${formatTanggalExport(now)} | Total Ditampilkan: ${filteredTeknisi.length} dari ${totalTeknisi} Teknisi`,
        14,
        20,
      );

      // Ringkasan filter aktif & statistik
      const filterInfo: string[] = [];
      if (selectedDivisi !== "ALL")
        filterInfo.push(`Divisi: ${selectedDivisi}`);
      if (selectedStatus !== "ALL")
        filterInfo.push(`Status: ${selectedStatus}`);
      if (selectedProject !== "ALL") {
        const projName =
          listProjectDb.find((p) => p.id === selectedProject)?.nama ||
          selectedProject;
        filterInfo.push(`Project: ${projName}`);
      }
      if (searchQuery.trim())
        filterInfo.push(`Pencarian: "${searchQuery.trim()}"`);

      doc.setTextColor(51, 65, 85);
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text(
        `Ringkasan Keseluruhan: Total ${totalTeknisi} | Aktif ${totalProjectAktif} | Standby ${totalStandby} | Tidak Aktif ${totalTidakAktif}`,
        14,
        36,
      );

      if (filterInfo.length > 0) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.text(`Filter Aktif: ${filterInfo.join(" • ")}`, 14, 41.5);
      }

      const tableRows = filteredTeknisi.map((item, idx) => [
        String(idx + 1),
        item.nama,
        item.username,
        item.divisi,
        item.jabatan,
        item.projectNama,
        item.projectLokasi,
        item.noHp || "-",
        item.status,
      ]);

      autoTable(doc, {
        startY: filterInfo.length > 0 ? 45 : 40,
        head: [
          [
            "No",
            "Nama Teknisi",
            "Username",
            "Divisi",
            "Jabatan",
            "Project Aktif",
            "Lokasi",
            "No. HP",
            "Status",
          ],
        ],
        body:
          tableRows.length > 0
            ? tableRows
            : [
                [
                  "-",
                  "Tidak ada data teknisi sesuai filter",
                  "-",
                  "-",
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
          cellPadding: 2.5,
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
          0: { halign: "center", cellWidth: 10 },
          7: { cellWidth: 28 },
          8: { halign: "center", cellWidth: 22 },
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

      doc.save(`daftar-teknisi-${formatFileDate(now)}.pdf`);
    } catch (error) {
      console.error("Gagal mengekspor PDF daftar teknisi:", error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-12 font-sans">
      {/* HEADER BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-6 sm:p-8 text-white shadow-xl border border-rose-950/25 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-2 rounded-full bg-rose-950/60 px-3.5 py-1 text-[11px] font-semibold text-rose-200 border border-rose-900/50">
            <span className="h-2 w-2 rounded-full bg-rose-400 animate-pulse" />
            Manajemen SDM Lapangan
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Daftar Teknisi
          </h1>
          <p className="text-xs sm:text-sm text-rose-100/85">
            Kelola data teknisi, divisi penugasan, status project, dan ekspor
            rekap laporan dalam format PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExporting}
            className="inline-flex items-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 disabled:opacity-60 border border-white/20 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md transition cursor-pointer"
          >
            <FileDown className="h-4 w-4 text-rose-200" />
            <span>{isExporting ? "Menyiapkan PDF..." : "Export PDF"}</span>
          </button>

          <Link
            href="/admin/teknisi/tambah"
            className="inline-flex items-center gap-2 rounded-2xl bg-white text-[#800020] hover:bg-rose-50 px-4 py-2.5 text-xs font-extrabold shadow-md transition"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Teknisi</span>
          </Link>
        </div>
      </div>

      {/* STATISTIK RINGKASAN */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-white p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Teknisi
            </p>
            <p className="mt-1 text-2xl font-black text-slate-900">
              {totalTeknisi}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-[#800020] border border-rose-100">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Project Aktif
            </p>
            <p className="mt-1 text-2xl font-black text-emerald-700">
              {totalProjectAktif}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-100">
            <UserCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Standby
            </p>
            <p className="mt-1 text-2xl font-black text-amber-700">
              {totalStandby}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 border border-amber-100">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Tidak Aktif
            </p>
            <p className="mt-1 text-2xl font-black text-slate-600">
              {totalTidakAktif}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 border border-slate-200">
            <UserX className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* FILTER & PENCARIAN */}
      <div className="rounded-3xl bg-white p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama teknisi, divisi, project, atau lokasi..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 py-2.5 pl-10 pr-4 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedDivisi}
            onChange={(e) => setSelectedDivisi(e.target.value)}
            className="rounded-2xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs font-bold text-slate-700 outline-none focus:bg-white focus:border-[#800020] cursor-pointer"
          >
            <option value="ALL">Semua Divisi</option>
            {divisiOptions.map((div) => (
              <option key={div} value={div}>
                {div}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="rounded-2xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs font-bold text-slate-700 outline-none focus:bg-white focus:border-[#800020] cursor-pointer"
          >
            <option value="ALL">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Standby">Standby</option>
            <option value="Tidak Aktif">Tidak Aktif</option>
          </select>

          <select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            className="rounded-2xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs font-bold text-slate-700 outline-none focus:bg-white focus:border-[#800020] cursor-pointer"
          >
            <option value="ALL">Semua Project</option>
            {listProjectDb.map((proj) => (
              <option key={proj.id} value={proj.id}>
                {proj.nama}
              </option>
            ))}
          </select>

          {(searchQuery ||
            selectedDivisi !== "ALL" ||
            selectedStatus !== "ALL" ||
            selectedProject !== "ALL") && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-100 px-3.5 py-2.5 text-xs font-bold text-slate-600 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* DAFTAR TEKNISI */}
      {filteredTeknisi.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-2">
          <p className="text-sm font-extrabold text-slate-800">
            Tidak ada data teknisi yang sesuai
          </p>
          <p className="text-xs text-slate-500">
            Coba ubah kata kunci pencarian atau reset filter yang aktif.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Teknisi</th>
                  <th className="py-3.5 px-4">Divisi & Jabatan</th>
                  <th className="py-3.5 px-4">Project Aktif</th>
                  <th className="py-3.5 px-4">Kontak</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredTeknisi.map((t) => {
                  const isAktif = t.status === "Aktif";
                  const isStandby = t.status === "Standby";

                  return (
                    <tr
                      key={t.id}
                      className="hover:bg-rose-50/30 transition-colors"
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-xs font-extrabold text-[#800020] border border-rose-100">
                            {t.nama.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{t.nama}</p>
                            <p className="text-[11px] text-slate-400">
                              @{t.username}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-extrabold text-[#800020] uppercase">
                          {t.divisi}
                        </span>
                        <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
                          <Briefcase className="h-3 w-3 text-slate-400" />
                          {t.jabatan}
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <p className="font-bold text-slate-800">
                          {t.projectNama}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {t.projectLokasi}
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {t.noHp || "-"}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase ${
                            isAktif
                              ? "bg-emerald-100 text-emerald-800"
                              : isStandby
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>

                      <td className="py-4 px-5 text-right">
                        <Link
                          href={`/admin/teknisi/edit/${t.id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-[#800020] hover:border-rose-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 transition"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
