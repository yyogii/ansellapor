"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Upload,
  Users,
  CheckSquare,
  Info,
  FileText,
  MapPin,
  Layers,
  FileUp,
  Cpu,
  Flame,
  Wind,
  Shield,
  Sliders,
  MessageSquare,
  AlertTriangle,
  X,
  FolderPlus,
  Lock,
} from "lucide-react";
import { createProjectAction, type CreateProjectFieldError } from "./actions";

interface TeknisiOption {
  id: string;
  nama: string;
  divisi: string | null;
}

export interface CustomKategoriModulOption {
  id: string; // contoh: "CUSTOM:SERVICE"
  label: string; // contoh: "SERVICE"
  desc?: string;
  taskCount?: number;
}

export interface ActiveTeknisiProjectInfo {
  projectId: string;
  projectNama: string;
  status?: string | null;
}

interface TambahProjectFormClientProps {
  teknisiCagesList: TeknisiOption[];
  teknisiVentilasiList: TeknisiOption[];
  teknisiElectricalList: TeknisiOption[];
  tipeProjectOptions: string[];
  kuantitasOptions: string[];
  customKategoriItems?: CustomKategoriModulOption[];
  activeProjectByTeknisi?: Record<string, ActiveTeknisiProjectInfo>;
  initialError?: string;
}

const KATEGORI_ITEMS = [
  {
    id: "CAGES",
    label: "Cages (Kandang)",
    desc: "Pemasangan kandang",
    icon: Layers,
  },
  {
    id: "ELECTRICAL",
    label: "Electrical",
    desc: "Instalasi listrik & panel",
    icon: Cpu,
  },
  {
    id: "VENTILASI_KIPAS",
    label: "Ventilasi: Kipas",
    desc: "Pemasangan kipas",
    icon: Wind,
  },
  {
    id: "VENTILASI_COOLINGPAD",
    label: "Ventilasi: Cooling Pad",
    desc: "Instalasi cooling pad",
    icon: Sliders,
  },
  {
    id: "VENTILASI_CURTAIN",
    label: "Ventilasi: Curtain",
    desc: "Pemasangan curtain",
    icon: Shield,
  },
  {
    id: "VENTILASI_DEFLECTOR",
    label: "Ventilasi: Deflector",
    desc: "Pemasangan deflector",
    icon: Flame,
  },
];

function isValidWaClient(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === "chat.whatsapp.com" ||
      host === "whatsapp.com" ||
      host === "www.whatsapp.com" ||
      host === "wa.me"
    );
  } catch {
    return false;
  }
}

export default function TambahProjectFormClient({
  teknisiCagesList,
  teknisiVentilasiList,
  teknisiElectricalList,
  tipeProjectOptions,
  kuantitasOptions,
  customKategoriItems = [],
  activeProjectByTeknisi = {},
  initialError,
}: TambahProjectFormClientProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [popupError, setPopupError] = useState<string | null>(
    initialError ?? null,
  );
  const [missingFields, setMissingFields] = useState<CreateProjectFieldError[]>(
    [],
  );
  const [missingDates, setMissingDates] = useState<string[]>([]);
  const [selectedTeknisi, setSelectedTeknisi] = useState<{
    teknisi_cages: string;
    teknisi_ventilasi: string;
    teknisi_electrical: string;
  }>({
    teknisi_cages: "",
    teknisi_ventilasi: "",
    teknisi_electrical: "",
  });

  const allKategoriItems = [
    ...KATEGORI_ITEMS,
    ...customKategoriItems.map((c) => ({
      id: c.id,
      label: c.label,
      desc:
        c.desc ??
        (typeof c.taskCount === "number"
          ? `Master pekerjaan (${c.taskCount} tugas)`
          : "Kategori pekerjaan tambahan"),
      icon: FolderPlus,
      isCustom: true,
    })),
  ];

  const kategoriLabelMap: Record<string, string> = Object.fromEntries(
    allKategoriItems.map((item) => [item.id, item.label]),
  );

  const missingFieldSet = new Set(missingFields.map((f) => f.field));

  function clearFieldError(fieldName: string) {
    if (missingFieldSet.has(fieldName)) {
      setMissingFields((prev) => prev.filter((f) => f.field !== fieldName));
    }
  }

  function fieldClass(fieldName: string, extra = "") {
    const isErr = missingFieldSet.has(fieldName);
    return `w-full rounded-2xl border px-4 py-3 text-xs sm:text-sm outline-none transition-all font-medium text-gray-900 ${
      isErr
        ? "border-rose-500 bg-rose-50/70 ring-2 ring-rose-500/20"
        : "border-gray-200 bg-gray-50/50 hover:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent"
    } ${extra}`;
  }

  function scrollToFirstError(
    fields: CreateProjectFieldError[],
    dates: string[],
  ) {
    const firstField = fields[0]?.field;
    if (firstField) {
      const el = formRef.current?.querySelector(
        `[name="${firstField}"]`,
      ) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.focus();
        return;
      }
    }
    if (dates.length > 0) {
      const el = document.getElementById(`tanggal_mulai_${dates[0]}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.focus();
      }
    }
  }

  function renderTeknisiSelect(
    name: "teknisi_cages" | "teknisi_ventilasi" | "teknisi_electrical",
    label: string,
    list: TeknisiOption[],
  ) {
    const currentVal = selectedTeknisi[name];
    const currentActiveInfo = currentVal
      ? activeProjectByTeknisi[currentVal]
      : undefined;

    return (
      <div className="space-y-2">
        <label className="block text-xs font-bold text-gray-700">
          {label} <span className="text-[#800020]">*</span>
        </label>
        <select
          name={name}
          value={currentVal}
          onChange={(e) => {
            const val = e.target.value;
            if (val && activeProjectByTeknisi[val]) {
              setPopupError(
                `${label} sedang terikat pada project "${activeProjectByTeknisi[val].projectNama}" dan dikunci.`,
              );
              return;
            }
            setSelectedTeknisi((prev) => ({ ...prev, [name]: val }));
            clearFieldError(name);
          }}
          className={fieldClass(name)}
        >
          <option value="" className="text-gray-400">
            Pilih teknisi
          </option>
          {list.map((t) => {
            const activeProj = activeProjectByTeknisi[t.id];
            const isLocked = Boolean(activeProj);
            return (
              <option key={t.id} value={t.id} disabled={isLocked}>
                {isLocked
                  ? `${t.nama} — Terkunci (Project: ${activeProj.projectNama})`
                  : t.nama}
              </option>
            );
          })}
        </select>

        {currentActiveInfo && (
          <div className="flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5 text-[11px] font-semibold text-amber-800">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              Project aktif: {currentActiveInfo.projectNama}
            </span>
          </div>
        )}
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const reqChecks: { name: string; label: string }[] = [
      { name: "nama", label: "Nama Project" },
      { name: "quotationNumber", label: "Nomor Quotation" },
      { name: "lokasi", label: "Lokasi Project" },
      { name: "targetSelesai", label: "Target Selesai Global" },
      { name: "tipe", label: "Tipe Project" },
      { name: "qty", label: "Kuantitas (Qty)" },
      { name: "lokasiDetail", label: "Lokasi Detail" },
      { name: "whatsappGroupUrl", label: "Link Grup WhatsApp Project" },
      { name: "teknisi_cages", label: "Teknisi Cages" },
      { name: "teknisi_ventilasi", label: "Teknisi Ventilasi" },
      { name: "teknisi_electrical", label: "Teknisi Electrical" },
    ];

    const clientMissingFields: CreateProjectFieldError[] = [];
    for (const c of reqChecks) {
      const val = ((formData.get(c.name) as string | null) ?? "").trim();
      if (!val) {
        clientMissingFields.push({ field: c.name, label: c.label });
      }
    }

    const waVal = (
      (formData.get("whatsappGroupUrl") as string | null) ?? ""
    ).trim();
    if (
      waVal &&
      !clientMissingFields.some((f) => f.field === "whatsappGroupUrl") &&
      !isValidWaClient(waVal)
    ) {
      clientMissingFields.push({
        field: "whatsappGroupUrl",
        label:
          "Link Grup WhatsApp Project (format https://chat.whatsapp.com/...)",
      });
    }

    const lockedConflicts = (
      [
        ["teknisi_cages", "Teknisi Cages"],
        ["teknisi_ventilasi", "Teknisi Ventilasi"],
        ["teknisi_electrical", "Teknisi Electrical"],
      ] as const
    )
      .map(([field, label]) => {
        const id = ((formData.get(field) as string | null) ?? "").trim();
        const active = id ? activeProjectByTeknisi[id] : undefined;
        return active
          ? `${label} sedang aktif di project "${active.projectNama}"`
          : null;
      })
      .filter((x): x is string => Boolean(x));

    if (lockedConflicts.length > 0) {
      setPopupError(
        `Teknisi terkunci karena sudah memiliki project: ${lockedConflicts.join(", ")}.`,
      );
      return;
    }

    const checked = formData.getAll("pekerjaan") as string[];
    const clientMissingDates = checked.filter(
      (id) =>
        !((formData.get(`tanggal_mulai_${id}`) as string | null) ?? "").trim(),
    );

    if (clientMissingFields.length > 0 || clientMissingDates.length > 0) {
      setMissingFields(clientMissingFields);
      setMissingDates(clientMissingDates);
      setPopupError(
        clientMissingFields.length > 0
          ? "Ada kolom wajib yang terlewat belum diisi."
          : "Ada kategori pekerjaan yang dicentang tetapi Mulai Tanggal belum diisi.",
      );
      return;
    }

    setIsSubmitting(true);
    setMissingFields([]);
    setMissingDates([]);
    setPopupError(null);

    const res = await createProjectAction(formData);
    if (!res.ok) {
      setMissingFields(res.missingFields ?? []);
      setMissingDates(res.missingDates ?? []);
      setPopupError(res.error);
      setIsSubmitting(false);
      return;
    }

    router.push(res.redirectTo);
    router.refresh();
  }

  return (
    <>
      {popupError && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-rose-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-rose-50 text-[#800020] border border-rose-200">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-gray-900">
                    Perhatian
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">{popupError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPopupError(null)}
                aria-label="Tutup peringatan"
                className="rounded-xl p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(missingFields.length > 0 || missingDates.length > 0) && (
              <div className="rounded-2xl bg-rose-50/70 border border-rose-200/80 p-3.5 space-y-2 max-h-52 overflow-y-auto">
                {missingFields.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold text-[#800020]">
                      Kolom wajib terlewat:
                    </p>
                    <ul className="list-disc list-inside text-xs text-gray-800 font-medium space-y-0.5">
                      {missingFields.map((f) => (
                        <li key={f.field}>{f.label}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {missingDates.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold text-[#800020]">
                      Mulai Tanggal terlewat pada:
                    </p>
                    <ul className="list-disc list-inside text-xs text-gray-800 font-medium space-y-0.5">
                      {missingDates.map((id) => (
                        <li key={id}>{kategoriLabelMap[id] ?? id}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const f = [...missingFields];
                const d = [...missingDates];
                setPopupError(null);
                scrollToFirstError(f, d);
              }}
              className="w-full rounded-2xl bg-gradient-to-r from-[#800020] to-[#500010] px-5 py-2.5 text-xs font-bold text-white shadow-md hover:opacity-95 cursor-pointer"
            >
              Lengkapi Sekarang
            </button>
          </div>
        </div>
      )}

      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start"
      >
        <div className="lg:col-span-2 space-y-8 bg-white p-6 sm:p-8 rounded-3xl border border-gray-200/80 shadow-xs">
          {/* SECTION 1 */}
          <div className="space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100 text-[#800020]">
              <div className="p-2.5 bg-rose-50 rounded-2xl border border-rose-100 text-[#800020] shadow-xs">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-900">
                  Informasi Utama Project
                </h2>
                <p className="text-xs text-gray-400 font-medium mt-0.5">
                  Lengkapi data dasar project yang akan dikerjakan.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Nama Project <span className="text-[#800020]">*</span>
                </label>
                <input
                  type="text"
                  name="nama"
                  onChange={() => clearFieldError("nama")}
                  placeholder="Contoh: Kandang Ayam Modern A"
                  className={fieldClass("nama")}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Nomor Quotation <span className="text-[#800020]">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="quotationNumber"
                    onChange={() => clearFieldError("quotationNumber")}
                    placeholder="Contoh: QT-2026-001"
                    className={fieldClass("quotationNumber", "pr-10")}
                  />
                  <FileText className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Lokasi Project <span className="text-[#800020]">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="lokasi"
                    onChange={() => clearFieldError("lokasi")}
                    placeholder="Contoh: Payakumbuh, Sumatera Barat"
                    className={fieldClass("lokasi", "pr-10")}
                  />
                  <MapPin className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Target Selesai Global (Deadline Utama){" "}
                  <span className="text-[#800020]">*</span>
                </label>
                <input
                  type="date"
                  name="targetSelesai"
                  onChange={() => clearFieldError("targetSelesai")}
                  className={fieldClass("targetSelesai")}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Tipe Project <span className="text-[#800020]">*</span>
                </label>
                <select
                  name="tipe"
                  defaultValue=""
                  onChange={() => clearFieldError("tipe")}
                  className={fieldClass("tipe")}
                >
                  <option value="" disabled className="text-gray-400">
                    Pilih tipe project
                  </option>
                  {tipeProjectOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Kuantitas (Qty) <span className="text-[#800020]">*</span>
                </label>
                <select
                  name="qty"
                  defaultValue=""
                  onChange={() => clearFieldError("qty")}
                  className={fieldClass("qty")}
                >
                  <option value="" disabled className="text-gray-400">
                    Pilih kuantitas
                  </option>
                  {kuantitasOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Lokasi Detail <span className="text-[#800020]">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="lokasiDetail"
                  onChange={() => clearFieldError("lokasiDetail")}
                  placeholder="Contoh: Jl. Melati No. 12, Kelurahan..."
                  className={fieldClass("lokasiDetail", "pr-10")}
                />
                <MapPin className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Keterangan / Catatan Project{" "}
                <span className="text-gray-400 font-medium">(Opsional)</span>
              </label>
              <textarea
                name="keterangan"
                rows={3}
                placeholder="Jelaskan detail project, kebutuhan khusus, atau catatan penting lainnya..."
                className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all resize-none placeholder:text-gray-400 bg-gray-50/50 hover:bg-white font-medium text-gray-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Link Grup WhatsApp Project{" "}
                <span className="text-[#800020]">*</span>
              </label>
              <div className="relative">
                <input
                  type="url"
                  name="whatsappGroupUrl"
                  onChange={() => clearFieldError("whatsappGroupUrl")}
                  placeholder="https://chat.whatsapp.com/..."
                  className={fieldClass("whatsappGroupUrl", "pr-10")}
                />
                <MessageSquare className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* SECTION 2 */}
          <div className="space-y-5 pt-4">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100 text-[#800020]">
              <div className="p-2.5 bg-rose-50 rounded-2xl border border-rose-100 text-[#800020] shadow-xs">
                <CheckSquare className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-900">
                  Kategori & Modul Pekerjaan (Deadline & Tanggal Mulai)
                </h2>
                <p className="text-xs text-gray-400 font-medium mt-0.5">
                  Centang kategori yang dibutuhkan (termasuk kategori baru dari
                  Master Pekerjaan) lalu tentukan target hari dan tanggal
                  mulainya.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allKategoriItems.map((item) => {
                const IconComponent = item.icon;
                const isMissing = missingDates.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`border p-4 rounded-2xl bg-white transition-all space-y-3 shadow-xs ${
                      isMissing
                        ? "border-rose-400 ring-2 ring-rose-500/20 bg-rose-50/20"
                        : "border-gray-200/80 hover:border-rose-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2 bg-rose-50 text-[#800020] rounded-xl border border-rose-100 shrink-0">
                          <IconComponent className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-gray-900 truncate">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-gray-400 font-medium truncate">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        name="pekerjaan"
                        value={item.id}
                        className="rounded-md text-[#800020] focus:ring-[#800020] h-4 w-4 border-gray-300 cursor-pointer shrink-0"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 mb-1">
                          Target (Days)
                        </label>
                        <input
                          type="number"
                          name={`target_hari_${item.id}`}
                          defaultValue={5}
                          min={1}
                          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs focus:ring-1 focus:ring-[#800020] outline-none bg-gray-50/50 font-medium text-gray-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 mb-1">
                          Mulai Tanggal
                        </label>
                        <input
                          id={`tanggal_mulai_${item.id}`}
                          type="date"
                          name={`tanggal_mulai_${item.id}`}
                          onChange={() => {
                            if (isMissing) {
                              setMissingDates((prev) =>
                                prev.filter((id) => id !== item.id),
                              );
                            }
                          }}
                          className={`w-full rounded-xl border px-2 py-2 text-[11px] outline-none font-medium text-gray-900 ${
                            isMissing
                              ? "border-rose-500 bg-rose-50/70 focus:ring-1 focus:ring-rose-500"
                              : "border-gray-200 bg-gray-50/50 focus:ring-1 focus:ring-[#800020]"
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION 3 */}
          <div className="space-y-5 pt-4">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100 text-[#800020]">
              <div className="p-2.5 bg-rose-50 rounded-2xl border border-rose-100 text-[#800020] shadow-xs">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-900">
                  Alokasi Tim Teknisi Lapangan
                </h2>
                <p className="text-xs text-gray-400 font-medium mt-0.5">
                  Pilih teknisi yang akan ditugaskan. Teknisi yang sudah punya
                  project aktif otomatis dikunci.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {renderTeknisiSelect(
                "teknisi_cages",
                "Teknisi Cages",
                teknisiCagesList,
              )}
              {renderTeknisiSelect(
                "teknisi_ventilasi",
                "Teknisi Ventilasi",
                teknisiVentilasiList,
              )}
              {renderTeknisiSelect(
                "teknisi_electrical",
                "Teknisi Electrical",
                teknisiElectricalList,
              )}
            </div>
          </div>

          {/* SECTION 4 */}
          <div className="space-y-5 pt-4">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100 text-[#800020]">
              <div className="p-2.5 bg-rose-50 rounded-2xl border border-rose-100 text-[#800020] shadow-xs">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-900">
                  Drawing Project
                </h2>
                <p className="text-xs text-gray-400 font-medium mt-0.5">
                  Upload file drawing project dalam format PDF (opsional).
                </p>
              </div>
            </div>

            <div className="border-2 border-dashed border-gray-200 rounded-2xl p-6 text-center bg-gray-50/50 hover:bg-rose-50/20 hover:border-rose-300 transition-all cursor-pointer relative group">
              <input
                type="file"
                accept="application/pdf"
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <div className="flex flex-col items-center justify-center space-y-2.5">
                <div className="p-3 bg-white rounded-2xl shadow-xs border border-gray-200 text-[#800020] group-hover:scale-105 transition-transform">
                  <FileUp className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-gray-800">
                    Drag & drop file PDF di sini
                  </p>
                  <p className="text-[11px] text-gray-400 font-medium">
                    atau klik untuk memilih file
                  </p>
                </div>
                <span className="inline-block px-3 py-1 rounded-full bg-gray-200/60 text-gray-600 text-[10px] font-semibold">
                  Maks. ukuran 10 MB
                </span>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-100 flex items-center justify-end gap-3 lg:hidden">
            <Link
              href="/admin/project"
              className="px-5 py-2.5 rounded-2xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-xs"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#800020] to-[#500010] text-xs font-bold text-white shadow-md hover:opacity-95 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? "Menyimpan..." : "Simpan Project"}
            </button>
          </div>
        </div>

        {/* KOLOM KANAN */}
        <div className="space-y-6 lg:sticky lg:top-8">
          <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5 text-[#800020]">
              <div className="p-2 bg-rose-50 rounded-xl border border-rose-100">
                <Info className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-900">
                Informasi Penting
              </h3>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed font-medium">
              Semua kolom bertanda bintang merah (*) termasuk Link Grup WA dan
              tim teknisi wajib diisi. Teknisi yang sedang aktif di project lain
              akan dikunci otomatis.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 text-[#800020]">
              <div className="p-2 bg-rose-50 rounded-xl border border-rose-100">
                <FileText className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-900">
                Preview Project
              </h3>
            </div>
            <div className="border border-dashed border-gray-200 rounded-2xl p-6 text-center space-y-3 bg-gray-50/50">
              <div className="w-12 h-12 bg-white rounded-2xl shadow-xs border border-gray-200 flex items-center justify-center mx-auto text-gray-400">
                <Building2 className="h-6 w-6 text-gray-400" />
              </div>
              <p className="text-xs text-gray-400 font-medium leading-relaxed">
                Data project, modul kategori baru, dan target pengerjaan akan
                otomatis terhubung ke akun teknisi yang dipilih.
              </p>
            </div>
          </div>

          <div className="hidden lg:flex items-center justify-end gap-3 pt-2">
            <Link
              href="/admin/project"
              className="px-5 py-3 rounded-2xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors bg-white shadow-xs"
            >
              Batal
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#800020] to-[#500010] text-xs font-bold text-white shadow-md hover:opacity-95 transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? "Menyimpan..." : "Simpan Project"}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
