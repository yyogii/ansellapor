import { db } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import {
  ArrowLeft,
  Save,
  Users,
  Building2,
  Wrench,
  Fan,
  Zap,
  AlertCircle,
  CheckSquare,
  Layers,
  Wind,
  FolderPlus,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface EditPageProps {
  params: Promise<{
    id: string;
  }>;
}

interface ModuleOption {
  key: string;
  title: string;
  subtitle: string;
  division: "CAGES" | "VENTILASI" | "ELECTRICAL";
  subKategoriValue: string;
  isCustom: boolean;
}

const BASE_MODULE_OPTIONS: ModuleOption[] = [
  {
    key: "CAGES",
    title: "Cages (Kandang)",
    subtitle: "Pemasangan kandang • Tim CAGES",
    division: "CAGES",
    subKategoriValue: "CAGES",
    isCustom: false,
  },
  {
    key: "ELECTRICAL",
    title: "Electrical",
    subtitle: "Instalasi listrik & panel • Tim ELECTRICAL",
    division: "ELECTRICAL",
    subKategoriValue: "ELECTRICAL",
    isCustom: false,
  },
  {
    key: "VENTILASI_KIPAS",
    title: "Ventilasi: Kipas",
    subtitle: "Pemasangan kipas • Tim VENTILASI",
    division: "VENTILASI",
    subKategoriValue: "KIPAS",
    isCustom: false,
  },
  {
    key: "VENTILASI_COOLING_PAD",
    title: "Ventilasi: Cooling Pad",
    subtitle: "Instalasi cooling pad • Tim VENTILASI",
    division: "VENTILASI",
    subKategoriValue: "COOLING_PAD",
    isCustom: false,
  },
  {
    key: "VENTILASI_CURTAIN",
    title: "Ventilasi: Curtain",
    subtitle: "Pemasangan curtain • Tim VENTILASI",
    division: "VENTILASI",
    subKategoriValue: "CURTAIN",
    isCustom: false,
  },
  {
    key: "VENTILASI_DEFLECTOR",
    title: "Ventilasi: Deflector",
    subtitle: "Pemasangan deflector • Tim VENTILASI",
    division: "VENTILASI",
    subKategoriValue: "DEFLECTOR",
    isCustom: false,
  },
];

function normalizeKey(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function isActiveProjectStatus(status: unknown): boolean {
  const s = String(status ?? "")
    .trim()
    .toUpperCase();
  if (!s) return true;
  if (
    s.includes("SELESAI") ||
    s.includes("DONE") ||
    s.includes("COMPLETED") ||
    s.includes("FINISH") ||
    s.includes("TIDAK AKTIF") ||
    s.includes("TIDAK_AKTIF") ||
    s.includes("NONAKTIF") ||
    s.includes("INACTIVE")
  ) {
    return false;
  }
  return true;
}

function toDateInputValue(value: unknown): string {
  if (!value) return "";
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function detectModuleKey(task: any): string {
  const sub = String(task?.subKategori ?? "")
    .trim()
    .toUpperCase();
  const kat = String(task?.kategori ?? "")
    .trim()
    .toUpperCase();

  if (sub.startsWith("CAT:")) {
    const parts = sub.split(":").filter(Boolean);
    const catName = parts[1] || "CUSTOM";
    return `CAT_${normalizeKey(catName)}`;
  }

  if (sub.includes("KIPAS") || kat.includes("KIPAS")) return "VENTILASI_KIPAS";
  if (sub.includes("COOLING") || kat.includes("COOLING"))
    return "VENTILASI_COOLING_PAD";
  if (sub.includes("CURTAIN") || kat.includes("CURTAIN"))
    return "VENTILASI_CURTAIN";
  if (sub.includes("DEFLECTOR") || kat.includes("DEFLECTOR"))
    return "VENTILASI_DEFLECTOR";
  if (kat.includes("VENT")) return "VENTILASI_KIPAS";
  if (kat.includes("ELEC")) return "ELECTRICAL";
  return "CAGES";
}

function extractCustomModuleFromTask(
  task: any,
  taskCount: number,
): ModuleOption | null {
  const sub = String(task?.subKategori ?? "").trim();
  const kat = String(task?.kategori ?? "").trim();
  const katUpper = kat.toUpperCase();

  let rawName = "";
  let subKategoriValue = "";
  let division: "CAGES" | "VENTILASI" | "ELECTRICAL" = "CAGES";

  if (sub.toUpperCase().startsWith("CAT:")) {
    const parts = sub.split(":").filter(Boolean);
    rawName = (parts[1] || "").trim();
    const normName = normalizeKey(rawName);
    if (!normName) return null;
    subKategoriValue = `CAT:${normName}`;
    division = katUpper.includes("ELEC")
      ? "ELECTRICAL"
      : katUpper.includes("VENT")
        ? "VENTILASI"
        : "CAGES";
  } else if (
    katUpper &&
    ![
      "CAGES",
      "VENTILASI",
      "ELECTRICAL",
      "KIPAS",
      "COOLING_PAD",
      "CURTAIN",
      "DEFLECTOR",
    ].includes(katUpper)
  ) {
    rawName = kat;
    const normName = normalizeKey(rawName);
    if (!normName) return null;
    subKategoriValue = `CAT:${normName}`;
    division = "CAGES";
  } else {
    return null;
  }

  const normKey = normalizeKey(rawName);
  return {
    key: `CAT_${normKey}`,
    title: rawName.replace(/_/g, " ").toUpperCase(),
    subtitle: `Master pekerjaan (${Math.max(1, taskCount)} tugas) • Tim ${division}`,
    division,
    subKategoriValue,
    isCustom: true,
  };
}

export default async function EditProjectPage({ params }: EditPageProps) {
  const { id } = await params;

  const project = await db.project.findUnique({
    where: { id },
    include: {
      teknisiList: true,
      masterPekerjaan: true,
    },
  });

  if (!project) {
    notFound();
  }

  // 1. Ambil kategori custom (termasuk PENDAMPINGAN, SERVICE, dll.) dari masterPekerjaan
  let customModuleOptions: ModuleOption[] = [];
  const validCustomKeys = new Set<string>();

  try {
    const dbAny = db as any;
    const masterTasks = (await dbAny.masterPekerjaan?.findMany?.()) || [];

    const countByKey = new Map<string, number>();
    for (const t of masterTasks) {
      const candidate = extractCustomModuleFromTask(t, 1);
      if (!candidate) continue;
      countByKey.set(candidate.key, (countByKey.get(candidate.key) || 0) + 1);
    }

    const seenCustom = new Map<string, ModuleOption>();
    for (const t of masterTasks) {
      const candidate = extractCustomModuleFromTask(
        t,
        countByKey.get(
          `CAT_${normalizeKey(String(t?.subKategori ?? "").split(":")[1] || String(t?.kategori ?? ""))}`,
        ) || 1,
      );
      if (!candidate) continue;
      validCustomKeys.add(candidate.key);
      if (!seenCustom.has(candidate.key)) {
        seenCustom.set(candidate.key, candidate);
      }
    }

    // Sertakan juga kategori custom yang sudah terpasang di project ini bila masih ada di master
    for (const t of project.masterPekerjaan || []) {
      const candidate = extractCustomModuleFromTask(t, 1);
      if (!candidate) continue;
      if (
        validCustomKeys.has(candidate.key) &&
        !seenCustom.has(candidate.key)
      ) {
        seenCustom.set(candidate.key, candidate);
      }
    }

    customModuleOptions = Array.from(seenCustom.values());
  } catch (err) {
    console.error("Gagal memuat kategori custom masterPekerjaan:", err);
  }

  const allModuleOptions: ModuleOption[] = [
    ...BASE_MODULE_OPTIONS,
    ...customModuleOptions,
  ];

  // 2. Prepopulate data modul aktif
  const existingModuleState = new Map<
    string,
    { checked: boolean; targetDays: number; startDate: string }
  >();

  for (const task of project.masterPekerjaan || []) {
    const key = detectModuleKey(task);
    if (key.startsWith("CAT_") && !validCustomKeys.has(key)) {
      continue;
    }

    const existing = existingModuleState.get(key);
    const targetDays =
      Number((task as any).targetHari || (task as any).estimasiHari) ||
      project.targetHari ||
      5;
    const startDate =
      toDateInputValue(
        (task as any).tanggalMulai || (task as any).mulaiTanggal,
      ) || toDateInputValue((project as any).tanggalMulai);

    if (!existing) {
      existingModuleState.set(key, {
        checked: true,
        targetDays,
        startDate,
      });
    } else if (!existing.startDate && startDate) {
      existing.startDate = startDate;
    }
  }

  // 3. Ambil daftar teknisi & penugasan di project AKTIF lain (realtime & sinkron)
  let allTeknisi: Array<{
    id: string;
    nama?: string;
    divisi?: string;
    activeProjects?: Array<{
      projectId: string;
      project: { id: string; nama: string; status?: string | null };
    }>;
  }> = [];

  try {
    const rawUsers = await db.user.findMany({
      where: {
        role: "TEKNISI" as any,
      },
    });

    const teknisiWithProjects = await Promise.all(
      (rawUsers || []).map(async (u) => {
        const assignments = await db.projectTechnician.findMany({
          where: {
            teknisiId: u.id,
            projectId: { not: id },
          },
          include: {
            project: {
              select: { id: true, nama: true, status: true },
            },
          },
        });

        const activeOnly = (assignments || []).filter((a) =>
          isActiveProjectStatus(a.project?.status),
        );

        return {
          id: u.id,
          nama: u.nama,
          divisi: (u as any).divisi || (u as any).spesialisasi,
          activeProjects: activeOnly,
        };
      }),
    );

    allTeknisi = teknisiWithProjects;
  } catch (err) {
    console.error("Gagal mengambil data teknisi:", err);
  }

  const currentAssignedSet = new Set<string>(
    (project.teknisiList || []).map(
      (t: { teknisiId: string; divisi: string }) =>
        `${String(t.divisi).toUpperCase()}_${t.teknisiId}`,
    ),
  );

  const busyTeknisiIds = new Set<string>(
    allTeknisi
      .filter((t) => (t.activeProjects?.length || 0) > 0)
      .map((t) => t.id),
  );

  async function updateProjectAction(formData: FormData) {
    "use server";

    const nama = String(formData.get("nama") || "").trim();
    const quotationNumber = String(
      formData.get("quotationNumber") || "",
    ).trim();
    const lokasi = String(formData.get("lokasi") || "").trim();
    const lokasiDetail = String(formData.get("lokasiDetail") || "").trim();
    const status = String(formData.get("status") || "Aktif").trim();
    const targetHari =
      parseInt(String(formData.get("targetHari") || "1"), 10) || 1;
    const tipe = String(formData.get("tipe") || "").trim();
    const qty = String(formData.get("qty") || "1").trim() || "1";
    const drawingPdfUrl = String(formData.get("drawingPdfUrl") || "").trim();
    const mplkPdfUrl = String(formData.get("mplkPdfUrl") || "").trim();
    const keterangan = String(formData.get("keterangan") || "").trim();

    const divisions = ["CAGES", "VENTILASI", "ELECTRICAL"];

    const selectedModules = allModuleOptions
      .filter((mod) => formData.get(`mod_${mod.key}`) === "on")
      .map((mod) => {
        const rawDays = Number(formData.get(`mod_days_${mod.key}`));
        const targetDays =
          Number.isFinite(rawDays) && rawDays > 0
            ? Math.round(rawDays)
            : targetHari;
        const startDateStr = String(
          formData.get(`mod_start_${mod.key}`) || "",
        ).trim();
        const startDate = startDateStr ? new Date(startDateStr) : null;

        return {
          ...mod,
          targetDays,
          startDate:
            startDate && !Number.isNaN(startDate.getTime()) ? startDate : null,
        };
      });

    // Kumpulkan penugasan teknisi baru: teknisi sibuk di project aktif lain TIDAK bisa dipilih baru
    const desiredAssignments: Array<{ teknisiId: string; divisi: string }> = [];
    for (const div of divisions) {
      for (const tech of allTeknisi) {
        const fieldKey = `tech_${div}_${tech.id}`;
        const isChecked = formData.get(fieldKey) === "on";
        const wasAlreadyAssigned = currentAssignedSet.has(`${div}_${tech.id}`);
        const isBusyElsewhere = busyTeknisiIds.has(tech.id);

        if (isChecked && (!isBusyElsewhere || wasAlreadyAssigned)) {
          desiredAssignments.push({ teknisiId: tech.id, divisi: div });
        }
      }
    }

    await db.$transaction(async (tx) => {
      await tx.project.update({
        where: { id },
        data: {
          nama,
          quotationNumber,
          lokasi,
          lokasiDetail,
          status,
          targetHari,
          tipe,
          qty,
          drawingPdfUrl,
          mplkPdfUrl,
          keterangan,
        },
      });

      const existingTechs = await tx.projectTechnician.findMany({
        where: { projectId: id },
      });

      const desiredKeys = new Set(
        desiredAssignments.map((a) => `${a.divisi}_${a.teknisiId}`),
      );
      const existingKeys = new Set(
        existingTechs.map(
          (t) => `${String(t.divisi).toUpperCase()}_${t.teknisiId}`,
        ),
      );

      const toDelete = existingTechs.filter(
        (t) =>
          !desiredKeys.has(`${String(t.divisi).toUpperCase()}_${t.teknisiId}`),
      );
      if (toDelete.length > 0) {
        await tx.projectTechnician.deleteMany({
          where: {
            id: { in: toDelete.map((t) => t.id) },
          },
        });
      }

      for (const item of desiredAssignments) {
        const k = `${item.divisi}_${item.teknisiId}`;
        if (!existingKeys.has(k)) {
          await tx.projectTechnician.create({
            data: {
              projectId: id,
              teknisiId: item.teknisiId,
              divisi: item.divisi as any,
            },
          });
        }
      }

      const txAny = tx as any;
      const moduleRel =
        txAny.projectMasterPekerjaan || txAny.masterPekerjaanProject;

      if (moduleRel && selectedModules.length > 0) {
        await moduleRel.deleteMany({ where: { projectId: id } });

        for (const mod of selectedModules) {
          await moduleRel.create({
            data: {
              projectId: id,
              kategori: mod.division,
              subKategori: mod.subKategoriValue,
              targetHari: mod.targetDays,
              tanggalMulai: mod.startDate,
            },
          });
        }
      }
    });

    revalidatePath("/admin/project");
    revalidatePath(`/admin/project/${id}`);
    revalidatePath(`/admin/project/${id}/edit`);
    redirect(`/admin/project/${id}`);
  }

  const divisionConfig = [
    {
      key: "CAGES",
      title: "CAGES",
      subtitle: "Pekerjaan kategori Cages",
      icon: Wrench,
      headerBg: "bg-rose-950 text-white",
    },
    {
      key: "VENTILASI",
      title: "VENTILASI",
      subtitle: "Pekerjaan kategori Ventilasi",
      icon: Fan,
      headerBg: "bg-rose-950 text-white",
    },
    {
      key: "ELECTRICAL",
      title: "ELECTRICAL",
      subtitle: "Pekerjaan kategori Electrical",
      icon: Zap,
      headerBg: "bg-rose-950 text-white",
    },
  ];

  const getModuleIcon = (mod: ModuleOption) => {
    if (mod.isCustom) return FolderPlus;
    if (mod.key === "ELECTRICAL") return Zap;
    if (mod.key === "CAGES") return Layers;
    return Wind;
  };

  return (
    <div className="p-6 md:p-10 space-y-8 bg-gray-50 min-h-screen text-gray-800">
      {/* HEADER */}
      <div className="flex items-center justify-between bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
        <div className="space-y-1">
          <Link
            href={`/admin/project/${id}`}
            className="inline-flex items-center gap-2 text-xs font-bold text-rose-900 hover:text-[#800020] mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Detail Project
          </Link>
          <h1 className="text-2xl font-black text-gray-900">Edit Project</h1>
          <p className="text-xs text-gray-500">
            Perbarui informasi utama, tim teknisi, kategori/modul aktif, serta
            target pekerjaan project.
          </p>
        </div>
      </div>

      {/* FORM UTAMA */}
      <form action={updateProjectAction} className="space-y-6">
        {/* BAGIAN 1: INFORMASI UTAMA PROJECT */}
        <div className="bg-white p-6 md:p-8 rounded-3xl border border-gray-200 shadow-sm space-y-6">
          <h3 className="text-sm font-black text-[#800020] uppercase tracking-wider flex items-center gap-2">
            <Building2 className="h-4 w-4" /> Informasi Utama
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Nama Project / Klien
              </label>
              <input
                type="text"
                name="nama"
                defaultValue={project.nama}
                required
                className="w-full text-xs p-3 rounded-2xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-[#800020] outline-none transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Nomor Quotation
              </label>
              <input
                type="text"
                name="quotationNumber"
                defaultValue={project.quotationNumber}
                required
                className="w-full text-xs p-3 rounded-2xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-[#800020] outline-none transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Lokasi Project
              </label>
              <input
                type="text"
                name="lokasi"
                defaultValue={project.lokasi}
                required
                className="w-full text-xs p-3 rounded-2xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-[#800020] outline-none transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Status Project
              </label>
              <select
                name="status"
                defaultValue={project.status}
                className="w-full text-xs p-3 rounded-2xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-[#800020] outline-none transition-all font-medium"
              >
                <option value="Aktif">Aktif</option>
                <option value="Selesai">Selesai</option>
                <option value="Pending">Pending</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Detail Alamat / Lokasi
              </label>
              <textarea
                name="lokasiDetail"
                defaultValue={project.lokasiDetail || ""}
                rows={2}
                className="w-full text-xs p-3 rounded-2xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-[#800020] outline-none transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Target Pengerjaan (Hari)
              </label>
              <input
                type="number"
                name="targetHari"
                defaultValue={project.targetHari}
                required
                className="w-full text-xs p-3 rounded-2xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-[#800020] outline-none transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Tipe Unit
              </label>
              <input
                type="text"
                name="tipe"
                defaultValue={project.tipe}
                required
                className="w-full text-xs p-3 rounded-2xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-[#800020] outline-none transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Quantity (QTY)
              </label>
              <input
                type="text"
                name="qty"
                defaultValue={project.qty ?? ""}
                required
                className="w-full text-xs p-3 rounded-2xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-[#800020] outline-none transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                URL Drawing PDF
              </label>
              <input
                type="text"
                name="drawingPdfUrl"
                defaultValue={project.drawingPdfUrl || ""}
                className="w-full text-xs p-3 rounded-2xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-[#800020] outline-none transition-all font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                URL MPLK PDF
              </label>
              <input
                type="text"
                name="mplkPdfUrl"
                defaultValue={project.mplkPdfUrl || ""}
                className="w-full text-xs p-3 rounded-2xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-[#800020] outline-none transition-all font-medium"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Keterangan / Catatan Tambahan
              </label>
              <textarea
                name="keterangan"
                defaultValue={project.keterangan || ""}
                rows={3}
                className="w-full text-xs p-3 rounded-2xl border border-gray-200 bg-gray-50/50 focus:bg-white focus:border-[#800020] outline-none transition-all font-medium"
              />
            </div>
          </div>
        </div>

        {/* BAGIAN 2: PEMILIHAN TIM TEKNISI BERBASIS KARTU DIVISI */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-[#800020] uppercase tracking-wider flex items-center gap-2">
              <Users className="h-4 w-4" /> Pengaturan Tim Teknisi Per Divisi
            </h3>
          </div>
          <p className="text-xs text-gray-500">
            Teknisi yang sedang memiliki penempatan di project aktif lain tidak
            dapat dipilih.
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {divisionConfig.map((div) => {
              const IconComponent = div.icon;

              const divisionTechnicians = allTeknisi.filter(
                (tech) => tech.divisi && tech.divisi.toUpperCase() === div.key,
              );

              const availableTechnicians = divisionTechnicians.filter(
                (tech) =>
                  !tech.activeProjects || tech.activeProjects.length === 0,
              );
              const busyTechnicians = divisionTechnicians.filter(
                (tech) => tech.activeProjects && tech.activeProjects.length > 0,
              );

              return (
                <div
                  key={div.key}
                  className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-3 rounded-2xl ${div.headerBg} text-white`}
                        >
                          <IconComponent className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-gray-900 tracking-wide">
                            {div.title}
                          </h4>
                          <p className="text-[11px] text-gray-400 font-medium">
                            {div.subtitle}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 space-y-4">
                      <div className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-[#800020]" /> Teknisi
                        Divisi {div.title}
                      </div>

                      {availableTechnicians.length === 0 &&
                      busyTechnicians.length === 0 ? (
                        <p className="text-xs text-gray-400 italic py-2 text-center">
                          Tidak ada teknisi terdaftar untuk divisi ini.
                        </p>
                      ) : (
                        <>
                          {availableTechnicians.length > 0 && (
                            <div className="space-y-2.5">
                              {availableTechnicians.map((tech) => {
                                const isAssignedToThisDiv =
                                  currentAssignedSet.has(
                                    `${div.key}_${tech.id}`,
                                  );

                                return (
                                  <div
                                    key={tech.id}
                                    className="p-3.5 rounded-2xl bg-gray-50/70 border border-gray-100 hover:border-gray-200 transition-all flex items-center justify-between"
                                  >
                                    <label className="flex items-center gap-3 text-xs font-bold text-gray-900 cursor-pointer select-none w-full">
                                      <input
                                        type="checkbox"
                                        name={`tech_${div.key}_${tech.id}`}
                                        defaultChecked={Boolean(
                                          isAssignedToThisDiv,
                                        )}
                                        className="w-4 h-4 rounded border-gray-300 text-[#800020] focus:ring-[#800020]"
                                      />
                                      <span>{tech.nama || "Teknisi"}</span>
                                    </label>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {busyTechnicians.length > 0 && (
                            <div className="pt-3 border-t border-gray-100 space-y-2.5">
                              <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                                <AlertCircle className="h-3 w-3 text-amber-500" />{" "}
                                Sibuk di Project Aktif Lain
                              </div>

                              <div className="space-y-2">
                                {busyTechnicians.map((tech) => {
                                  const isAssignedToThisDiv =
                                    currentAssignedSet.has(
                                      `${div.key}_${tech.id}`,
                                    );

                                  return (
                                    <div
                                      key={tech.id}
                                      className="p-3 rounded-2xl bg-amber-50/40 border border-amber-100 space-y-1.5 opacity-80"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <label className="flex items-center gap-2 text-xs font-bold text-gray-600 cursor-not-allowed select-none">
                                          <input
                                            type="checkbox"
                                            disabled
                                            checked={Boolean(
                                              isAssignedToThisDiv,
                                            )}
                                            className="w-4 h-4 rounded border-gray-300 text-[#800020] focus:ring-[#800020] disabled:opacity-60"
                                          />
                                          {isAssignedToThisDiv && (
                                            <input
                                              type="hidden"
                                              name={`tech_${div.key}_${tech.id}`}
                                              value="on"
                                            />
                                          )}
                                          <span>{tech.nama || "Teknisi"}</span>
                                        </label>
                                        <span className="text-[9px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold shrink-0">
                                          Sibuk
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-amber-900/70 font-medium pl-6">
                                        Project:{" "}
                                        <span className="font-bold">
                                          {tech.activeProjects
                                            ?.map((p) => p.project.nama)
                                            .join(", ")}
                                        </span>
                                      </p>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <div className="p-4 bg-gray-50/50 border-t border-gray-100 text-center">
                    <span className="text-[11px] font-bold text-gray-500">
                      Spesialisasi Divisi {div.title}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* BAGIAN 3: KATEGORI & MODUL PEKERJAAN */}
        <div className="bg-white p-6 md:p-8 rounded-3xl border border-gray-200 shadow-sm space-y-5">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-rose-50 text-[#800020] border border-rose-100 shrink-0">
              <CheckSquare className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">
                Kategori &amp; Modul Pekerjaan (Deadline &amp; Tanggal Mulai)
              </h3>
              <p className="text-xs text-gray-500">
                Centang kategori yang dibutuhkan untuk membuka akses teknisi
                sesuai divisi. Detail laporan &amp; akumulasi akan mengikuti
                modul yang dipilih.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allModuleOptions.map((mod) => {
              const IconMod = getModuleIcon(mod);
              const saved = existingModuleState.get(mod.key);

              return (
                <div
                  key={mod.key}
                  className="rounded-2xl border border-gray-200 bg-gray-50/40 p-4 space-y-3.5 hover:border-rose-200 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2.5 rounded-xl bg-rose-50 text-[#800020] border border-rose-100 shrink-0">
                        <IconMod className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-gray-900 truncate">
                          {mod.title}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate">
                          {mod.subtitle}
                        </p>
                      </div>
                    </div>

                    <input
                      type="checkbox"
                      name={`mod_${mod.key}`}
                      defaultChecked={Boolean(saved?.checked)}
                      className="mt-1 h-4 w-4 rounded border-gray-300 text-[#800020] focus:ring-[#800020] cursor-pointer shrink-0"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-200/70">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 mb-1">
                        Target (Days)
                      </label>
                      <input
                        type="number"
                        min={1}
                        name={`mod_days_${mod.key}`}
                        defaultValue={saved?.targetDays ?? 5}
                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-800 outline-none focus:border-[#800020]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 mb-1">
                        Mulai tanggal
                      </label>
                      <input
                        type="date"
                        name={`mod_start_${mod.key}`}
                        defaultValue={saved?.startDate ?? ""}
                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-800 outline-none focus:border-[#800020]"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* TOMBOL AKSI */}
        <div className="flex items-center justify-end gap-3 pt-4">
          <Link
            href={`/admin/project/${id}`}
            className="px-6 py-3 rounded-2xl text-xs font-bold text-gray-600 bg-gray-200 hover:bg-gray-300 transition-all"
          >
            Batal
          </Link>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-xs font-extrabold text-white bg-[#800020] hover:bg-rose-950 transition-all shadow-md cursor-pointer"
          >
            <Save className="h-4 w-4" /> Simpan Perubahan
          </button>
        </div>
      </form>
    </div>
  );
}
