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

type KategoriPekerjaan = "ELECTRICAL" | "CAGES" | "VENTILASI";

export const dynamic = "force-dynamic";

const STANDARD_CATEGORIES: KategoriPekerjaan[] = [
  "ELECTRICAL",
  "CAGES",
  "VENTILASI",
];

const RESERVED_SUB_LABELS = new Set([
  "ELECTRICAL",
  "CAGES",
  "VENTILASI",
  "PEKERJAAN_ELECTRICAL",
  "PEKERJAAN_CAGES",
  "PEKERJAAN_VENTILASI",
  "COOLINGPAD",
  "KIPAS",
  "CURTAIN",
  "DEFLECTOR",
  "LAINNYA",
]);

function toBaseCategory(raw: string): KategoriPekerjaan {
  const upper = raw.trim().toUpperCase();
  if (upper === "ELECTRICAL" || upper === "CAGES" || upper === "VENTILASI") {
    return upper;
  }
  if (upper.includes("CAGE") || upper.includes("KANDANG")) return "CAGES";
  if (
    upper.includes("VENT") ||
    upper.includes("KIPAS") ||
    upper.includes("COOLING") ||
    upper.includes("CURTAIN") ||
    upper.includes("DEFLECTOR")
  ) {
    return "VENTILASI";
  }
  return "ELECTRICAL";
}

function normalizeLabel(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_")
    .replace(/[^A-Z0-9_:]/g, "");
}

function encodeCustomCategorySub(
  categoryName: string,
  subName?: string,
): string {
  const cat = normalizeLabel(categoryName).replace(/:/g, "");
  const sub = normalizeLabel(subName || "").replace(/:/g, "");
  if (!cat) return sub || "";
  return sub ? `CAT:${cat}:${sub}` : `CAT:${cat}`;
}

function decodeSubKategori(raw: string | null | undefined): {
  isCustomCategory: boolean;
  customCategory: string | null;
  subLabel: string | null;
} {
  const clean = normalizeLabel(raw || "");
  if (!clean) {
    return { isCustomCategory: false, customCategory: null, subLabel: null };
  }
  if (clean.startsWith("CAT:")) {
    const parts = clean.split(":").filter(Boolean);
    return {
      isCustomCategory: true,
      customCategory: parts[1] || null,
      subLabel: parts[2] || null,
    };
  }
  return { isCustomCategory: false, customCategory: null, subLabel: clean };
}

function isReservedSubLabel(sub: string, kategori?: string): boolean {
  if (!sub) return true;
  if (RESERVED_SUB_LABELS.has(sub)) return true;
  if (kategori && sub === normalizeLabel(kategori)) return true;
  if (sub === `PEKERJAAN_${normalizeLabel(kategori || "")}`) return true;
  return false;
}

async function handleCreateOrUpdate(formData: FormData) {
  "use server";
  const id = String(formData.get("id") || "").trim();
  const kategoriSelect = String(formData.get("kategoriSelect") || "").trim();
  const kategoriBaru = String(formData.get("kategoriBaru") || "").trim();
  const keterkaitanTim = String(formData.get("keterkaitanTim") || "").trim();
  const subKategoriInput = String(formData.get("subKategori") || "").trim();
  const namaTugas = String(formData.get("namaTugas") || "").trim();
  const hiddenKat = String(formData.get("hiddenKat") || "").trim();

  const isNewCat = kategoriSelect === "__NEW__";
  const kategoriBase = isNewCat
    ? toBaseCategory(keterkaitanTim || "ELECTRICAL")
    : toBaseCategory(kategoriSelect || "ELECTRICAL");

  const labelBaru = isNewCat
    ? normalizeLabel(kategoriBaru || "SERVICE").replace(/:/g, "")
    : "";
  const subClean = normalizeLabel(subKategoriInput).replace(/:/g, "");

  let subKategori: string | null = null;
  if (isNewCat && labelBaru) {
    subKategori = encodeCustomCategorySub(labelBaru, subClean || undefined);
  } else {
    const existingDecoded = decodeSubKategori(subKategoriInput);
    if (existingDecoded.isCustomCategory && existingDecoded.customCategory) {
      subKategori = encodeCustomCategorySub(
        existingDecoded.customCategory,
        existingDecoded.subLabel || undefined,
      );
    } else if (!isReservedSubLabel(subClean, kategoriBase)) {
      subKategori = subClean || null;
    }
  }

  if (!namaTugas) {
    redirect(
      `/admin/master-pekerjaan?modal=open&error=missing_fields${
        hiddenKat ? `&hiddenKat=${encodeURIComponent(hiddenKat)}` : ""
      }`,
    );
  }

  try {
    if (id) {
      await db.masterPekerjaanGlobal.update({
        where: { id },
        data: {
          kategori: kategoriBase,
          subKategori,
          namaTugas,
        },
      });
    } else {
      await db.masterPekerjaanGlobal.create({
        data: {
          kategori: kategoriBase,
          subKategori,
          namaTugas,
        },
      });
    }
  } catch (error) {
    console.error("Gagal menyimpan master pekerjaan:", error);
    redirect(
      `/admin/master-pekerjaan?modal=open&kat=${encodeURIComponent(kategoriBase)}&error=save_failed${
        hiddenKat ? `&hiddenKat=${encodeURIComponent(hiddenKat)}` : ""
      }`,
    );
  }

  const remainingHidden = hiddenKat
    .split(",")
    .map((s) => normalizeLabel(s))
    .filter((s) => s && s !== kategoriBase && s !== labelBaru);

  revalidatePath("/admin/master-pekerjaan");
  revalidatePath("/admin/project/tambah");
  redirect(
    remainingHidden.length > 0
      ? `/admin/master-pekerjaan?hiddenKat=${encodeURIComponent(remainingHidden.join(","))}`
      : "/admin/master-pekerjaan",
  );
}

async function handleDelete(formData: FormData) {
  "use server";
  const id = String(formData.get("id") || "").trim();
  const hiddenKat = String(formData.get("hiddenKat") || "").trim();
  if (!id) return;

  try {
    await db.masterPekerjaanGlobal.delete({ where: { id } });
  } catch (err) {
    console.error("Gagal menghapus master pekerjaan:", err);
  }

  revalidatePath("/admin/master-pekerjaan");
  revalidatePath("/admin/project/tambah");
  redirect(
    hiddenKat
      ? `/admin/master-pekerjaan?hiddenKat=${encodeURIComponent(hiddenKat)}`
      : "/admin/master-pekerjaan",
  );
}

async function handleDeleteCustomSection(formData: FormData) {
  "use server";
  const label = normalizeLabel(String(formData.get("label") || "")).replace(
    /:/g,
    "",
  );
  const currentHidden = String(formData.get("hiddenKat") || "");
  if (!label) return;

  try {
    await db.masterPekerjaanGlobal.deleteMany({
      where: {
        OR: [
          { subKategori: label },
          { subKategori: `CAT:${label}` },
          { subKategori: { startsWith: `CAT:${label}:` } },
        ],
      },
    });
  } catch (err) {
    console.error("Gagal menghapus bagian kategori:", err);
  }

  const hiddenSet = new Set(
    currentHidden
      .split(",")
      .map((s) => normalizeLabel(s))
      .filter(Boolean),
  );
  hiddenSet.add(label);

  revalidatePath("/admin/master-pekerjaan");
  revalidatePath("/admin/project/tambah");
  redirect(
    `/admin/master-pekerjaan?hiddenKat=${encodeURIComponent(Array.from(hiddenSet).join(","))}`,
  );
}

function getCategoryIcon(label: string) {
  switch (label.toUpperCase()) {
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
    tim?: string;
    sub?: string;
    newKat?: string;
    hiddenKat?: string;
    error?: string;
  }>;
}) {
  const resolvedSearchParams = await searchParams;
  const editId = resolvedSearchParams?.editId || "";
  const search = (resolvedSearchParams?.search || "").trim();
  const hiddenKatParam = resolvedSearchParams?.hiddenKat || "";
  const errorCode = resolvedSearchParams?.error || "";

  const modalKat = normalizeLabel(resolvedSearchParams?.kat || "");
  const modalTim = toBaseCategory(resolvedSearchParams?.tim || "ELECTRICAL");
  const modalSub = normalizeLabel(resolvedSearchParams?.sub || "");
  const isNewCategoryMode = resolvedSearchParams?.newKat === "1";
  const isModalOpen =
    resolvedSearchParams?.modal === "open" || !!editId || isNewCategoryMode;

  let pekerjaanList: any[] = [];
  let editingItem: any = null;

  try {
    pekerjaanList = await db.masterPekerjaanGlobal.findMany({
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

    if (editId) {
      editingItem = await db.masterPekerjaanGlobal.findUnique({
        where: { id: editId },
      });
    }
  } catch (err) {
    console.error("Gagal memuat master pekerjaan global:", err);
  }

  const hiddenKatSet = new Set(
    hiddenKatParam
      .split(",")
      .map((s) => normalizeLabel(s))
      .filter(Boolean),
  );

  const isCustomRow = (item: any) =>
    decodeSubKategori(item.subKategori).isCustomCategory;

  const electricalTasks = pekerjaanList.filter(
    (item) => item.kategori === "ELECTRICAL" && !isCustomRow(item),
  );
  const cagesTasks = pekerjaanList.filter(
    (item) => item.kategori === "CAGES" && !isCustomRow(item),
  );
  const ventilasiTasks = pekerjaanList.filter(
    (item) => item.kategori === "VENTILASI" && !isCustomRow(item),
  );

  const ventilasiSubGroups: Record<string, typeof pekerjaanList> = {
    COOLINGPAD: [],
    KIPAS: [],
    CURTAIN: [],
    DEFLECTOR: [],
  };

  ventilasiTasks.forEach((task) => {
    const decoded = decodeSubKategori(task.subKategori);
    if (decoded.isCustomCategory) return;
    const sub = decoded.subLabel || "LAINNYA";
    if (!ventilasiSubGroups[sub]) {
      ventilasiSubGroups[sub] = [];
    }
    ventilasiSubGroups[sub].push(task);
  });

  const customSubSections = Array.from(
    new Set(
      pekerjaanList
        .map((item) => {
          const decoded = decodeSubKategori(item.subKategori);
          if (decoded.isCustomCategory && decoded.customCategory) {
            return hiddenKatSet.has(decoded.customCategory)
              ? ""
              : decoded.customCategory;
          }
          const sub = decoded.subLabel || "";
          if (isReservedSubLabel(sub, String(item.kategori || ""))) return "";
          if (hiddenKatSet.has(sub)) return "";
          return sub;
        })
        .filter(Boolean),
    ),
  );

  const editingDecoded = editingItem
    ? decodeSubKategori(editingItem.subKategori)
    : null;

  const defaultKategori: string = editingItem
    ? editingDecoded?.isCustomCategory
      ? "__NEW__"
      : String(editingItem.kategori)
    : isNewCategoryMode
      ? "__NEW__"
      : toBaseCategory(modalKat || "ELECTRICAL");

  const defaultKategoriBaru = editingDecoded?.isCustomCategory
    ? editingDecoded.customCategory || ""
    : isNewCategoryMode
      ? modalKat || "SERVICE"
      : "";

  const defaultKeterkaitanTim: KategoriPekerjaan = editingItem
    ? toBaseCategory(String(editingItem.kategori || "ELECTRICAL"))
    : modalTim;

  const defaultSubKategori = editingItem
    ? editingDecoded?.isCustomCategory
      ? editingDecoded.subLabel || ""
      : editingItem.subKategori || ""
    : modalSub || "";

  const hiddenQuerySuffix = hiddenKatParam
    ? `&hiddenKat=${encodeURIComponent(hiddenKatParam)}`
    : "";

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
                Kelola daftar standar pekerjaan dan kategori tambahan (seperti
                Service atau Pendampingan) dengan akses tim teknisi yang sesuai.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href={`/admin/master-pekerjaan?modal=open&newKat=1&kat=SERVICE&tim=ELECTRICAL${hiddenQuerySuffix}`}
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
          {hiddenKatParam && (
            <input type="hidden" name="hiddenKat" value={hiddenKatParam} />
          )}
          <div className="relative w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Cari tugas atau bagian..."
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
              href={`/admin/master-pekerjaan?modal=open&kat=ELECTRICAL${hiddenQuerySuffix}`}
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
                <th className="py-3.5 px-6">Bagian</th>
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
                        <Cpu className="h-3 w-3" />{" "}
                        {item.subKategori || "ELECTRICAL"}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Link
                          href={`/admin/master-pekerjaan?editId=${item.id}${hiddenQuerySuffix}`}
                          className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-900 transition-all border border-gray-200"
                          title="Edit"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Link>
                        <form action={handleDelete}>
                          <input type="hidden" name="id" value={item.id} />
                          <input
                            type="hidden"
                            name="hiddenKat"
                            value={hiddenKatParam}
                          />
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
              href={`/admin/master-pekerjaan?modal=open&kat=CAGES${hiddenQuerySuffix}`}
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
                <th className="py-3.5 px-6">Bagian</th>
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
                        <Layers className="h-3 w-3" />{" "}
                        {item.subKategori || "CAGES"}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Link
                          href={`/admin/master-pekerjaan?editId=${item.id}${hiddenQuerySuffix}`}
                          className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-900 transition-all border border-gray-200"
                          title="Edit"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Link>
                        <form action={handleDelete}>
                          <input type="hidden" name="id" value={item.id} />
                          <input
                            type="hidden"
                            name="hiddenKat"
                            value={hiddenKatParam}
                          />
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
                Daftar pekerjaan kategori Ventilasi berdasarkan bagian.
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
                    href={`/admin/master-pekerjaan?modal=open&kat=VENTILASI&sub=${subName}${hiddenQuerySuffix}`}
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
                                href={`/admin/master-pekerjaan?editId=${item.id}${hiddenQuerySuffix}`}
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
                                <input
                                  type="hidden"
                                  name="hiddenKat"
                                  value={hiddenKatParam}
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

      {/* BAGIAN TAMBAHAN (SERVICE, PENDAMPINGAN, LANSIR, DLL.) */}
      {customSubSections.map((label) => {
        const tasks = pekerjaanList.filter((item) => {
          const decoded = decodeSubKategori(item.subKategori);
          return decoded.isCustomCategory
            ? decoded.customCategory === label
            : decoded.subLabel === label;
        });

        const linkedTeam = tasks[0]?.kategori || "ELECTRICAL";

        return (
          <details
            key={label}
            open
            className="group bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden"
          >
            <summary className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 bg-gradient-to-r from-gray-50 to-white border-b border-gray-100 cursor-pointer select-none list-none">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 bg-rose-50 text-[#800020] rounded-xl border border-rose-100 shrink-0">
                  {getCategoryIcon(label)}
                </div>
                <div className="min-w-0">
                  <h2 className="text-xs sm:text-sm font-extrabold text-gray-900 uppercase tracking-wider flex items-center gap-2 truncate">
                    Pekerjaan {label}
                    <span className="text-[10px] bg-rose-50 text-[#800020] px-2 py-0.5 rounded-full border border-rose-100 shrink-0">
                      {tasks.length} Tugas
                    </span>
                  </h2>
                  <p className="text-[11px] text-gray-500 font-medium truncate">
                    Bagian {label} • Tim teknisi: {linkedTeam}.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                <Link
                  href={`/admin/master-pekerjaan?modal=open&newKat=1&kat=${encodeURIComponent(label)}&tim=${encodeURIComponent(linkedTeam)}${hiddenQuerySuffix}`}
                  className="flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-[#800020] hover:bg-[#600018] text-white font-bold text-[11px] shadow-xs transition-all"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Tambah Pekerjaan</span>
                  <span className="inline sm:hidden">Tambah</span>
                </Link>

                <form action={handleDeleteCustomSection}>
                  <input type="hidden" name="label" value={label} />
                  <input
                    type="hidden"
                    name="hiddenKat"
                    value={hiddenKatParam}
                  />
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 font-bold text-[11px] shadow-xs transition-all cursor-pointer"
                    title={`Hapus bagian ${label}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Hapus</span>
                  </button>
                </form>

                <ChevronDown className="h-5 w-5 text-gray-400 transition-transform duration-200 group-open:rotate-180" />
              </div>
            </summary>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/50 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                    <th className="py-3.5 px-6 w-16">No</th>
                    <th className="py-3.5 px-6">Nama Pekerjaan</th>
                    <th className="py-3.5 px-6">Tim Teknisi</th>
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
                            {item.kategori}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <Link
                              href={`/admin/master-pekerjaan?editId=${item.id}${hiddenQuerySuffix}`}
                              className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-900 transition-all border border-gray-200"
                              title="Edit"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Link>
                            <form action={handleDelete}>
                              <input type="hidden" name="id" value={item.id} />
                              <input
                                type="hidden"
                                name="hiddenKat"
                                value={hiddenKatParam}
                              />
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
                        Belum ada data pekerjaan {label.toLowerCase()}.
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
                href={
                  hiddenKatParam
                    ? `/admin/master-pekerjaan?hiddenKat=${encodeURIComponent(hiddenKatParam)}`
                    : "/admin/master-pekerjaan"
                }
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
              {hiddenKatParam && (
                <input type="hidden" name="hiddenKat" value={hiddenKatParam} />
              )}

              {errorCode && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700 font-semibold">
                  {errorCode === "missing_fields"
                    ? "Nama tugas wajib diisi."
                    : "Gagal menyimpan data."}
                </div>
              )}

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  Jenis Kategori *
                </label>
                <select
                  name="kategoriSelect"
                  defaultValue={defaultKategori}
                  className="w-full px-4 py-3 bg-gray-50/50 hover:bg-white border border-gray-200 rounded-2xl text-gray-900 font-semibold focus:outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                >
                  {STANDARD_CATEGORIES.map((kat) => (
                    <option key={kat} value={kat}>
                      {kat}
                    </option>
                  ))}
                  <option value="__NEW__">
                    + Kategori Baru (Misal: SERVICE)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  Nama Kategori Baru
                </label>
                <input
                  type="text"
                  name="kategoriBaru"
                  defaultValue={defaultKategoriBaru}
                  placeholder="Contoh: SERVICE, PENDAMPINGAN, LANSIR..."
                  className="w-full px-4 py-3 bg-gray-50/50 hover:bg-white border border-gray-200 rounded-2xl text-gray-900 font-medium placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#800020] transition-all uppercase"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  Keterkaitan Tim Teknisi (Untuk Akses Kerja)
                </label>
                <select
                  name="keterkaitanTim"
                  defaultValue={defaultKeterkaitanTim}
                  className="w-full px-4 py-3 bg-gray-50/50 hover:bg-white border border-gray-200 rounded-2xl text-gray-900 font-semibold focus:outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                >
                  <option value="ELECTRICAL">
                    Electrical (Teknisi Electrical)
                  </option>
                  <option value="CAGES">Cages (Teknisi Cages)</option>
                  <option value="VENTILASI">
                    Ventilasi (Teknisi Ventilasi)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1.5">
                  Bagian / Sub-Kategori (Opsional)
                </label>
                <input
                  type="text"
                  name="subKategori"
                  defaultValue={defaultSubKategori}
                  placeholder="Contoh: COOLINGPAD, KIPAS, UMUM..."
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
                  placeholder="Contoh: Pendampingan / Service Blower..."
                  className="w-full px-4 py-3 bg-gray-50/50 hover:bg-white border border-gray-200 rounded-2xl text-gray-900 font-medium placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <Link
                  href={
                    hiddenKatParam
                      ? `/admin/master-pekerjaan?hiddenKat=${encodeURIComponent(hiddenKatParam)}`
                      : "/admin/master-pekerjaan"
                  }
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
