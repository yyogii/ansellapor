import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  CheckSquare,
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  Save,
  Cpu,
  Layers,
  Wind,
  Sliders,
  Shield,
  Flame,
  ChevronDown,
  Wrench,
  FolderPlus,
} from "lucide-react";

export const dynamic = "force-dynamic";

// Server Actions untuk CRUD Master Pekerjaan Global
async function handleCreateOrUpdate(formData: FormData) {
  "use server";
  const id = String(formData.get("id") || "").trim();
  const kategoriSelect = String(formData.get("kategoriSelect") || "").trim();
  const kategoriBaru = String(formData.get("kategoriBaru") || "").trim();
  const subKategori = String(formData.get("subKategori") || "").trim();
  const namaTugas = String(formData.get("namaTugas") || "").trim();

  const rawKategori =
    kategoriSelect === "__NEW__" ? kategoriBaru : kategoriSelect;
  const kategori = rawKategori.toUpperCase();

  if (!kategori || !namaTugas) return;

  const payload = {
    kategori: kategori as any,
    subKategori: subKategori ? subKategori.toUpperCase() : null,
    namaTugas,
  };

  if (id) {
    await db.masterPekerjaanGlobal.update({
      where: { id },
      data: payload,
    });
  } else {
    await db.masterPekerjaanGlobal.create({
      data: payload,
    });
  }

  revalidatePath("/admin/master-pekerjaan");
  redirect("/admin/master-pekerjaan");
}

async function handleDelete(formData: FormData) {
  "use server";
  const id = String(formData.get("id") || "").trim();
  if (!id) return;

  await db.masterPekerjaanGlobal.delete({
    where: { id },
  });

  revalidatePath("/admin/master-pekerjaan");
}

function getCategoryIcon(kategori: string) {
  switch (kategori.toUpperCase()) {
    case "ELECTRICAL":
      return <Cpu className="h-5 w-5" />;
    case "CAGES":
      return <Layers className="h-5 w-5" />;
    case "VENTILASI":
      return <Wind className="h-5 w-5" />;
    case "SERVICE":
      return <Wrench className="h-5 w-5" />;
    default:
      return <FolderPlus className="h-5 w-5" />;
  }
}

export default async function MasterPekerjaanPage({
  searchParams,
}: {
  searchParams: Promise<{
    editId?: string;
    search?: string;
    modal?: string;
    kat?: string;
    sub?: string;
    newKat?: string;
  }>;
}) {
  const resolvedSearchParams = await searchParams;
  const editId = resolvedSearchParams?.editId;
  const search = resolvedSearchParams?.search || "";

  const modalKat = (resolvedSearchParams?.kat || "").toUpperCase();
  const modalSub = (resolvedSearchParams?.sub || "").toUpperCase();
  const isNewCategoryMode = resolvedSearchParams?.newKat === "1";
  const isModalOpen =
    resolvedSearchParams?.modal === "open" || !!editId || isNewCategoryMode;

  const pekerjaanList = await db.masterPekerjaanGlobal.findMany({
    where: search
      ? {
          OR: [
            { namaTugas: { contains: search, mode: "insensitive" } },
            { subKategori: { contains: search, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "asc" },
  });

  const editingItem = editId
    ? await db.masterPekerjaanGlobal.findUnique({ where: { id: editId } })
    : null;

  // Daftar kategori (standar + kategori dinamis dari DB, misal SERVICE)
  const knownCategories = Array.from(
    new Set([
      "ELECTRICAL",
      "CAGES",
      "VENTILASI",
      "SERVICE",
      ...pekerjaanList.map((item) => String(item.kategori || "").toUpperCase()),
    ]),
  ).filter(Boolean);

  const electricalTasks = pekerjaanList.filter(
    (item) => String(item.kategori).toUpperCase() === "ELECTRICAL",
  );
  const cagesTasks = pekerjaanList.filter(
    (item) => String(item.kategori).toUpperCase() === "CAGES",
  );
  const ventilasiTasks = pekerjaanList.filter(
    (item) => String(item.kategori).toUpperCase() === "VENTILASI",
  );

  // Kategori tambahan di luar ELECTRICAL, CAGES, VENTILASI (termasuk SERVICE)
  const standardSet = new Set(["ELECTRICAL", "CAGES", "VENTILASI"]);
  const customCategories = knownCategories.filter(
    (kat) => !standardSet.has(kat),
  );

  const ventilasiSubGroups: Record<string, typeof pekerjaanList> = {
    COOLINGPAD: [],
    KIPAS: [],
    CURTAIN: [],
    DEFLECTOR: [],
  };

  ventilasiTasks.forEach((task) => {
    const sub = task.subKategori ? task.subKategori.toUpperCase() : "LAINNYA";
    if (!ventilasiSubGroups[sub]) {
      ventilasiSubGroups[sub] = [];
    }
    ventilasiSubGroups[sub].push(task);
  });

  const defaultKategori = editingItem
    ? String(editingItem.kategori).toUpperCase()
    : isNewCategoryMode
      ? "__NEW__"
      : modalKat || "ELECTRICAL";
  const defaultSubKategori = editingItem
    ? editingItem.subKategori || ""
    : modalSub || "";

  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 pb-12 text-gray-900 px-3 sm:px-6 font-sans">
      {/* HEADER BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-6 sm:p-8 text-white shadow-xl border border-rose-950/20">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="p-3 sm:p-3.5 rounded-2xl bg-white/10 border border-white/10 text-rose-300 backdrop-blur-md shadow-inner shrink-0">
              <CheckSquare className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-0.5 sm:px-3.5 sm:py-1 text-[11px] sm:text-xs font-semibold text-rose-200 backdrop-blur-md border border-white/10">
                Pengaturan Sistem
              </span>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                Master Pekerjaan Global
              </h1>
              <p className="text-xs sm:text-sm text-rose-100/80 max-w-xl font-medium leading-relaxed">
                Kelola daftar standar pekerjaan, kategori baru (seperti
                Service), dan sub-kategori untuk semua project teknisi.
              </p>
            </div>
          </div>

          {/* Tombol Buat Master Kategori Baru di area kanan banner */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/admin/master-pekerjaan?modal=open&newKat=1&kat=SERVICE"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white text-[#800020] hover:bg-rose-50 font-extrabold text-xs shadow-md transition-all active:scale-95"
            >
              <FolderPlus className="h-4 w-4" />
              <span>Buat Master Baru</span>
            </Link>
          </div>
        </div>
        <div className="absolute -right-12 -bottom-12 h-48 w-48 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />
      </div>

      {/* SEARCH BAR */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-200/80 shadow-xs flex items-center justify-between gap-4">
        <form method="GET" className="relative w-full flex items-center gap-2">
          <div className="relative w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Cari tugas atau sub-kategori..."
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50/50 hover:bg-white border border-gray-200 rounded-xl text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#800020] transition-all font-medium"
            />
          </div>
          <button
            type="submit"
            className="px-4 sm:px-5 py-2.5 bg-[#800020] hover:bg-[#600018] text-white rounded-xl font-bold text-xs shadow-sm transition-all shrink-0 cursor-pointer"
          >
            Cari
          </button>
        </form>
      </div>

      {/* KATEGORI 1: ELECTRICAL */}
      <details
        open
        className="group bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden"
      >
        <summary className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 bg-gradient-to-r from-gray-50 to-white border-b border-gray-100 cursor-pointer select-none list-none">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 bg-rose-50 text-[#800020] rounded-xl border border-rose-100 shrink-0">
              <Cpu className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-extrabold text-gray-900 uppercase tracking-wider flex items-center gap-2 truncate">
                Pekerjaan Electrical
                <span className="text-[10px] bg-rose-50 text-[#800020] px-2 py-0.5 rounded-full border border-rose-100 shrink-0">
                  {electricalTasks.length} Tugas
                </span>
              </h2>
              <p className="text-[11px] text-gray-500 font-medium truncate">
                Daftar pekerjaan kategori Electrical.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/admin/master-pekerjaan?modal=open&kat=ELECTRICAL"
              className="flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-[#800020] hover:bg-[#600018] text-white font-bold text-[11px] shadow-xs transition-all"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Tambah Pekerjaan</span>
              <span className="inline sm:hidden">Tambah</span>
            </Link>
            <ChevronDown className="h-5 w-5 text-gray-400 transition-transform duration-200 group-open:rotate-180" />
          </div>
        </summary>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                <th className="py-3.5 px-6 w-16">No</th>
                <th className="py-3.5 px-6">Nama Pekerjaan</th>
                <th className="py-3.5 px-6">Kategori</th>
                <th className="py-3.5 px-6 text-center w-28">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs font-medium">
              {electricalTasks.length > 0 ? (
                electricalTasks.map((item, idx) => (
                  <tr
                    key={item.id}
                    className="hover:bg-gray-50/60 transition-colors"
                  >
                    <td className="py-4 px-6 text-gray-500 font-bold">
                      {idx + 1}
                    </td>
                    <td className="py-4 px-6 font-bold text-gray-900">
                      {item.namaTugas}
                    </td>
                    <td className="py-4 px-6">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-[#800020] border border-rose-100/60 text-[11px] font-bold">
                        <Cpu className="h-3 w-3" /> Electrical
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Link
                          href={`/admin/master-pekerjaan?editId=${item.id}`}
                          className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-900 transition-all border border-gray-200"
                          title="Edit"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Link>
                        <form action={handleDelete}>
                          <input type="hidden" name="id" value={item.id} />
                          <button
                            type="submit"
                            className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-all border border-rose-200/60 cursor-pointer"
                            title="Hapus"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={4}
                    className="text-center py-8 text-gray-400 text-xs font-medium"
                  >
                    Belum ada data pekerjaan electrical.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </details>

      {/* KATEGORI 2: CAGES */}
      <details
        open
        className="group bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden"
      >
        <summary className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 bg-gradient-to-r from-gray-50 to-white border-b border-gray-100 cursor-pointer select-none list-none">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 bg-rose-50 text-[#800020] rounded-xl border border-rose-100 shrink-0">
              <Layers className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-extrabold text-gray-900 uppercase tracking-wider flex items-center gap-2 truncate">
                Pekerjaan Cages
                <span className="text-[10px] bg-rose-50 text-[#800020] px-2 py-0.5 rounded-full border border-rose-100 shrink-0">
                  {cagesTasks.length} Tugas
                </span>
              </h2>
              <p className="text-[11px] text-gray-500 font-medium truncate">
                Daftar pekerjaan kategori Cages.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/admin/master-pekerjaan?modal=open&kat=CAGES"
              className="flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-[#800020] hover:bg-[#600018] text-white font-bold text-[11px] shadow-xs transition-all"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Tambah Pekerjaan</span>
              <span className="inline sm:hidden">Tambah</span>
            </Link>
            <ChevronDown className="h-5 w-5 text-gray-400 transition-transform duration-200 group-open:rotate-180" />
          </div>
        </summary>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                <th className="py-3.5 px-6 w-16">No</th>
                <th className="py-3.5 px-6">Nama Pekerjaan</th>
                <th className="py-3.5 px-6">Kategori</th>
                <th className="py-3.5 px-6 text-center w-28">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs font-medium">
              {cagesTasks.length > 0 ? (
                cagesTasks.map((item, idx) => (
                  <tr
                    key={item.id}
                    className="hover:bg-gray-50/60 transition-colors"
                  >
                    <td className="py-4 px-6 text-gray-500 font-bold">
                      {idx + 1}
                    </td>
                    <td className="py-4 px-6 font-bold text-gray-900">
                      {item.namaTugas}
                    </td>
                    <td className="py-4 px-6">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-[#800020] border border-rose-100/60 text-[11px] font-bold">
                        <Layers className="h-3 w-3" /> Cages
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Link
                          href={`/admin/master-pekerjaan?editId=${item.id}`}
                          className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-900 transition-all border border-gray-200"
                          title="Edit"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Link>
                        <form action={handleDelete}>
                          <input type="hidden" name="id" value={item.id} />
                          <button
                            type="submit"
                            className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-all border border-rose-200/60 cursor-pointer"
                            title="Hapus"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={4}
                    className="text-center py-8 text-gray-400 text-xs font-medium"
                  >
                    Belum ada data pekerjaan cages.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </details>

      {/* KATEGORI 3: VENTILASI */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden">
        <div className="px-4 sm:px-6 py-4 sm:py-5 bg-gradient-to-r from-gray-50 to-white border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-50 text-[#800020] rounded-xl border border-rose-100 shrink-0">
              <Wind className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-extrabold text-gray-900 uppercase tracking-wider">
                Pekerjaan Ventilasi
              </h2>
              <p className="text-[11px] text-gray-500 font-medium">
                Daftar pekerjaan kategori Ventilasi berdasarkan sub-kategori.
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {Object.entries(ventilasiSubGroups).map(([subName, tasks]) => (
            <details
              key={subName}
              open
              className="group border border-gray-200/80 rounded-2xl overflow-hidden bg-white shadow-2xs"
            >
              <summary className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-100 cursor-pointer select-none list-none">
                <div className="flex items-center gap-2 text-[#800020] min-w-0">
                  {subName === "COOLINGPAD" ? (
                    <Sliders className="h-4 w-4 shrink-0" />
                  ) : subName === "KIPAS" ? (
                    <Wind className="h-4 w-4 shrink-0" />
                  ) : subName === "CURTAIN" ? (
                    <Shield className="h-4 w-4 shrink-0" />
                  ) : (
                    <Flame className="h-4 w-4 shrink-0" />
                  )}
                  <span className="text-xs font-extrabold uppercase tracking-wide text-gray-900 flex items-center gap-2 truncate">
                    <span className="truncate">{subName}</span>
                    <span className="text-[9px] bg-rose-50 text-[#800020] px-2 py-0.5 rounded-full border border-rose-100 shrink-0">
                      {tasks.length}
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/admin/master-pekerjaan?modal=open&kat=VENTILASI&sub=${subName}`}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#800020] hover:bg-[#600018] text-white font-bold text-[10px] shadow-xs transition-all"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Tambah</span>
                  </Link>
                  <ChevronDown className="h-4 w-4 text-gray-400 transition-transform duration-200 group-open:rotate-180" />
                </div>
              </summary>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50/30 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                      <th className="py-2.5 px-4 w-12">No</th>
                      <th className="py-2.5 px-4">Nama Pekerjaan</th>
                      <th className="py-2.5 px-4 text-center w-24">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs font-medium">
                    {tasks.length > 0 ? (
                      tasks.map((item, idx) => (
                        <tr
                          key={item.id}
                          className="hover:bg-gray-50/60 transition-colors"
                        >
                          <td className="py-3 px-4 text-gray-400 font-bold">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-4 font-bold text-gray-800">
                            {item.namaTugas}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <Link
                                href={`/admin/master-pekerjaan?editId=${item.id}`}
                                className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 transition-all border border-gray-200"
                                title="Edit"
                              >
                                <Edit3 className="h-3 w-3" />
                              </Link>
                              <form action={handleDelete}>
                                <input
                                  type="hidden"
                                  name="id"
                                  value={item.id}
                                />
                                <button
                                  type="submit"
                                  className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-all border border-rose-200/60 cursor-pointer"
                                  title="Hapus"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </form>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={3}
                          className="text-center py-6 text-gray-400 text-[11px] font-medium"
                        >
                          Belum ada data pekerjaan {subName.toLowerCase()}.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
        </div>
      </div>

      {/* KATEGORI CUSTOM / BARU (TERMASUK SERVICE) */}
      {customCategories.map((katName) => {
        const tasks = pekerjaanList.filter(
          (item) => String(item.kategori).toUpperCase() === katName,
        );

        return (
          <details
            key={katName}
            open
            className="group bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden"
          >
            <summary className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 bg-gradient-to-r from-gray-50 to-white border-b border-gray-100 cursor-pointer select-none list-none">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 bg-rose-50 text-[#800020] rounded-xl border border-rose-100 shrink-0">
                  {getCategoryIcon(katName)}
                </div>
                <div className="min-w-0">
                  <h2 className="text-xs sm:text-sm font-extrabold text-gray-900 uppercase tracking-wider flex items-center gap-2 truncate">
                    Pekerjaan {katName}
                    <span className="text-[10px] bg-rose-50 text-[#800020] px-2 py-0.5 rounded-full border border-rose-100 shrink-0">
                      {tasks.length} Tugas
                    </span>
                  </h2>
                  <p className="text-[11px] text-gray-500 font-medium truncate">
                    Daftar pekerjaan master kategori {katName}.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                <Link
                  href={`/admin/master-pekerjaan?modal=open&kat=${encodeURIComponent(katName)}`}
                  className="flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-[#800020] hover:bg-[#600018] text-white font-bold text-[11px] shadow-xs transition-all"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Tambah Pekerjaan</span>
                  <span className="inline sm:hidden">Tambah</span>
                </Link>
                <ChevronDown className="h-5 w-5 text-gray-400 transition-transform duration-200 group-open:rotate-180" />
              </div>
            </summary>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/50 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                    <th className="py-3.5 px-6 w-16">No</th>
                    <th className="py-3.5 px-6">Nama Pekerjaan</th>
                    <th className="py-3.5 px-6">Sub-Kategori</th>
                    <th className="py-3.5 px-6 text-center w-28">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs font-medium">
                  {tasks.length > 0 ? (
                    tasks.map((item, idx) => (
                      <tr
                        key={item.id}
                        className="hover:bg-gray-50/60 transition-colors"
                      >
                        <td className="py-4 px-6 text-gray-500 font-bold">
                          {idx + 1}
                        </td>
                        <td className="py-4 px-6 font-bold text-gray-900">
                          {item.namaTugas}
                        </td>
                        <td className="py-4 px-6">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-[#800020] border border-rose-100/60 text-[11px] font-bold">
                            {item.subKategori || katName}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <Link
                              href={`/admin/master-pekerjaan?editId=${item.id}`}
                              className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-900 transition-all border border-gray-200"
                              title="Edit"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Link>
                            <form action={handleDelete}>
                              <input type="hidden" name="id" value={item.id} />
                              <button
                                type="submit"
                                className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-all border border-rose-200/60 cursor-pointer"
                                title="Hapus"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="text-center py-8 text-gray-400 text-xs font-medium"
                      >
                        Belum ada data pekerjaan {katName.toLowerCase()}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </details>
        );
      })}

      {/* MODAL / POP-UP TAMBAH / EDIT MASTER PEKERJAAN */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-gray-200 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl my-auto">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
              <h3 className="font-extrabold text-gray-900 text-sm uppercase tracking-wider truncate pr-2">
                {editingItem
                  ? "Edit Master Pekerjaan"
                  : isNewCategoryMode
                    ? "Buat Master Kategori Baru"
                    : `Tambah Tugas (${defaultKategori}${defaultSubKategori ? ` - ${defaultSubKategori}` : ""})`}
              </h3>
              <Link
                href="/admin/master-pekerjaan"
                className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-900 transition-all shrink-0"
              >
                <X className="h-4 w-4" />
              </Link>
            </div>

            <form
              action={handleCreateOrUpdate}
              className="p-6 space-y-4 text-xs"
            >
              {editingItem && (
                <input type="hidden" name="id" value={editingItem.id} />
              )}

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  Kategori Master *
                </label>
                <select
                  name="kategoriSelect"
                  defaultValue={defaultKategori}
                  className="w-full px-4 py-3 bg-gray-50/50 hover:bg-white border border-gray-200 rounded-2xl text-gray-900 font-semibold focus:outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                >
                  {knownCategories.map((kat) => (
                    <option key={kat} value={kat}>
                      {kat}
                    </option>
                  ))}
                  <option value="__NEW__">
                    + Kategori Baru (Ketik Manual)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  Nama Kategori Baru (jika pilih + Kategori Baru)
                </label>
                <input
                  type="text"
                  name="kategoriBaru"
                  defaultValue={isNewCategoryMode ? modalKat || "SERVICE" : ""}
                  placeholder="Contoh: SERVICE, MAINTENANCE..."
                  className="w-full px-4 py-3 bg-gray-50/50 hover:bg-white border border-gray-200 rounded-2xl text-gray-900 font-medium placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#800020] transition-all uppercase"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  Sub-Kategori (Opsional)
                </label>
                <input
                  type="text"
                  name="subKategori"
                  defaultValue={defaultSubKategori}
                  placeholder="Contoh: COOLINGPAD, KIPAS, PREVENTIVE..."
                  className="w-full px-4 py-3 bg-gray-50/50 hover:bg-white border border-gray-200 rounded-2xl text-gray-900 font-medium placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#800020] transition-all uppercase"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  Nama Tugas / Pekerjaan *
                </label>
                <input
                  type="text"
                  name="namaTugas"
                  defaultValue={editingItem?.namaTugas || ""}
                  required
                  autoFocus
                  placeholder="Contoh: Service Blower / Pembersihan Panel..."
                  className="w-full px-4 py-3 bg-gray-50/50 hover:bg-white border border-gray-200 rounded-2xl text-gray-900 font-medium placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <Link
                  href="/admin/master-pekerjaan"
                  className="px-5 py-3 rounded-2xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold transition-all"
                >
                  Batal
                </Link>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#800020] hover:bg-[#600018] text-white font-extrabold shadow-md transition-all cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>Simpan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
