import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  ArrowLeft,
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
} from "lucide-react";

function isValidWhatsAppUrl(url: string): boolean {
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

async function createProjectAction(formData: FormData) {
  "use server";

  const nama = ((formData.get("nama") as string | null) ?? "").trim();
  const lokasi = ((formData.get("lokasi") as string | null) ?? "").trim();
  const lokasiDetail = (
    (formData.get("lokasiDetail") as string | null) ?? ""
  ).trim();
  const tipe = ((formData.get("tipe") as string | null) ?? "").trim();
  const keterangan = (
    (formData.get("keterangan") as string | null) ?? ""
  ).trim();
  const qtyStr = ((formData.get("qty") as string | null) ?? "").trim();
  const quotationNumber = (
    (formData.get("quotationNumber") as string | null) ?? ""
  ).trim();
  const targetSelesaiStr = (
    (formData.get("targetSelesai") as string | null) ?? ""
  ).trim();
  const whatsappGroupUrlRaw = (
    (formData.get("whatsappGroupUrl") as string | null) ?? ""
  ).trim();
  const whatsappGroupUrl =
    whatsappGroupUrlRaw.length > 0 ? whatsappGroupUrlRaw : null;

  if (
    !nama ||
    !lokasi ||
    !quotationNumber ||
    !targetSelesaiStr ||
    !tipe ||
    !qtyStr
  ) {
    redirect(
      "/admin/project/tambah?error=" +
        encodeURIComponent(
          "Field wajib (Nama, Lokasi, Quotation, Target, Tipe Project, Kuantitas) harus diisi!",
        ),
    );
  }

  if (whatsappGroupUrl && !isValidWhatsAppUrl(whatsappGroupUrl)) {
    redirect(
      "/admin/project/tambah?error=" +
        encodeURIComponent(
          "Link Grup WhatsApp harus berupa URL https://chat.whatsapp.com/, https://whatsapp.com/, atau https://wa.me/",
        ),
    );
  }

  const qty = qtyStr;

  // Hitung selisih hari global project
  const targetDate = new Date(targetSelesaiStr);
  const today = new Date();
  const diffTime = Math.abs(targetDate.getTime() - today.getTime());
  const targetHariGlobal = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;

  // Simpan Project ke Database
  const newProject = await db.project.create({
    data: {
      nama,
      lokasi,
      lokasiDetail,
      tipe,
      keterangan,
      qty,
      quotationNumber,
      targetHari: targetHariGlobal,
      status: "Aktif",
      whatsappGroupUrl,
    },
  });

  // Tangkap Pilihan Kategori Pekerjaan beserta Target Hari & Tanggal Mulai Masing-masing
  const selectedKategoriList = formData.getAll("pekerjaan") as string[];

  if (selectedKategoriList.length > 0) {
    for (const item of selectedKategoriList) {
      const targetHariPekerjaanStr = formData.get(
        `target_hari_${item}`,
      ) as string;
      const tanggalMulaiPekerjaan = formData.get(
        `tanggal_mulai_${item}`,
      ) as string;

      const targetHariPekerjaan = parseInt(targetHariPekerjaanStr, 10) || 1;
      const tanggalMulai = tanggalMulaiPekerjaan
        ? new Date(tanggalMulaiPekerjaan)
        : null;

      let globalTasks: any[] = [];

      if (item === "CAGES") {
        globalTasks = await db.masterPekerjaanGlobal.findMany({
          where: { kategori: "CAGES" },
        });
      } else if (item === "ELECTRICAL") {
        globalTasks = await db.masterPekerjaanGlobal.findMany({
          where: { kategori: "ELECTRICAL" },
        });
      } else if (item.startsWith("VENTILASI_")) {
        const subKatKey = item.replace("VENTILASI_", "");
        let dbSubKat = "";
        if (subKatKey === "KIPAS") dbSubKat = "Kipas";
        else if (subKatKey === "COOLINGPAD") dbSubKat = "Cooling Pad";
        else if (subKatKey === "CURTAIN") dbSubKat = "Curtain";
        else if (subKatKey === "DEFLECTOR") dbSubKat = "Deflector";

        globalTasks = await db.masterPekerjaanGlobal.findMany({
          where: {
            kategori: "VENTILASI",
            subKategori: { contains: dbSubKat, mode: "insensitive" },
          },
        });
      }

      // Simpan tugas ke MasterPekerjaanProject
      if (globalTasks.length > 0) {
        const projectTasksData = globalTasks.map((task) => ({
          projectId: newProject.id,
          kategori: task.kategori,
          subKategori: task.subKategori,
          namaTugas: task.namaTugas,
          targetHari: targetHariPekerjaan,
          tanggalMulai: tanggalMulai,
        }));

        await db.masterPekerjaanProject.createMany({
          data: projectTasksData,
        });
      }
    }
  }

  // Tangkap Penugasan Teknisi & Cegah Duplikasi
  const teknisiCages = formData.getAll("teknisi_cages") as string[];
  const teknisiVentilasi = formData.getAll("teknisi_ventilasi") as string[];
  const teknisiElectrical = formData.getAll("teknisi_electrical") as string[];

  const allAssignedIds = new Set<string>();

  const assignTechnician = async (
    teknisiIds: string[],
    divisi: "CAGES" | "VENTILASI" | "ELECTRICAL",
    maxLimit: number,
  ) => {
    const limitedIds = teknisiIds.slice(0, maxLimit);
    for (const teknisiId of limitedIds) {
      if (teknisiId && !allAssignedIds.has(teknisiId)) {
        allAssignedIds.add(teknisiId);
        await db.projectTechnician.create({
          data: {
            projectId: newProject.id,
            teknisiId,
            divisi,
          },
        });
      }
    }
  };

  await assignTechnician(teknisiCages, "CAGES", 3);
  await assignTechnician(teknisiVentilasi, "VENTILASI", 2);
  await assignTechnician(teknisiElectrical, "ELECTRICAL", 2);

  // Redirect dengan membawa parameter sukses pop-up
  redirect(
    "/admin/project?success=" +
      encodeURIComponent("Project baru berhasil didaftarkan!"),
  );
}

export default async function TambahProjectPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const errorMessage = resolvedSearchParams?.error;

  const teknisiList = await db.user.findMany({
    where: { role: "TEKNISI" },
    select: { id: true, nama: true, divisi: true },
  });

  const teknisiCagesList = teknisiList.filter((t) => t.divisi === "CAGES");
  const teknisiVentilasiList = teknisiList.filter(
    (t) => t.divisi === "VENTILASI",
  );
  const teknisiElectricalList = teknisiList.filter(
    (t) => t.divisi === "ELECTRICAL",
  );

  const tipeProjectOptions = [
    "Layer A Open",
    "Layer A Closed",
    "Layer H Closed",
    "Pullet H Closed",
    "Broiler Cages H Closed",
    "Broiler Flooring",
    "United Ivory",
    "Egg Grader",
    "Compost Turner",
    "Compost Tank 120",
    "Feedmill",
    "Optibreaker",
  ];

  const kuantitasOptions = [
    "1R 3T",
    "1R 5T",
    "1R 6T",
    "2R 3T",
    "2R 4T",
    "2R 6T",
    "3R 3T",
    "3R 4T",
    "3R 5T",
    "4R 4T",
    "4R 5T",
    "1H 2F",
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12 font-sans">
      {/* ================= HEADER BANNER MODERN (MAROON) ================= */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-8 text-white shadow-xl border border-rose-950/25">
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <Link
              href="/admin/project"
              className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 transition-all text-white backdrop-blur-md shadow-xs"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-2 rounded-full bg-rose-950/60 px-3.5 py-1 text-xs font-semibold text-rose-300 backdrop-blur-md border border-rose-900/50 shadow-xs">
                Formulir Data Baru
              </span>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-white">
                Tambah Project Baru
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl font-medium leading-relaxed">
                Pendaftaran project baru, sub-pekerjaan spesifik, target waktu
                pengerjaan, dan alokasi tim teknisi lapangan.
              </p>
            </div>
          </div>
        </div>
        <div className="absolute -right-12 -bottom-12 h-48 w-48 rounded-full bg-rose-500/10 blur-3xl pointer-events-none"></div>
      </div>

      {/* ================= ALERT ERROR VALIDASI ================= */}
      {errorMessage && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-xs sm:text-sm font-semibold text-[#800020] shadow-xs">
          {errorMessage}
        </div>
      )}

      {/* ================= LAYOUT UTAMA & FORM PEMBUNGKUS ================= */}
      <form
        action={createProjectAction}
        className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start"
      >
        {/* KOLOM KIRI (FORM UTAMA) */}
        <div className="lg:col-span-2 space-y-8 bg-white p-6 sm:p-8 rounded-3xl border border-gray-200/80 shadow-xs">
          {/* SECTION 1: Informasi Dasar Project */}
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
                  required
                  placeholder="Contoh: Kandang Ayam Modern A"
                  className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 bg-gray-50/50 hover:bg-white font-medium text-gray-900"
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
                    required
                    placeholder="Contoh: QT-2026-001"
                    className="w-full rounded-2xl border border-gray-200 pl-4 pr-10 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 bg-gray-50/50 hover:bg-white font-medium text-gray-900"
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
                    required
                    placeholder="Contoh: Payakumbuh, Sumatera Barat"
                    className="w-full rounded-2xl border border-gray-200 pl-4 pr-10 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 bg-gray-50/50 hover:bg-white font-medium text-gray-900"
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
                  required
                  className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all text-gray-900 bg-gray-50/50 hover:bg-white font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Tipe Project <span className="text-[#800020]">*</span>
                </label>
                <select
                  name="tipe"
                  required
                  defaultValue=""
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 hover:bg-white px-4 py-3 text-xs sm:text-sm text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                >
                  <option value="" disabled className="text-gray-400">
                    Pilih tipe project
                  </option>
                  {tipeProjectOptions.map((opt) => (
                    <option key={opt} value={opt} className="text-gray-900">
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
                  required
                  defaultValue=""
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 hover:bg-white px-4 py-3 text-xs sm:text-sm text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                >
                  <option value="" disabled className="text-gray-400">
                    Pilih kuantitas
                  </option>
                  {kuantitasOptions.map((opt) => (
                    <option key={opt} value={opt} className="text-gray-900">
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
                  placeholder="Contoh: Jl. Melati No. 12, Kelurahan..."
                  className="w-full rounded-2xl border border-gray-200 pl-4 pr-10 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 bg-gray-50/50 hover:bg-white font-medium text-gray-900"
                />
                <MapPin className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Keterangan / Catatan Project
              </label>
              <textarea
                name="keterangan"
                rows={3}
                placeholder="Jelaskan detail project, kebutuhan khusus, atau catatan penting lainnya..."
                className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all resize-none placeholder:text-gray-400 bg-gray-50/50 hover:bg-white font-medium text-gray-900"
              ></textarea>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Link Grup WhatsApp Project{" "}
                <span className="text-gray-400 font-medium">(Opsional)</span>
              </label>
              <div className="relative">
                <input
                  type="url"
                  name="whatsappGroupUrl"
                  placeholder="https://chat.whatsapp.com/..."
                  className="w-full rounded-2xl border border-gray-200 pl-4 pr-10 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 bg-gray-50/50 hover:bg-white font-medium text-gray-900"
                />
                <MessageSquare className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* SECTION 2: Pemilihan Kategori Pekerjaan + Target Hari & Tanggal Mulai */}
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
                  Centang kategori yang dibutuhkan lalu tentukan target hari
                  pengerjaan dan tanggal mulainya untuk dashboard teknisi.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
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
              ].map((item) => {
                const IconComponent = item.icon;
                return (
                  <div
                    key={item.id}
                    className="border border-gray-200/80 p-4 rounded-2xl bg-white hover:border-rose-300 transition-all space-y-3 shadow-xs"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-rose-50 text-[#800020] rounded-xl border border-rose-100">
                          <IconComponent className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-900">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-gray-400 font-medium">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        name="pekerjaan"
                        value={item.id}
                        className="rounded-md text-[#800020] focus:ring-[#800020] h-4 w-4 border-gray-300 cursor-pointer"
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
                          placeholder="Cth: 5"
                          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs focus:ring-1 focus:ring-[#800020] outline-none bg-gray-50/50 font-medium text-gray-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-600 mb-1">
                          Mulai Tanggal
                        </label>
                        <input
                          type="date"
                          name={`tanggal_mulai_${item.id}`}
                          className="w-full rounded-xl border border-gray-200 px-2 py-2 text-[11px] focus:ring-1 focus:ring-[#800020] outline-none bg-gray-50/50 font-medium text-gray-900"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION 3: Alokasi Tim Teknisi Lapangan */}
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
                  Pilih teknisi yang akan ditugaskan untuk setiap kategori
                  pekerjaan.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-700">
                  Teknisi Cages <span className="text-[#800020]">*</span>
                </label>
                <select
                  name="teknisi_cages"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 hover:bg-white px-4 py-3 text-xs text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                >
                  <option value="" className="text-gray-400">
                    Pilih teknisi
                  </option>
                  {teknisiCagesList.map((t) => (
                    <option key={t.id} value={t.id} className="text-gray-900">
                      {t.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-700">
                  Teknisi Ventilasi <span className="text-[#800020]">*</span>
                </label>
                <select
                  name="teknisi_ventilasi"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 hover:bg-white px-4 py-3 text-xs text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                >
                  <option value="" className="text-gray-400">
                    Pilih teknisi
                  </option>
                  {teknisiVentilasiList.map((t) => (
                    <option key={t.id} value={t.id} className="text-gray-900">
                      {t.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-700">
                  Teknisi Electrical <span className="text-[#800020]">*</span>
                </label>
                <select
                  name="teknisi_electrical"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 hover:bg-white px-4 py-3 text-xs text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#800020] transition-all"
                >
                  <option value="" className="text-gray-400">
                    Pilih teknisi
                  </option>
                  {teknisiElectricalList.map((t) => (
                    <option key={t.id} value={t.id} className="text-gray-900">
                      {t.nama}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* SECTION 4: Drawing Project & Upload */}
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
                  Upload file drawing project dalam format PDF.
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

          {/* TOMBOL AKSI MOBILE */}
          <div className="pt-6 border-t border-gray-100 flex items-center justify-end gap-3 lg:hidden">
            <Link
              href="/admin/project"
              className="px-5 py-2.5 rounded-2xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-xs"
            >
              Batal
            </Link>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#800020] to-[#500010] text-xs font-bold text-white shadow-md hover:opacity-95 transition-all"
            >
              Simpan Project
            </button>
          </div>
        </div>

        {/* KOLOM KANAN (PANEL INFORMASI & PREVIEW) */}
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
              Pastikan seluruh kolom wajib bertanda bintang maroon (*) dan
              target hari/tanggal mulai setiap kategori diisi dengan benar agar
              dashboard teknisi menampilkan pengingat deadline secara akurat.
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
                Data project dan target pengerjaan spesifik akan otomatis
                terhubung ke akun masing-masing teknisi. Link grup WA (jika
                diisi) akan dipakai tombol kirim laporan harian.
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
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#800020] to-[#500010] text-xs font-bold text-white shadow-md hover:opacity-95 transition-all flex items-center gap-2"
            >
              Simpan Project
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
