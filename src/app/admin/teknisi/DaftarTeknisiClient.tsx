"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Users,
  Plus,
  MapPin,
  Edit3,
  Briefcase,
  Layers,
  Filter,
  RotateCcw,
  FolderKanban,
  Clock,
  Ban,
  MoreHorizontal,
  Download,
  ArrowUpDown,
  FileText,
} from "lucide-react";

type Teknisi = {
  id: string;
  nama: string;
  username: string;
  noHp: string;
  foto: string | null;
  divisi: string;
  jabatan: string;
  projectNama: string;
  projectLokasi: string;
  status: string;
};

type Project = {
  id: string;
  nama: string;
};

type Props = {
  teknisiList: Teknisi[];
  listProjectDb: Project[];
  totalTeknisi: number;
  totalProjectAktif: number;
  totalStandby: number;
  totalTidakAktif: number;
};

export default function DaftarTeknisiClient({
  teknisiList,
  listProjectDb,
  totalTeknisi,
  totalProjectAktif,
  totalStandby,
  totalTidakAktif,
}: Props) {
  // FILTER
  const [divisi, setDivisi] = useState("Semua");
  const [jabatan, setJabatan] = useState("Semua");
  const [project, setProject] = useState("Semua");
  const [status, setStatus] = useState("Semua");

  // SORTING
  const [sortBy, setSortBy] = useState("nama");
  const [sortOrder, setSortOrder] = useState("asc");

  const tanggalCetak = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // PILIHAN FILTER BERDASARKAN DATA DATABASE
  const pilihanDivisi = useMemo(() => {
    return Array.from(
      new Set(
        teknisiList.map((t) => t.divisi).filter((v) => v && v.trim() !== ""),
      ),
    ).sort((a, b) => a.localeCompare(b, "id"));
  }, [teknisiList]);

  const pilihanJabatan = useMemo(() => {
    return Array.from(
      new Set(
        teknisiList.map((t) => t.jabatan).filter((v) => v && v.trim() !== ""),
      ),
    ).sort((a, b) => a.localeCompare(b, "id"));
  }, [teknisiList]);

  // FILTER DAN SORTING LANGSUNG TANPA REQUEST KE SERVER
  const filteredTeknisi = useMemo(() => {
    const result = teknisiList.filter((t) => {
      if (
        divisi !== "Semua" &&
        t.divisi.toLowerCase() !== divisi.toLowerCase()
      ) {
        return false;
      }

      if (jabatan !== "Semua" && t.jabatan !== jabatan) {
        return false;
      }

      if (project !== "Semua" && t.projectNama !== project) {
        return false;
      }

      if (status !== "Semua" && t.status !== status) {
        return false;
      }

      return true;
    });

    result.sort((a, b) => {
      let valueA = "";
      let valueB = "";

      switch (sortBy) {
        case "nama":
          valueA = a.nama;
          valueB = b.nama;
          break;

        case "divisi":
          valueA = a.divisi;
          valueB = b.divisi;
          break;

        case "jabatan":
          valueA = a.jabatan;
          valueB = b.jabatan;
          break;

        case "project":
          valueA = a.projectNama;
          valueB = b.projectNama;
          break;

        case "status":
          valueA = a.status;
          valueB = b.status;
          break;

        default:
          valueA = a.nama;
          valueB = b.nama;
      }

      const comparison = valueA.localeCompare(valueB, "id", {
        sensitivity: "base",
        numeric: true,
      });

      return sortOrder === "asc" ? comparison : -comparison;
    });

    return result;
  }, [teknisiList, divisi, jabatan, project, status, sortBy, sortOrder]);

  // RESET FILTER
  function resetFilter() {
    setDivisi("Semua");
    setJabatan("Semua");
    setProject("Semua");
    setStatus("Semua");
    setSortBy("nama");
    setSortOrder("asc");
  }

  // EXPORT PDF MELALUI PRINT BROWSER
  function exportPDF() {
    window.print();
  }

  return (
    <>
      {/* STYLE KHUSUS PDF */}
      <style jsx global>{`
        @page {
          size: A4 landscape;
          margin: 12mm;
        }

        @media print {
          html,
          body {
            background: #ffffff !important;
            color: #222222 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          body * {
            visibility: hidden !important;
          }

          #ansellap or-print,
          #ansellap or-print * {
            visibility: visible !important;
          }

          #ansellap or-print {
            display: block !important;
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
          }

          .no-print {
            display: none !important;
          }

          .pdf-header {
            background: #800020 !important;
            color: #ffffff !important;
            padding: 22px 25px !important;
            margin-bottom: 18px !important;
          }

          .pdf-table {
            width: 100% !important;
            border-collapse: collapse !important;
            font-size: 10px !important;
          }

          .pdf-table thead {
            display: table-header-group !important;
          }

          .pdf-table th {
            background: #800020 !important;
            color: #ffffff !important;
            border: 1px solid #800020 !important;
            padding: 10px 8px !important;
            text-align: left !important;
            font-weight: bold !important;
          }

          .pdf-table td {
            border: none !important;
            padding: 9px 8px !important;
            color: #333333 !important;
            vertical-align: middle !important;
          }

          .pdf-table tbody tr:nth-child(even) {
            background: #f1f1f1 !important;
          }

          .pdf-table tbody tr:nth-child(odd) {
            background: #ffffff !important;
          }

          .pdf-table tr {
            page-break-inside: avoid !important;
          }

          .pdf-summary {
            display: flex !important;
            gap: 12px !important;
            margin-bottom: 16px !important;
          }

          .pdf-summary-item {
            flex: 1 !important;
            border: 1px solid #dddddd !important;
            padding: 11px !important;
          }

          .pdf-footer {
            margin-top: 20px !important;
            border-top: 1px solid #dddddd !important;
            padding-top: 10px !important;
            font-size: 9px !important;
            color: #777777 !important;
          }
        }

        @media screen {
          #ansellap or-print {
            display: none;
          }
        }
      `}</style>

      <div className="mx-auto max-w-7xl space-y-6 px-3 pb-12 font-sans text-gray-800 sm:px-6">
        {/* BREADCRUMB */}

        <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
          <span>Manajemen Teknisi</span>
          <span>/</span>
          <span className="font-bold text-gray-900">Daftar Teknisi</span>
        </div>

        {/* HEADER */}

        <div className="relative flex flex-col justify-between gap-6 overflow-hidden rounded-3xl border border-rose-950/25 bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-6 text-white shadow-xl sm:flex-row sm:items-center sm:p-8">
          <div className="relative z-10 flex items-center gap-4 sm:gap-5">
            <div className="shrink-0 rounded-2xl border border-white/15 bg-white/10 p-3.5">
              <Users className="h-7 w-7" />
            </div>

            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">
                Daftar Teknisi
              </h1>

              <p className="mt-1 text-xs font-medium text-rose-100/80 sm:text-sm">
                Kelola data teknisi yang bertugas di setiap project.
              </p>
            </div>
          </div>

          <Link
            href="/admin/teknisi/tambah"
            className="relative z-10 inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-xs font-bold text-[#800020] shadow-lg transition hover:bg-rose-50"
          >
            <Plus className="h-4 w-4" />
            Tambah Teknisi
          </Link>

          <div className="pointer-events-none absolute -bottom-12 -right-12 h-48 w-48 rounded-full bg-rose-500/10 blur-3xl" />
        </div>

        {/* STATISTIK */}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            icon={<Users className="h-5 w-5" />}
            label="Total Teknisi"
            value={totalTeknisi}
            suffix="Semua"
            color="rose"
          />

          <StatCard
            icon={<FolderKanban className="h-5 w-5" />}
            label="Project Aktif"
            value={totalProjectAktif}
            suffix="Bertugas"
            color="green"
          />

          <StatCard
            icon={<Clock className="h-5 w-5" />}
            label="Standby"
            value={totalStandby}
            suffix="Siap"
            color="amber"
          />

          <StatCard
            icon={<Ban className="h-5 w-5" />}
            label="Tidak Aktif"
            value={totalTidakAktif}
            suffix="Cuti"
            color="gray"
          />
        </div>

        {/* FILTER DAN SORTING DALAM SATU CARD */}

        <div className="rounded-3xl border border-gray-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-col justify-between gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-black text-gray-900">
                <Filter className="h-4 w-4 text-[#800020]" />
                Filter & Pengurutan Data
              </h2>

              <p className="mt-1 text-[11px] text-gray-400">
                Tabel akan diperbarui otomatis saat pilihan diubah.
              </p>
            </div>

            <button
              type="button"
              onClick={resetFilter}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-xs font-bold text-gray-600 transition hover:bg-gray-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filter
            </button>
          </div>

          {/* FILTER */}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <FilterSelect
              label="Divisi"
              icon={<Layers className="h-3.5 w-3.5" />}
              value={divisi}
              onChange={setDivisi}
            >
              <option value="Semua">Semua Divisi</option>
              {pilihanDivisi.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </FilterSelect>

            <FilterSelect
              label="Jabatan"
              icon={<Briefcase className="h-3.5 w-3.5" />}
              value={jabatan}
              onChange={setJabatan}
            >
              <option value="Semua">Semua Jabatan</option>
              {pilihanJabatan.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </FilterSelect>

            <FilterSelect
              label="Project Aktif"
              icon={<FolderKanban className="h-3.5 w-3.5" />}
              value={project}
              onChange={setProject}
            >
              <option value="Semua">Semua Project</option>
              {listProjectDb.map((item) => (
                <option key={item.id} value={item.nama}>
                  {item.nama}
                </option>
              ))}
              <option value="Belum ada project">Belum ada project</option>
            </FilterSelect>

            <FilterSelect
              label="Status"
              icon={<Users className="h-3.5 w-3.5" />}
              value={status}
              onChange={setStatus}
            >
              <option value="Semua">Semua Status</option>
              <option value="Aktif">Aktif</option>
              <option value="Standby">Standby</option>
              <option value="Tidak Aktif">Tidak Aktif</option>
            </FilterSelect>
          </div>

          {/* SORTING */}

          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-gray-100 pt-5 sm:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1.5 xl:col-span-2">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-500">
                <ArrowUpDown className="h-3.5 w-3.5 text-[#800020]" />
                Urutkan Berdasarkan
              </label>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs font-semibold text-gray-700 outline-none transition focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10"
              >
                <option value="nama">Nama Teknisi</option>
                <option value="divisi">Divisi</option>
                <option value="jabatan">Jabatan</option>
                <option value="project">Project Aktif</option>
                <option value="status">Status</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-gray-500">
                Urutan
              </label>

              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs font-semibold text-gray-700 outline-none transition focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10"
              >
                <option value="asc">A - Z</option>
                <option value="desc">Z - A</option>
              </select>
            </div>

            <div className="flex items-end">
              <div className="flex w-full items-center justify-between rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-bold text-[#800020]">
                <span>Hasil Filter</span>
                <span>{filteredTeknisi.length} Teknisi</span>
              </div>
            </div>
          </div>
        </div>

        {/* TABEL DATA */}

        <div className="space-y-5 rounded-3xl border border-gray-200/80 bg-white p-4 shadow-sm sm:p-6 md:p-8">
          <div className="flex flex-col justify-between gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-black text-gray-900">Data Teknisi</h2>

              <p className="mt-1 text-[11px] text-gray-400">
                Menampilkan {filteredTeknisi.length} dari {totalTeknisi}{" "}
                teknisi.
              </p>
            </div>

            <button
              type="button"
              onClick={exportPDF}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#800020] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#600018] active:scale-95"
            >
              <Download className="h-4 w-4" />
              Export PDF
            </button>
          </div>

          {/* DESKTOP TABLE */}

          <div className="hidden overflow-x-auto rounded-2xl border border-gray-100 lg:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/70 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  <th className="w-12 px-4 py-4 text-center">No</th>
                  <th className="px-4 py-4">Nama Teknisi</th>
                  <th className="px-4 py-4">Username</th>
                  <th className="px-4 py-4">Divisi</th>
                  <th className="px-4 py-4">Jabatan</th>
                  <th className="px-4 py-4">Project Aktif</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="w-24 px-4 py-4 text-center">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-50">
                {filteredTeknisi.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-12 text-center italic text-gray-400"
                    >
                      Tidak ada data teknisi yang sesuai dengan filter.
                    </td>
                  </tr>
                ) : (
                  filteredTeknisi.map((t, index) => (
                    <tr
                      key={t.id}
                      className="group transition hover:bg-gray-50/80"
                    >
                      <td className="px-4 py-4 text-center font-bold text-gray-400">
                        {index + 1}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar teknisi={t} />

                          <div>
                            <p className="font-bold text-gray-900 transition group-hover:text-[#800020]">
                              {t.nama}
                            </p>

                            <p className="mt-0.5 text-[10px] text-gray-400">
                              {t.noHp || "Tanpa Nomor HP"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 font-medium text-gray-600">
                        {t.username}
                      </td>

                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-100/80 px-3 py-1.5 text-[10px] font-semibold text-gray-700">
                          <Layers className="h-3 w-3 text-[#800020]" />
                          {t.divisi}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-rose-100 bg-rose-50/60 px-3 py-1.5 text-[10px] font-semibold text-[#800020]">
                          <Briefcase className="h-3 w-3" />
                          {t.jabatan}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        {t.projectNama !== "Belum ada project" ? (
                          <div>
                            <p className="text-[11px] font-bold text-gray-800">
                              {t.projectNama}
                            </p>

                            <span className="mt-0.5 flex items-center gap-1 text-[10px] text-gray-400">
                              <MapPin className="h-2.5 w-2.5" />
                              {t.projectLokasi}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] italic text-gray-400">
                            Belum ada project
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge status={t.status} />
                      </td>

                      <td className="px-4 py-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <Link
                            href={`/admin/teknisi/edit/${t.id}`}
                            className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 shadow-sm transition hover:border-rose-200 hover:bg-rose-50 hover:text-[#800020]"
                            title="Edit Teknisi"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Link>

                          <button
                            type="button"
                            className="rounded-xl border border-gray-200 bg-white p-2 text-gray-600 shadow-sm transition hover:bg-gray-50"
                            title="Menu Lainnya"
                          >
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* MOBILE CARD */}

          <div className="space-y-3 lg:hidden">
            {filteredTeknisi.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 py-12 text-center text-xs italic text-gray-400">
                Tidak ada data teknisi yang sesuai dengan filter.
              </div>
            ) : (
              filteredTeknisi.map((t, index) => (
                <div
                  key={t.id}
                  className="space-y-3.5 rounded-2xl border border-gray-200/80 bg-white p-4 transition hover:border-rose-200"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar teknisi={t} />

                      <div className="min-w-0">
                        <div className="mb-1 flex items-center gap-2">
                          <span className="text-[10px] font-bold text-gray-400">
                            #{index + 1}
                          </span>

                          <StatusBadge status={t.status} />
                        </div>

                        <h3 className="truncate text-sm font-bold text-gray-900">
                          {t.nama}
                        </h3>

                        <p className="truncate text-[10px] text-gray-400">
                          @{t.username}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/admin/teknisi/edit/${t.id}`}
                      className="rounded-xl border border-gray-200 p-2 text-gray-600"
                      title="Edit Teknisi"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-gray-100 pt-3">
                    <div>
                      <p className="mb-1 text-[9px] font-bold uppercase tracking-wider text-gray-400">
                        Divisi
                      </p>

                      <span className="inline-flex rounded-lg bg-gray-100 px-2.5 py-1 text-[10px] font-semibold text-gray-700">
                        {t.divisi}
                      </span>
                    </div>

                    <div>
                      <p className="mb-1 text-[9px] font-bold uppercase tracking-wider text-gray-400">
                        Jabatan
                      </p>

                      <span className="inline-flex rounded-lg bg-rose-50 px-2.5 py-1 text-[10px] font-semibold text-[#800020]">
                        {t.jabatan}
                      </span>
                    </div>

                    <div className="col-span-2">
                      <p className="mb-1 text-[9px] font-bold uppercase tracking-wider text-gray-400">
                        Project Aktif
                      </p>

                      <p className="text-xs font-bold text-gray-800">
                        {t.projectNama}
                      </p>

                      <p className="mt-0.5 flex items-center gap-1 text-[10px] text-gray-400">
                        <MapPin className="h-3 w-3" />
                        {t.projectLokasi}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* FOOTER */}

          <div className="flex flex-col justify-between gap-2 border-t border-gray-100 pt-4 text-[11px] text-gray-500 sm:flex-row sm:items-center">
            <p>
              Menampilkan{" "}
              <strong className="text-gray-800">
                {filteredTeknisi.length}
              </strong>{" "}
              dari <strong className="text-gray-800">{totalTeknisi}</strong>{" "}
              data teknisi.
            </p>

            <p className="font-medium text-gray-400">
              ANSELLAPOR · Manajemen Teknisi
            </p>
          </div>
        </div>
      </div>

      {/* AREA KHUSUS PDF */}

      <div id="ansellap or-print">
        <div className="pdf-header">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-black tracking-wide">ANSELLAPOR</h1>

              <p className="mt-1 text-xs font-semibold tracking-widest text-rose-100">
                SISTEM INFORMASI PELAPORAN DAN MONITORING
              </p>
            </div>

            <FileText className="h-10 w-10 text-white/80" />
          </div>

          <div className="mt-6 border-t border-white/20 pt-4">
            <h2 className="text-lg font-extrabold">LAPORAN DATA TEKNISI</h2>

            <p className="mt-1 text-xs text-rose-100">
              Tanggal Cetak: {tanggalCetak}
            </p>
          </div>
        </div>

        {/* RINGKASAN PDF */}

        <div className="pdf-summary">
          <PrintSummary label="Total Teknisi" value={filteredTeknisi.length} />

          <PrintSummary
            label="Aktif"
            value={filteredTeknisi.filter((t) => t.status === "Aktif").length}
          />

          <PrintSummary
            label="Standby"
            value={filteredTeknisi.filter((t) => t.status === "Standby").length}
          />

          <PrintSummary
            label="Tidak Aktif"
            value={
              filteredTeknisi.filter((t) => t.status === "Tidak Aktif").length
            }
          />
        </div>

        {/* FILTER YANG DIGUNAKAN */}

        <div className="mb-4 text-[10px] text-gray-600">
          <strong>Filter laporan:</strong> Divisi: {divisi} | Jabatan: {jabatan}{" "}
          | Project: {project} | Status: {status}
        </div>

        {/* TABEL PDF */}

        <table className="pdf-table">
          <thead>
            <tr>
              <th style={{ width: "35px" }}>No</th>
              <th>Nama Teknisi</th>
              <th>Username</th>
              <th>Nomor HP</th>
              <th>Divisi</th>
              <th>Jabatan</th>
              <th>Project Aktif</th>
              <th>Lokasi</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {filteredTeknisi.map((t, index) => (
              <tr key={t.id}>
                <td>{index + 1}</td>
                <td>{t.nama}</td>
                <td>{t.username}</td>
                <td>{t.noHp || "-"}</td>
                <td>{t.divisi}</td>
                <td>{t.jabatan}</td>
                <td>{t.projectNama}</td>
                <td>{t.projectLokasi}</td>
                <td>{t.status}</td>
              </tr>
            ))}

            {filteredTeknisi.length === 0 && (
              <tr>
                <td colSpan={9} className="text-center">
                  Tidak ada data teknisi.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="pdf-footer">
          <p>Dokumen ini dibuat secara otomatis melalui sistem ANSELLAPOR.</p>
          <p className="mt-1">Laporan Data Teknisi · Administrator</p>
        </div>
      </div>
    </>
  );
}

// ========================================================
// KOMPONEN STATISTIK
// ========================================================

function StatCard({
  icon,
  label,
  value,
  suffix,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  suffix: string;
  color: "rose" | "green" | "amber" | "gray";
}) {
  const styles = {
    rose: "border-rose-100 bg-rose-50 text-[#800020]",
    green: "border-emerald-100 bg-emerald-50 text-emerald-600",
    amber: "border-amber-100 bg-amber-50 text-amber-600",
    gray: "border-gray-200 bg-gray-100 text-gray-500",
  };

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-gray-200/80 bg-white p-3.5 shadow-sm sm:gap-4 sm:p-4">
      <div className={`shrink-0 rounded-xl border p-2.5 ${styles[color]}`}>
        {icon}
      </div>

      <div className="min-w-0">
        <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-gray-400 sm:text-[11px]">
          {label}
        </p>

        <h3 className="truncate text-base font-black text-gray-900 sm:text-lg">
          {value}{" "}
          <span className="hidden text-[10px] font-medium text-gray-400 sm:inline">
            {suffix}
          </span>
        </h3>
      </div>
    </div>
  );
}

// ========================================================
// KOMPONEN FILTER
// ========================================================

function FilterSelect({
  label,
  icon,
  value,
  onChange,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-500">
        <span className="text-[#800020]">{icon}</span>
        {label}
      </label>

      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs font-medium text-gray-700 outline-none transition focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/10"
      >
        {children}
      </select>
    </div>
  );
}

// ========================================================
// KOMPONEN AVATAR
// ========================================================

function Avatar({ teknisi }: { teknisi: Teknisi }) {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50 to-rose-100/50 text-sm font-black text-[#800020] shadow-sm">
      {teknisi.foto ? (
        <img
          src={teknisi.foto}
          alt={teknisi.nama}
          className="h-full w-full object-cover"
        />
      ) : (
        teknisi.nama.charAt(0).toUpperCase()
      )}
    </div>
  );
}

// ========================================================
// KOMPONEN STATUS
// ========================================================

function StatusBadge({ status }: { status: string }) {
  const style =
    status === "Aktif"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : status === "Tidak Aktif"
        ? "border-gray-200 bg-gray-100 text-gray-600"
        : "border-amber-200 bg-amber-50 text-amber-700";

  const dot =
    status === "Aktif"
      ? "bg-emerald-500"
      : status === "Tidak Aktif"
        ? "bg-gray-400"
        : "bg-amber-500";

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[10px] font-bold ${style}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}

// ========================================================
// KOMPONEN RINGKASAN PDF
// ========================================================

function PrintSummary({ label, value }: { label: string; value: number }) {
  return (
    <div className="pdf-summary-item">
      <p className="text-[9px] text-gray-500">{label}</p>
      <p className="mt-1 text-base font-bold text-gray-900">{value}</p>
    </div>
  );
}
