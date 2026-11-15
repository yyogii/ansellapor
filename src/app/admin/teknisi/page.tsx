import { db } from "@/lib/db";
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
} from "lucide-react";

export default async function DaftarTeknisiPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const divisiFilter = (resolvedParams?.divisi as string) || "Semua";
  const jabatanFilter = (resolvedParams?.jabatan as string) || "Semua";
  const projectFilter = (resolvedParams?.project as string) || "Semua";
  const statusFilter = (resolvedParams?.status as string) || "Semua";
  const sortBy = (resolvedParams?.sortBy as string) || "nama";
  const sortOrder = (resolvedParams?.sortOrder as string) || "asc";

  // Ambil data project dari database untuk dropdown filter Project Aktif
  const listProjectDb = await db.project.findMany({
    select: { id: true, nama: true },
    orderBy: { nama: "asc" },
  });

  // Ambil data teknisi beserta relasinya
  const teknisiList = await db.user.findMany({
    where: { role: "TEKNISI" },
    include: {
      projectAssignments: {
        include: {
          project: {
            include: {
              masterPekerjaan: true,
              laporanHarian: {
                include: {
                  detailPekerjaan: true,
                },
              },
            },
          },
        },
      },
    },
  });

  // --- HITUNG STATISTIK HEADER ---
  const totalTeknisi = teknisiList.length;
  let totalProjectAktif = 0;
  let totalStandby = 0;
  let totalTidakAktif = 0;

  teknisiList.forEach((t: any) => {
    const activeAssignment =
      t.projectAssignments?.find(
        (pa: any) => pa?.project?.status === "Aktif",
      ) || t.projectAssignments?.[0];

    if (t.status === "TIDAK_AKTIF" || t.isAktif === false) {
      totalTidakAktif++;
    } else if (
      activeAssignment &&
      activeAssignment?.project?.status === "Aktif"
    ) {
      totalProjectAktif++;
    } else {
      totalStandby++;
    }
  });

  // --- FILTER & SORTING DATA ---
  const filteredTeknisi = teknisiList.filter((t: any) => {
    const activeAssignment =
      t.projectAssignments?.find(
        (pa: any) => pa?.project?.status === "Aktif",
      ) || t.projectAssignments?.[0];
    const projectNama = activeAssignment?.project?.nama || "Belum ada project";
    const divisi = (t.divisi || activeAssignment?.divisi || "Umum").trim();
    const jabatan = t.jabatan || "Teknisi";

    let statusLabel = "Standby";
    if (t.status === "TIDAK_AKTIF" || t.isAktif === false) {
      statusLabel = "Tidak Aktif";
    } else if (
      activeAssignment &&
      activeAssignment?.project?.status === "Aktif"
    ) {
      statusLabel = "Aktif";
    }

    if (
      divisiFilter !== "Semua" &&
      divisi.toLowerCase() !== divisiFilter.toLowerCase()
    ) {
      return false;
    }
    if (jabatanFilter !== "Semua" && jabatan !== jabatanFilter) return false;
    if (projectFilter !== "Semua" && projectNama !== projectFilter)
      return false;
    if (statusFilter !== "Semua" && statusLabel !== statusFilter) return false;

    return true;
  });

  filteredTeknisi.sort((a: any, b: any) => {
    let valA = "";
    let valB = "";

    if (sortBy === "nama") {
      valA = a.nama || "";
      valB = b.nama || "";
    } else if (sortBy === "divisi") {
      valA = a.divisi || "";
      valB = b.divisi || "";
    } else if (sortBy === "jabatan") {
      valA = a.jabatan || "";
      valB = b.jabatan || "";
    } else if (sortBy === "status") {
      valA = a.status || "";
      valB = b.status || "";
    }

    if (sortOrder === "asc") {
      return valA.localeCompare(valB);
    } else {
      return valB.localeCompare(valA);
    }
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12 font-sans text-gray-800 px-3 sm:px-6">
      {/* ================= BREADCRUMB & TOP BAR ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-gray-500 font-medium">
          <span className="hover:text-[#800020] cursor-pointer">
            Manajemen Teknisi
          </span>
          <span>/</span>
          <span className="text-gray-900 font-bold">Daftar Teknisi</span>
        </div>
      </div>

      {/* ================= BANNER UTAMA MODERN ================= */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-6 sm:p-8 text-white shadow-xl border border-rose-950/25 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="relative z-10 flex items-center gap-4 sm:gap-5">
          <div className="p-3 sm:p-3.5 rounded-2xl bg-white/10 border border-white/15 text-white backdrop-blur-md shadow-2xs shrink-0">
            <Users className="h-6 w-6 sm:h-7 sm:w-7 text-white" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Daftar Teknisi
            </h1>
            <p className="text-rose-100/80 text-xs sm:text-sm font-medium leading-relaxed">
              Kelola data teknisi yang bertugas di setiap project.
            </p>
          </div>
        </div>

        <Link
          href="/admin/teknisi/tambah"
          className="relative z-10 inline-flex items-center justify-center gap-2 bg-white hover:bg-rose-50 text-[#800020] text-xs font-bold px-5 sm:px-6 py-3.5 rounded-2xl transition-all shadow-lg hover:scale-105 active:scale-95 shrink-0"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" /> Tambah Teknisi
        </Link>
        <div className="absolute -right-12 -bottom-12 h-48 w-48 rounded-full bg-rose-500/10 blur-3xl pointer-events-none"></div>
      </div>

      {/* ================= STATS CARDS ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-200/80 shadow-xs flex items-center gap-3 sm:gap-4">
          <div className="p-2.5 sm:p-3 rounded-xl bg-rose-50 text-[#800020] border border-rose-100 shrink-0">
            <Users className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] text-gray-400 font-semibold uppercase tracking-wider truncate">
              Total Teknisi
            </p>
            <h3 className="text-base sm:text-lg font-black text-gray-900 truncate">
              {totalTeknisi}{" "}
              <span className="text-[10px] sm:text-xs font-medium text-gray-400 hidden sm:inline">
                Semua
              </span>
            </h3>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-200/80 shadow-xs flex items-center gap-3 sm:gap-4">
          <div className="p-2.5 sm:p-3 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 shrink-0">
            <FolderKanban className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] text-gray-400 font-semibold uppercase tracking-wider truncate">
              Project Aktif
            </p>
            <h3 className="text-base sm:text-lg font-black text-gray-900 truncate">
              {totalProjectAktif}{" "}
              <span className="text-[10px] sm:text-xs font-medium text-gray-400 hidden sm:inline">
                Bertugas
              </span>
            </h3>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-200/80 shadow-xs flex items-center gap-3 sm:gap-4">
          <div className="p-2.5 sm:p-3 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 shrink-0">
            <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] text-gray-400 font-semibold uppercase tracking-wider truncate">
              Standby
            </p>
            <h3 className="text-base sm:text-lg font-black text-gray-900 truncate">
              {totalStandby}{" "}
              <span className="text-[10px] sm:text-xs font-medium text-gray-400 hidden sm:inline">
                Siap
              </span>
            </h3>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-200/80 shadow-xs flex items-center gap-3 sm:gap-4">
          <div className="p-2.5 sm:p-3 rounded-xl bg-gray-100 text-gray-500 border border-gray-200 shrink-0">
            <Ban className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] text-gray-400 font-semibold uppercase tracking-wider truncate">
              Tidak Aktif
            </p>
            <h3 className="text-base sm:text-lg font-black text-gray-900 truncate">
              {totalTidakAktif}{" "}
              <span className="text-[10px] sm:text-xs font-medium text-gray-400 hidden sm:inline">
                Cuti
              </span>
            </h3>
          </div>
        </div>
      </div>

      {/* ================= FILTER SECTION ================= */}
      <form
        method="GET"
        className="bg-white rounded-2xl border border-gray-200/80 shadow-xs p-4 md:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center"
      >
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-gray-500 flex items-center gap-1.5">
            <Filter className="h-3 w-3 text-[#800020]" /> Divisi
          </label>
          <select
            name="divisi"
            defaultValue={divisiFilter}
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#800020]/20"
          >
            <option value="Semua">Semua Divisi</option>
            <option value="ventilasi">Ventilasi</option>
            <option value="cages">Cages</option>
            <option value="electrical">Electrical</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-gray-500 flex items-center gap-1.5">
            <Briefcase className="h-3 w-3 text-[#800020]" /> Jabatan
          </label>
          <select
            name="jabatan"
            defaultValue={jabatanFilter}
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#800020]/20"
          >
            <option value="Semua">Semua Jabatan</option>
            <option value="Teknisi Masa Percobaan">
              Teknisi Masa Percobaan
            </option>
            <option value="Teknisi">Teknisi</option>
            <option value="Teknisi Muda">Teknisi Muda</option>
            <option value="Teknisi Senior">Teknisi Senior</option>
            <option value="Supervisor">Supervisor</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-gray-500 flex items-center gap-1.5">
            <FolderKanban className="h-3 w-3 text-[#800020]" /> Project Aktif
          </label>
          <select
            name="project"
            defaultValue={projectFilter}
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#800020]/20"
          >
            <option value="Semua">Semua Project Aktif</option>
            {listProjectDb.map((p) => (
              <option key={p.id} value={p.nama}>
                {p.nama}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-gray-500 flex items-center gap-1.5">
            <Users className="h-3 w-3 text-[#800020]" /> Status
          </label>
          <select
            name="status"
            defaultValue={statusFilter}
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#800020]/20"
          >
            <option value="Semua">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Standby">Standby</option>
            <option value="Tidak Aktif">Tidak Aktif</option>
          </select>
        </div>

        <div className="flex items-end gap-2 pt-2 lg:pt-5">
          <button
            type="submit"
            className="flex-1 flex items-center justify-center gap-2 bg-[#800020] hover:bg-[#600018] text-white text-xs font-bold py-2.5 px-3 rounded-xl transition-all shadow-sm"
          >
            Filter
          </button>
          <Link
            href="/admin/teknisi"
            className="flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold py-2.5 px-3 rounded-xl transition-all"
            title="Reset Filter"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Link>
        </div>
      </form>

      {/* ================= CONTAINER KONTEN (TABEL & MOBILE CARD VIEW) ================= */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-xs p-4 sm:p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
          <form
            method="GET"
            className="flex flex-wrap items-center gap-2 text-xs font-medium text-gray-500 w-full sm:w-auto"
          >
            <input type="hidden" name="divisi" value={divisiFilter} />
            <input type="hidden" name="jabatan" value={jabatanFilter} />
            <input type="hidden" name="project" value={projectFilter} />
            <input type="hidden" name="status" value={statusFilter} />

            <span className="flex items-center gap-1 font-bold text-gray-700 w-full sm:w-auto mb-1 sm:mb-0">
              <ArrowUpDown className="h-3.5 w-3.5 text-[#800020]" /> Urutkan:
            </span>
            <select
              name="sortBy"
              defaultValue={sortBy}
              className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 flex-1 sm:flex-none"
            >
              <option value="nama">Nama Teknisi</option>
              <option value="divisi">Divisi</option>
              <option value="jabatan">Jabatan</option>
              <option value="status">Status</option>
            </select>

            <select
              name="sortOrder"
              defaultValue={sortOrder}
              className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#800020]/20"
            >
              <option value="asc">A - Z</option>
              <option value="desc">Z - A</option>
            </select>

            <button
              type="submit"
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl text-xs font-bold transition-all shadow-2xs"
            >
              Urutkan
            </button>
          </form>

          <button className="inline-flex items-center justify-center gap-2 border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-2xs">
            <Download className="h-3.5 w-3.5 text-gray-500" /> Export
          </button>
        </div>

        {/* --- DESKTOP TABLE VIEW (Hidden on Mobile/Tablet) --- */}
        <div className="hidden lg:block overflow-x-auto rounded-2xl border border-gray-100">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-100 text-gray-400 uppercase tracking-wider font-bold text-[11px]">
                <th className="py-4 px-4 w-12 text-center">No</th>
                <th className="py-4 px-4">Nama Teknisi</th>
                <th className="py-4 px-4">Username</th>
                <th className="py-4 px-4">Divisi</th>
                <th className="py-4 px-4">Jabatan</th>
                <th className="py-4 px-4">Project Aktif</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-4 text-center w-28">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredTeknisi.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="text-center py-12 text-gray-400 italic font-medium bg-gray-50/30"
                  >
                    Tidak ada data teknisi yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredTeknisi.map((t: any, index: number) => {
                  const activeAssignment =
                    t.projectAssignments?.find(
                      (pa: any) => pa?.project?.status === "Aktif",
                    ) || t.projectAssignments?.[0];

                  const project = activeAssignment?.project;
                  const projectNama = project?.nama || "Belum ada project";
                  const projectLokasi = project?.lokasi || "-";
                  const divisi = t.divisi || activeAssignment?.divisi || "Umum";
                  const jabatan = t.jabatan || "Teknisi";
                  const username = t.username || t.email?.split("@")[0] || "-";

                  let statusLabel = "Standby";
                  let statusBadgeStyle =
                    "bg-amber-50 text-amber-700 border-amber-200/80";
                  let dotColor = "bg-amber-500";

                  if (t.status === "TIDAK_AKTIF" || t.isAktif === false) {
                    statusLabel = "Tidak Aktif";
                    statusBadgeStyle =
                      "bg-gray-100 text-gray-600 border-gray-200";
                    dotColor = "bg-gray-400";
                  } else if (activeAssignment && project?.status === "Aktif") {
                    statusLabel = "Aktif";
                    statusBadgeStyle =
                      "bg-emerald-50 text-emerald-700 border-emerald-200/80";
                    dotColor = "bg-emerald-500";
                  }

                  return (
                    <tr
                      key={t.id}
                      className="hover:bg-gray-50/80 transition-all duration-200 group"
                    >
                      <td className="py-4 px-4 text-center font-bold text-gray-400">
                        {index + 1}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3.5">
                          <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-rose-50 to-rose-100/50 flex items-center justify-center font-black text-[#800020] overflow-hidden shrink-0 border border-rose-100 shadow-2xs">
                            {t.foto ? (
                              <img
                                src={t.foto}
                                alt={t.nama || "Teknisi"}
                                className="h-full w-full object-cover"
                              />
                            ) : t.nama ? (
                              t.nama.charAt(0).toUpperCase()
                            ) : (
                              "T"
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-gray-900 group-hover:text-[#800020] transition-colors">
                              {t.nama || "Tanpa Nama"}
                            </p>
                            <p className="text-[11px] text-gray-400 font-medium mt-0.5">
                              {t.noHp || "Tanpa Nomor HP"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-gray-600 font-medium">
                        {username}
                      </td>
                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-gray-100/80 text-gray-700 border border-gray-200/60">
                          <Layers className="h-3 w-3 text-[#800020]" /> {divisi}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-rose-50/60 text-[#800020] border border-rose-100/80">
                          <Briefcase className="h-3 w-3 opacity-70" /> {jabatan}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div>
                          {activeAssignment ? (
                            <div className="space-y-0.5">
                              <p className="font-bold text-gray-800 text-[11px]">
                                {projectNama}
                              </p>
                              <span className="text-[10px] text-gray-400 flex items-center gap-1">
                                <MapPin className="h-2.5 w-2.5" />{" "}
                                {projectLokasi}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic text-[11px]">
                              Belum ada project
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${statusBadgeStyle}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${dotColor}`}
                          ></span>
                          {statusLabel}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <Link
                            href={`/admin/teknisi/edit/${t.id}`}
                            className="p-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 transition-all shadow-2xs"
                            title="Edit"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            className="p-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 transition-all shadow-2xs"
                            title="Menu Lainnya"
                          >
                            <MoreHorizontal className="h-3.5 w-3.5" />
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

        {/* --- MOBILE CARD VIEW (Shown on Mobile & Tablet, Hidden on LG+) --- */}
        <div className="block lg:hidden space-y-4">
          {filteredTeknisi.length === 0 ? (
            <div className="text-center py-12 text-gray-400 italic font-medium bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
              Tidak ada data teknisi yang sesuai dengan filter.
            </div>
          ) : (
            filteredTeknisi.map((t: any, index: number) => {
              const activeAssignment =
                t.projectAssignments?.find(
                  (pa: any) => pa?.project?.status === "Aktif",
                ) || t.projectAssignments?.[0];

              const project = activeAssignment?.project;
              const projectNama = project?.nama || "Belum ada project";
              const projectLokasi = project?.lokasi || "-";
              const divisi = t.divisi || activeAssignment?.divisi || "Umum";
              const jabatan = t.jabatan || "Teknisi";
              const username = t.username || t.email?.split("@")[0] || "-";

              let statusLabel = "Standby";
              let statusBadgeStyle =
                "bg-amber-50 text-amber-700 border-amber-200/80";
              let dotColor = "bg-amber-500";

              if (t.status === "TIDAK_AKTIF" || t.isAktif === false) {
                statusLabel = "Tidak Aktif";
                statusBadgeStyle = "bg-gray-100 text-gray-600 border-gray-200";
                dotColor = "bg-gray-400";
              } else if (activeAssignment && project?.status === "Aktif") {
                statusLabel = "Aktif";
                statusBadgeStyle =
                  "bg-emerald-50 text-emerald-700 border-emerald-200/80";
                dotColor = "bg-emerald-500";
              }

              return (
                <div
                  key={t.id}
                  className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-xs space-y-3.5 hover:border-rose-200 transition-all"
                >
                  {/* Card Header: Avatar, Nama, Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-rose-50 to-rose-100/50 flex items-center justify-center font-black text-[#800020] overflow-hidden shrink-0 border border-rose-100 shadow-2xs text-sm">
                        {t.foto ? (
                          <img
                            src={t.foto}
                            alt={t.nama || "Teknisi"}
                            className="h-full w-full object-cover"
                          />
                        ) : t.nama ? (
                          t.nama.charAt(0).toUpperCase()
                        ) : (
                          "T"
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-gray-400">
                            #{index + 1}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeStyle}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${dotColor}`}
                            ></span>
                            {statusLabel}
                          </span>
                        </div>
                        <h4 className="font-bold text-gray-900 text-sm truncate mt-0.5">
                          {t.nama || "Tanpa Nama"}
                        </h4>
                        <p className="text-[11px] text-gray-400 font-medium truncate">
                          @{username} &bull; {t.noHp || "No HP tidak ada"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Link
                        href={`/admin/teknisi/edit/${t.id}`}
                        className="p-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 transition-all shadow-2xs"
                        title="Edit"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Card Body: Divisi, Jabatan, Project Aktif */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100 text-xs">
                    <div className="space-y-1">
                      <span className="text-[10px] text-gray-400 uppercase tracking-wider font-bold block">
                        Divisi & Jabatan
                      </span>
                      <div className="flex flex-wrap gap-1">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-gray-100 text-gray-700">
                          <Layers className="h-2.5 w-2.5 text-[#800020]" />{" "}
                          {divisi}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-rose-50 text-[#800020]">
                          <Briefcase className="h-2.5 w-2.5" /> {jabatan}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] text-gray-400 uppercase tracking-wider font-bold block">
                        Project Aktif
                      </span>
                      {activeAssignment ? (
                        <div className="bg-gray-50 p-2 rounded-xl border border-gray-100">
                          <p className="font-bold text-gray-800 text-[11px] truncate">
                            {projectNama}
                          </p>
                          <span className="text-[10px] text-gray-500 flex items-center gap-1 truncate mt-0.5">
                            <MapPin className="h-2.5 w-2.5 text-rose-600 shrink-0" />{" "}
                            {projectLokasi}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic text-[11px] block pt-1">
                          Belum ada project
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* FOOTER PAGINATION */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-gray-100 text-xs text-gray-500 font-medium">
          <p className="text-center sm:text-left">
            Menampilkan{" "}
            <span className="font-bold text-gray-700">
              1 - {filteredTeknisi.length}
            </span>{" "}
            dari{" "}
            <span className="font-bold text-gray-700">
              {filteredTeknisi.length}
            </span>{" "}
            data teknisi
          </p>
          <div className="flex items-center gap-1.5">
            <button
              className="p-2.5 px-3.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all text-gray-400 shadow-2xs"
              disabled
            >
              &lt;
            </button>
            <span className="px-4 py-2.5 bg-gradient-to-r from-[#800020] to-[#500010] text-white font-bold rounded-xl shadow-md shadow-rose-950/20">
              1
            </span>
            <button
              className="p-2.5 px-3.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-30 transition-all text-gray-400 shadow-2xs"
              disabled
            >
              &gt;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
