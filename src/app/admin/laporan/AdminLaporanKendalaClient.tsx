"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  Edit3,
  Save,
  X,
  RefreshCw,
  ChevronDown,
  Layers,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { updateKendalaStatus } from "./actions";
import SuccessModal from "@/components/SuccessModal";

interface LaporanItem {
  id: string;
  projectId?: string;
  tanggalLaporan: string;
  lokasi?: string | null;
  catatanKendala: string;
  status: string; // "OPEN" | "PROGRESS" | "RESOLVED"
  catatanAdmin?: string | null;
  project?: {
    id?: string;
    nama: string;
    lokasi?: string | null;
  } | null;
  teknisi?: {
    nama: string;
    username: string;
  } | null;
}

interface AdminLaporanKendalaClientProps {
  initialLaporanList?: LaporanItem[];
}

interface LocationGroup {
  key: string;
  locationLabel: string;
  projectNames: string[];
  items: LaporanItem[];
}

const STATUS_KENDALA_OPTIONS = [
  { value: "OPEN", label: "OPEN (Kendala Masuk)" },
  { value: "PROGRESS", label: "PROGRESS (Diproses)" },
  { value: "RESOLVED", label: "RESOLVED (Clear)" },
];

function getLocationLabel(item: LaporanItem): string {
  const projectLoc = item.project?.lokasi?.trim();
  if (projectLoc) return projectLoc;

  const itemLoc = item.lokasi?.trim();
  if (itemLoc) return `Lokasi Laporan: ${itemLoc}`;

  if (item.projectId) return `Project ID: ${item.projectId.slice(0, 8)}`;
  return "Tanpa Lokasi";
}

export default function AdminLaporanKendalaClient({
  initialLaporanList = [],
}: AdminLaporanKendalaClientProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState<string>("ALL");
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({});

  const [selectedKendala, setSelectedKendala] = useState<LaporanItem | null>(
    null,
  );
  const [editStatus, setEditStatus] = useState("OPEN");
  const [editCatatanAdmin, setEditCatatanAdmin] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const filteredList = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return initialLaporanList.filter((item) => {
      const locLabel = getLocationLabel(item);
      if (selectedLocation !== "ALL" && locLabel !== selectedLocation) {
        return false;
      }

      if (!q) return true;
      const namaProject = item.project?.nama?.toLowerCase() || "";
      const lokasiProject = locLabel.toLowerCase();
      const lokasiCatatan = item.lokasi?.toLowerCase() || "";
      const namaTeknisi = item.teknisi?.nama?.toLowerCase() || "";
      const catatan = item.catatanKendala.toLowerCase();

      return (
        namaProject.includes(q) ||
        lokasiProject.includes(q) ||
        lokasiCatatan.includes(q) ||
        namaTeknisi.includes(q) ||
        catatan.includes(q)
      );
    });
  }, [initialLaporanList, searchQuery, selectedLocation]);

  const groupedByLocation = useMemo<LocationGroup[]>(() => {
    const map = new Map<string, LocationGroup>();

    for (const item of filteredList) {
      const locLabel = getLocationLabel(item);
      const key = locLabel.toLowerCase();

      if (!map.has(key)) {
        map.set(key, {
          key,
          locationLabel: locLabel,
          projectNames: [],
          items: [],
        });
      }

      const group = map.get(key)!;
      group.items.push(item);

      const projName = item.project?.nama?.trim();
      if (projName && !group.projectNames.includes(projName)) {
        group.projectNames.push(projName);
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      a.locationLabel.localeCompare(b.locationLabel, "id"),
    );
  }, [filteredList]);

  const locationOptions = useMemo(() => {
    const set = new Set<string>();
    for (const item of initialLaporanList) {
      set.add(getLocationLabel(item));
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
  }, [initialLaporanList]);

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleUpdateStatus = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedKendala) return;

    setIsUpdating(true);
    try {
      const formData = new FormData();
      formData.append("id", selectedKendala.id);
      formData.append("status", editStatus);
      formData.append("catatanAdmin", editCatatanAdmin);

      const res = await updateKendalaStatus(formData);
      if (res && res.success === false) {
        alert(res.error || "Gagal memperbarui status kendala.");
      } else {
        setSelectedKendala(null);
        setSuccessMessage("Status kendala lapangan berhasil diperbarui!");
        setShowSuccessModal(true);
        router.refresh();
      }
    } catch {
      alert("Terjadi kesalahan sistem saat memperbarui status.");
    } finally {
      setIsUpdating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "RESOLVED":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "PROGRESS":
        return "bg-sky-50 text-sky-700 border-sky-200";
      default:
        return "bg-amber-50 text-amber-700 border-amber-200";
    }
  };

  const formatStatusLabel = (status: string) => {
    switch (status) {
      case "RESOLVED":
        return "Clear / Resolved";
      case "PROGRESS":
        return "Diproses";
      default:
        return "Kendala Masuk (Open)";
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 pb-12 font-sans max-w-7xl mx-auto px-3 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-6 sm:p-8 text-white shadow-xl border border-rose-950/20">
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="rounded-2xl bg-white/10 p-3 sm:p-3.5 backdrop-blur-md border border-white/10 shadow-2xs shrink-0">
              <AlertTriangle className="h-6 w-6 sm:h-7 sm:w-7 text-rose-200" />
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-rose-200 backdrop-blur-md border border-white/10 shadow-2xs">
                Manajemen Kendala
              </span>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                Laporan Kendala Lapangan
              </h1>
              <p className="text-xs sm:text-sm text-rose-100/80 max-w-xl font-medium leading-relaxed">
                Pantau, kelola, dan perbarui status alur kendala teknisi yang
                dikelompokkan per lokasi project.
              </p>
            </div>
          </div>

          <div className="bg-black/20 backdrop-blur-md border border-white/15 px-4 py-3 rounded-2xl text-xs font-extrabold text-rose-100 shrink-0 space-y-0.5 text-right">
            <div>
              Total Laporan:{" "}
              <span className="font-mono text-white">
                {initialLaporanList.length} Item
              </span>
            </div>
            <div className="text-[11px] text-rose-200/80 font-semibold">
              {locationOptions.length} Lokasi Project
            </div>
          </div>
        </div>
        <div className="absolute -right-12 -bottom-12 h-48 w-48 rounded-full bg-rose-500/10 blur-3xl pointer-events-none"></div>
      </div>

      {/* FILTER LOKASI & PENCARIAN */}
      <div className="bg-white p-4 sm:p-6 rounded-3xl border border-gray-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#800020]" />
              Daftar Laporan Kendala per Lokasi Project
            </h2>
            <p className="text-xs text-gray-500">
              Menampilkan {filteredList.length} dari {initialLaporanList.length}{" "}
              laporan pada {groupedByLocation.length} grup lokasi.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kendala, lokasi, atau project..."
              className="w-full bg-gray-50 text-xs text-gray-800 px-4 py-2.5 pl-10 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition font-medium"
            />
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => setSelectedLocation("ALL")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
              selectedLocation === "ALL"
                ? "bg-[#800020] text-white border-[#800020]"
                : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-rose-50 hover:text-[#800020]"
            }`}
          >
            Semua Lokasi ({initialLaporanList.length})
          </button>
          {locationOptions.map((loc) => {
            const count = initialLaporanList.filter(
              (item) => getLocationLabel(item) === loc,
            ).length;
            const active = selectedLocation === loc;
            return (
              <button
                key={loc}
                type="button"
                onClick={() => setSelectedLocation(loc)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  active
                    ? "bg-[#800020] text-white border-[#800020]"
                    : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-rose-50 hover:text-[#800020]"
                }`}
              >
                <MapPin className="h-3 w-3" />
                {loc} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* GRUP PER LOKASI PROJECT */}
      {groupedByLocation.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-200/80 shadow-xs p-12 text-center text-xs text-gray-400 italic font-medium">
          Belum ada laporan kendala saat ini atau pencarian tidak ditemukan.
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByLocation.map((group) => {
            const isCollapsed = !!collapsedGroups[group.key];
            return (
              <section
                key={group.key}
                className="bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  className="w-full px-5 sm:px-7 py-4 sm:py-5 bg-rose-50/40 hover:bg-rose-50/80 border-b border-gray-100 flex items-center justify-between gap-4 text-left transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2.5 rounded-2xl bg-[#800020] text-white shadow-2xs shrink-0">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-black text-gray-900 truncate">
                        {group.locationLabel}
                      </h3>
                      <p className="text-[11px] text-gray-500 font-medium truncate">
                        {group.projectNames.length > 0
                          ? `Project: ${group.projectNames.join(", ")}`
                          : "Relasi project belum terhubung / tidak tercatat"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="px-3 py-1 rounded-xl bg-white text-[#800020] border border-rose-200 text-xs font-black">
                      {group.items.length} Laporan
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-gray-500 transition-transform ${
                        isCollapsed ? "-rotate-90" : ""
                      }`}
                    />
                  </div>
                </button>

                {!isCollapsed && (
                  <div className="p-4 sm:p-6">
                    {/* DESKTOP TABLE */}
                    <div className="hidden lg:block overflow-x-auto rounded-2xl border border-gray-100">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-gray-50/70 border-b border-gray-100 text-gray-400 uppercase tracking-wider font-bold text-[11px]">
                            <th className="py-3.5 px-4 w-12 text-center">No</th>
                            <th className="py-3.5 px-4">Project & Titik</th>
                            <th className="py-3.5 px-4">Teknisi Pelapor</th>
                            <th className="py-3.5 px-4">Catatan Kendala</th>
                            <th className="py-3.5 px-4">Tanggal</th>
                            <th className="py-3.5 px-4 text-center">
                              Status Alur
                            </th>
                            <th className="py-3.5 px-4 text-center">
                              Aksi / Ubah Status
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {group.items.map((item, index) => {
                            const badgeStatus = getStatusBadge(item.status);
                            return (
                              <tr
                                key={item.id}
                                className="hover:bg-gray-50/80 transition-colors align-top"
                              >
                                <td className="py-4 px-4 text-center font-bold text-gray-400">
                                  {index + 1}
                                </td>
                                <td className="py-4 px-4">
                                  <p className="font-bold text-gray-900 text-sm">
                                    {item.project?.nama || "Tanpa Nama Project"}
                                  </p>
                                  <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-500 mt-1 font-medium">
                                    <MapPin className="h-3.5 w-3.5 text-rose-600" />
                                    {item.lokasi || item.project?.lokasi || "-"}
                                  </span>
                                </td>
                                <td className="py-4 px-4">
                                  <p className="font-bold text-gray-800">
                                    {item.teknisi?.nama || "-"}
                                  </p>
                                  <p className="text-[11px] text-gray-400 font-medium">
                                    @{item.teknisi?.username || "-"}
                                  </p>
                                </td>
                                <td className="py-4 px-4 max-w-xs">
                                  <p className="text-gray-700 whitespace-pre-line font-medium leading-relaxed">
                                    {item.catatanKendala}
                                  </p>
                                  {item.catatanAdmin && (
                                    <p className="text-[11px] text-[#800020] mt-1 bg-rose-50 p-2 rounded-xl border border-rose-100">
                                      <strong>Tanggapan Admin:</strong>{" "}
                                      {item.catatanAdmin}
                                    </p>
                                  )}
                                </td>
                                <td className="py-4 px-4 text-gray-500 font-medium">
                                  {new Date(
                                    item.tanggalLaporan,
                                  ).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </td>
                                <td className="py-4 px-4 text-center">
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black border shadow-2xs ${badgeStatus}`}
                                  >
                                    {item.status === "RESOLVED" ? (
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                    ) : (
                                      <Clock className="h-3.5 w-3.5" />
                                    )}
                                    {formatStatusLabel(item.status)}
                                  </span>
                                </td>
                                <td className="py-4 px-4 text-center">
                                  <button
                                    onClick={() => {
                                      setSelectedKendala(item);
                                      setEditStatus(item.status || "OPEN");
                                      setEditCatatanAdmin(
                                        item.catatanAdmin || "",
                                      );
                                    }}
                                    className="px-3.5 py-2 bg-white hover:bg-[#800020] hover:text-white text-gray-700 border border-gray-200 hover:border-[#800020] rounded-xl text-xs font-black transition shadow-2xs cursor-pointer inline-flex items-center gap-1.5"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" /> Ubah
                                    Status
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* MOBILE CARDS */}
                    <div className="block lg:hidden space-y-4">
                      {group.items.map((item, index) => {
                        const badgeStatus = getStatusBadge(item.status);
                        return (
                          <div
                            key={item.id}
                            className="bg-white rounded-2xl border border-gray-200/80 p-4 shadow-xs space-y-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <span className="text-[10px] font-bold text-gray-400">
                                  #{index + 1} &bull;{" "}
                                  {new Date(
                                    item.tanggalLaporan,
                                  ).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </span>
                                <h4 className="font-bold text-gray-900 text-sm mt-0.5">
                                  {item.project?.nama || "Tanpa Nama Project"}
                                </h4>
                                <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5 font-medium">
                                  <MapPin className="w-3 h-3 text-rose-600 shrink-0" />
                                  {item.lokasi || item.project?.lokasi || "-"}
                                </p>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black border shadow-2xs shrink-0 ${badgeStatus}`}
                              >
                                {formatStatusLabel(item.status)}
                              </span>
                            </div>

                            <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 text-xs space-y-1">
                              <p className="text-[10px] text-gray-400 font-bold uppercase">
                                Pelapor:{" "}
                                <span className="text-gray-700 font-semibold">
                                  {item.teknisi?.nama || "-"} (@
                                  {item.teknisi?.username || "-"})
                                </span>
                              </p>
                              <p className="text-gray-700 whitespace-pre-line font-medium leading-relaxed mt-1">
                                {item.catatanKendala}
                              </p>
                              {item.catatanAdmin && (
                                <p className="text-[11px] text-[#800020] mt-2 pt-2 border-t border-gray-200/60">
                                  <strong>Tanggapan Admin:</strong>{" "}
                                  {item.catatanAdmin}
                                </p>
                              )}
                            </div>

                            <div className="pt-1 flex justify-end">
                              <button
                                onClick={() => {
                                  setSelectedKendala(item);
                                  setEditStatus(item.status || "OPEN");
                                  setEditCatatanAdmin(item.catatanAdmin || "");
                                }}
                                className="w-full sm:w-auto px-4 py-2 bg-white hover:bg-[#800020] hover:text-white text-gray-700 border border-gray-200 hover:border-[#800020] rounded-xl text-xs font-black transition shadow-2xs cursor-pointer inline-flex items-center justify-center gap-1.5"
                              >
                                <Edit3 className="w-3.5 h-3.5" /> Ubah Status
                                Kendala
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* MODAL UBAH STATUS */}
      {selectedKendala && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-gray-100 w-full max-w-lg rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative my-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-rose-50 text-[#800020] rounded-xl border border-rose-100 shadow-2xs">
                  <RefreshCw className="w-4 h-4" />
                </span>
                <h3 className="text-xs font-black uppercase tracking-wider text-gray-900">
                  Ubah Status & Tanggapan Kendala
                </h3>
              </div>
              <button
                onClick={() => setSelectedKendala(null)}
                className="p-2 text-gray-400 hover:text-gray-700 rounded-xl bg-gray-50 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateStatus} className="space-y-4 text-xs">
              <div className="bg-gray-50/70 p-4 rounded-2xl border border-gray-100 space-y-2">
                <div>
                  <span className="text-gray-400 font-semibold block">
                    Project
                  </span>
                  <strong className="text-gray-900 font-black text-sm">
                    {selectedKendala.project?.nama || "Tanpa Nama Project"}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-400 font-semibold block">
                    Kendala Dilaporkan
                  </span>
                  <p className="text-gray-800 font-medium mt-0.5">
                    {selectedKendala.catatanKendala}
                  </p>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1.5">
                  Pilih Status Alur Kendala *
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  required
                  className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition font-bold cursor-pointer"
                >
                  {STATUS_KENDALA_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-gray-400 mt-1">
                  Alur:{" "}
                  <code className="text-amber-600 font-bold">
                    OPEN (Kendala Masuk)
                  </code>{" "}
                  →{" "}
                  <code className="text-sky-600 font-bold">
                    PROGRESS (Diproses)
                  </code>{" "}
                  →{" "}
                  <code className="text-emerald-600 font-bold">
                    RESOLVED (Clear)
                  </code>
                </p>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1.5">
                  Catatan / Tanggapan Admin (Opsional)
                </label>
                <textarea
                  value={editCatatanAdmin}
                  onChange={(e) => setEditCatatanAdmin(e.target.value)}
                  rows={3}
                  placeholder="Tuliskan solusi, instruksi perbaikan, atau tanggapan untuk teknisi lapangan..."
                  className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition font-medium"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedKendala(null)}
                  className="w-1/2 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-2xl text-xs font-black transition cursor-pointer shadow-2xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  style={{ backgroundColor: "#800020" }}
                  className="w-1/2 py-3 hover:opacity-95 text-white font-black rounded-2xl text-xs transition flex items-center justify-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {isUpdating ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <SuccessModal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title="Berhasil Diperbarui"
        message={successMessage}
        buttonText="Oke, Mengerti"
      />
    </div>
  );
}
