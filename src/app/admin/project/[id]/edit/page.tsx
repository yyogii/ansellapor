import { db } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  Users,
  Building2,
  Wrench,
  Fan,
  Zap,
  AlertCircle,
} from "lucide-react";

interface EditPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EditProjectPage({ params }: EditPageProps) {
  const { id } = await params;

  // 1. Ambil data project beserta relasinya dari database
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

  // Ambil daftar teknisi dari tabel user beserta informasi penugasan project aktif lainnya
  let allTeknisi: Array<{
    id: string;
    nama?: string;
    divisi?: string;
    activeProjects?: Array<{
      projectId: string;
      project: { id: string; nama: string };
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
              select: { id: true, nama: true },
            },
          },
        });

        return {
          id: u.id,
          nama: u.nama,
          divisi: (u as any).divisi || (u as any).spesialisasi, // Perbaikan error TypeScript
          activeProjects: assignments,
        };
      }),
    );

    allTeknisi = teknisiWithProjects;
  } catch (err) {
    console.log("Gagal mengambil data teknisi:", err);
  }

  // 2. Server Action untuk menyimpan perubahan data edit
  async function updateProjectAction(formData: FormData) {
    "use server";

    const nama = formData.get("nama") as string;
    const quotationNumber = formData.get("quotationNumber") as string;
    const lokasi = formData.get("lokasi") as string;
    const lokasiDetail = formData.get("lokasiDetail") as string;
    const status = formData.get("status") as string;
    const targetHari = parseInt(formData.get("targetHari") as string) || 1;
    const tipe = formData.get("tipe") as string;
    const qty = (formData.get("qty") as string) || "1";
    const drawingPdfUrl = formData.get("drawingPdfUrl") as string;
    const mplkPdfUrl = formData.get("mplkPdfUrl") as string;
    const keterangan = formData.get("keterangan") as string;

    const divisions = ["CAGES", "VENTILASI", "ELECTRICAL"];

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

      try {
        // @ts-ignore
        if (tx.projectTechnician) {
          // @ts-ignore
          await tx.projectTechnician.deleteMany({ where: { projectId: id } });

          for (const div of divisions) {
            for (const tech of allTeknisi) {
              const isChecked = formData.get(`tech_${div}_${tech.id}`) === "on";
              if (isChecked) {
                // @ts-ignore
                await tx.projectTechnician.create({
                  data: {
                    projectId: id,
                    teknisiId: tech.id,
                    divisi: div as any,
                  },
                });
              }
            }
          }
        }
      } catch (err) {
        console.log("Error updating projectTechnician:", err);
      }
    });

    redirect(`/admin/project/${id}`);
  }

  // Konfigurasi tampilan untuk masing-masing divisi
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
            Perbarui informasi utama, tim teknisi, serta target pekerjaan
            project.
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
                className="..."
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
            Teknisi disaring secara spesifik sesuai dengan divisinya
            masing-masing.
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
                    {/* Header Kartu Divisi */}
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

                    {/* Daftar Teknisi Spesifik Divisi Ini */}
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
                          {/* Teknisi Available */}
                          {availableTechnicians.length > 0 && (
                            <div className="space-y-2.5">
                              {availableTechnicians.map((tech) => {
                                const isAssignedToThisDiv =
                                  project.teknisiList?.some(
                                    (t: {
                                      teknisiId: string;
                                      divisi: string;
                                    }) =>
                                      t.teknisiId === tech.id &&
                                      t.divisi === div.key,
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

                          {/* Teknisi Sibuk di Project Lain */}
                          {busyTechnicians.length > 0 && (
                            <div className="pt-3 border-t border-gray-100 space-y-2.5">
                              <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                                <AlertCircle className="h-3 w-3 text-amber-500" />{" "}
                                Sibuk di Project Lain
                              </div>

                              <div className="space-y-2">
                                {busyTechnicians.map((tech) => (
                                  <div
                                    key={tech.id}
                                    className="p-3 rounded-2xl bg-amber-50/40 border border-amber-100 space-y-1.5 opacity-80"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-bold text-gray-800">
                                        {tech.nama || "Teknisi"}
                                      </span>
                                      <span className="text-[9px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">
                                        Sibuk
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-amber-900/70 font-medium">
                                      Project:{" "}
                                      <span className="font-bold">
                                        {tech.activeProjects
                                          ?.map((p) => p.project.nama)
                                          .join(", ")}
                                      </span>
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Footer Kartu Divisi */}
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
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-xs font-extrabold text-white bg-[#800020] hover:bg-rose-950 transition-all shadow-md"
          >
            <Save className="h-4 w-4" /> Simpan Perubahan
          </button>
        </div>
      </form>
    </div>
  );
}
