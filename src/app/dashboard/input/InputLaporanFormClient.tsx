"use client";

import { useEffect, useMemo, useState } from "react";
import { submitLaporanHarian, type SubmitLaporanWaData } from "./actions";
import { buildWaLaporanText } from "@/lib/format-wa";
import {
  Clock,
  Users,
  Upload,
  AlertCircle,
  CheckCircle,
  ChevronDown,
  Lock,
  Sparkles,
  Copy,
  Check,
  ExternalLink,
  Share2,
  Image as ImageIcon,
  Trash2,
  X,
} from "lucide-react";

interface InputLaporanFormClientProps {
  selectedProjectId: string;
  formattedDefaultDate: string;
  progressPersen: number;
  tugasSelesaiCount: number;
  totalTugas: number;
  groupedPekerjaan: Record<string, { aktif: any[]; selesai: any[] }>;
  divisiName: string;
}

const MAX_PHOTOS_PER_REPORT = 8;
const MAX_DIMENSION = 1920;
const JPEG_QUALITY = 0.8;

async function compressImageFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  if (file.type === "image/gif" || file.type === "image/svg+xml") return file;

  // Jika file sudah <= 900 KB, tidak perlu dikompres ulang agar tidak turun kualitas
  if (file.size <= 900 * 1024) return file;

  try {
    let source: CanvasImageSource;
    let width = 0;
    let height = 0;
    let bitmap: ImageBitmap | null = null;

    if (typeof createImageBitmap === "function") {
      try {
        bitmap = await createImageBitmap(file, {
          imageOrientation: "from-image",
        } as ImageBitmapOptions);
      } catch {
        bitmap = await createImageBitmap(file);
      }
      source = bitmap;
      width = bitmap.width;
      height = bitmap.height;
    } else {
      const objectUrl = URL.createObjectURL(file);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = objectUrl;
        });
        source = img;
        width = img.naturalWidth || img.width;
        height = img.naturalHeight || img.height;
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    }

    if (!width || !height) {
      bitmap?.close();
      return file;
    }

    const longestSide = Math.max(width, height);
    const scale = longestSide > MAX_DIMENSION ? MAX_DIMENSION / longestSide : 1;

    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap?.close();
      return file;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
    bitmap?.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
    );

    if (!blob) return file;

    // Jika hasil kompresi justru lebih besar dari aslinya, pakai file asli
    if (blob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^/.]+$/, "") || "dokumentasi";
    return new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch {
    // Fallback aman: tetap kirim file asli jika canvas gagal di browser tertentu
    return file;
  }
}

export default function InputLaporanFormClient({
  selectedProjectId,
  formattedDefaultDate,
  progressPersen,
  tugasSelesaiCount,
  totalTugas,
  groupedPekerjaan,
  divisiName,
}: InputLaporanFormClientProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusLabel, setStatusLabel] = useState("Mengirim Laporan...");
  const [selectedPhotos, setSelectedPhotos] = useState<File[]>([]);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [waData, setWaData] = useState<SubmitLaporanWaData | null>(null);
  const [copiedWa, setCopiedWa] = useState(false);
  const [sharingPhotos, setSharingPhotos] = useState(false);
  const [tanggalLaporan, setTanggalLaporan] = useState(formattedDefaultDate);
  const [formResetKey, setFormResetKey] = useState(0);

  const photoPreviewUrls = useMemo(
    () => selectedPhotos.map((file) => URL.createObjectURL(file)),
    [selectedPhotos],
  );

  useEffect(() => {
    return () => {
      photoPreviewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [photoPreviewUrls]);

  // Saat pindah project dari switcher/dropdown, langsung reset state lokal tanpa loading screen
  useEffect(() => {
    setErrorMessage("");
    setSelectedPhotos([]);
    setShowSuccessModal(false);
    setWaData(null);
    setCopiedWa(false);
    setTanggalLaporan(formattedDefaultDate);
    setFormResetKey((prev) => prev + 1);
  }, [selectedProjectId, formattedDefaultDate]);

  function handleAddPhotos(filesList: FileList | null) {
    if (!filesList || filesList.length === 0) return;

    const incoming = Array.from(filesList).filter(
      (f) => f && f.type.startsWith("image/") && f.size > 0,
    );

    if (incoming.length === 0) {
      setErrorMessage("File lampiran harus berupa gambar.");
      return;
    }

    setSelectedPhotos((prev) => {
      const merged = [...prev];
      for (const file of incoming) {
        const isDuplicate = merged.some(
          (existing) =>
            existing.name === file.name &&
            existing.size === file.size &&
            existing.lastModified === file.lastModified,
        );
        if (!isDuplicate) {
          merged.push(file);
        }
      }

      if (merged.length > MAX_PHOTOS_PER_REPORT) {
        setErrorMessage(
          `Maksimal ${MAX_PHOTOS_PER_REPORT} foto per laporan. Kelebihan foto tidak ditambahkan.`,
        );
        return merged.slice(0, MAX_PHOTOS_PER_REPORT);
      }

      setErrorMessage("");
      return merged;
    });
  }

  function handleRemovePhoto(indexToRemove: number) {
    setSelectedPhotos((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  }

  const waTemplateText = useMemo(() => {
    if (!waData) return "";
    return buildWaLaporanText({
      divisi: waData.waPayload.divisi ?? divisiName,
      tanggalLaporan: waData.waPayload.tanggalLaporan,
      jumlahTenagaBantu: waData.waPayload.jumlahTenagaBantu,
      pekerjaan: waData.waPayload.pekerjaan,
    });
  }, [waData, divisiName]);

  const uploadedFotoUrls = useMemo(() => {
    const raw = waData?.fotoUrls ?? [];
    return raw.map((u) => u.trim()).filter(Boolean);
  }, [waData]);

  async function copyTextToClipboard(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
  }

  async function handleCopyAndOpenWa() {
    if (!waTemplateText) return;

    const textWithLinks =
      uploadedFotoUrls.length > 0
        ? `${waTemplateText}\n\nDokumentasi Foto:\n${uploadedFotoUrls
            .map((url, i) => `${i + 1}. ${url}`)
            .join("\n")}`
        : waTemplateText;

    await copyTextToClipboard(textWithLinks);

    setCopiedWa(true);
    setTimeout(() => setCopiedWa(false), 2500);

    if (waData?.whatsappGroupUrl) {
      window.open(waData.whatsappGroupUrl, "_blank", "noopener,noreferrer");
    }
  }

  async function handleSharePhotosNative() {
    if (uploadedFotoUrls.length === 0) return;
    if (typeof navigator === "undefined" || !("share" in navigator)) return;

    setSharingPhotos(true);
    try {
      const files: File[] = [];
      for (let i = 0; i < uploadedFotoUrls.length; i++) {
        const res = await fetch(uploadedFotoUrls[i]);
        const blob = await res.blob();
        const ext = blob.type.includes("png") ? "png" : "jpg";
        files.push(
          new File([blob], `dokumentasi-${i + 1}.${ext}`, {
            type: blob.type || "image/jpeg",
          }),
        );
      }

      const canShareFiles =
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files });

      if (canShareFiles) {
        await navigator.share({
          title: `Laporan ${waData?.projectNama ?? "Project"}`,
          text: waTemplateText || undefined,
          files,
        });
      }
    } catch {
      // Abaikan jika user membatalkan share sheet
    } finally {
      setSharingPhotos(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setStatusLabel("Menyiapkan laporan...");
    setErrorMessage("");
    setCopiedWa(false);

    const formEl = event.currentTarget;
    const formData = new FormData(formEl);
    formData.set("projectId", selectedProjectId || "");

    const rawFotos = selectedPhotos;

    if (rawFotos.length > MAX_PHOTOS_PER_REPORT) {
      setIsSubmitting(false);
      setErrorMessage(
        `Maksimal ${MAX_PHOTOS_PER_REPORT} foto per laporan. Silakan kurangi jumlah lampiran.`,
      );
      return;
    }

    formData.delete("fotoDokumentasi");

    if (rawFotos.length > 0) {
      setStatusLabel(`Mengompres ${rawFotos.length} foto...`);

      const compressedFiles = await Promise.all(
        rawFotos.map((file) => compressImageFile(file)),
      );

      for (const file of compressedFiles) {
        formData.append("fotoDokumentasi", file, file.name);
      }
    }

    setStatusLabel("Mengirim Laporan...");
    const result = await submitLaporanHarian(formData);

    setIsSubmitting(false);

    if (result.success) {
      setSelectedPhotos([]);
      setWaData({
        whatsappGroupUrl: result.whatsappGroupUrl ?? null,
        projectNama: result.projectNama ?? "Project",
        fotoUrls: result.fotoUrls ?? [],
        waPayload: result.waPayload ?? {
          divisi: divisiName,
          tanggalLaporan: (formData.get("tanggal") as string) || tanggalLaporan,
          jumlahTenagaBantu:
            parseInt((formData.get("jumlahHelper") as string) || "0", 10) || 0,
          pekerjaan: [],
        },
      });
      setShowSuccessModal(true);
    } else {
      setErrorMessage(result.error || "Terjadi kesalahan saat menyimpan.");
    }
  }

  const canUseNativeFileShare =
    typeof navigator !== "undefined" &&
    "share" in navigator &&
    uploadedFotoUrls.length > 0;

  return (
    <>
      {/* POP UP DENGAN MASKOT AYAM ADMIN + INTEGRASI WHATSAPP */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity duration-300 animate-fadeIn">
          <div className="bg-white rounded-[32px] p-6 sm:p-8 max-w-md w-full mx-4 text-center shadow-2xl border border-gray-100 transform transition-all duration-300 scale-100 animate-scaleUp relative overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-rose-100 rounded-full blur-2xl pointer-events-none" />

            <div className="w-28 h-28 mx-auto mb-3 relative drop-shadow-xl animate-bounce">
              <img
                src="/ayam-admin.png"
                alt="Maskot Ayam Admin"
                className="w-full h-full object-contain"
              />
            </div>

            <h3 className="text-xl font-black text-gray-900 tracking-tight">
              Laporan Berhasil Dikirim!
            </h3>

            <p className="text-xs sm:text-sm text-gray-600 mt-2 leading-relaxed font-semibold">
              &ldquo;Terima Kasih, Laporan pekerjaan anda telah kami terima,
              Stay Safe and Stay Healty. Semangatt!!&rdquo;
            </p>

            {/* PREVIEW TEMPLATE WA */}
            {waTemplateText && (
              <div className="mt-4 text-left space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    Template Grup WA ({waData?.projectNama})
                  </span>
                  {!waData?.whatsappGroupUrl && (
                    <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-semibold">
                      Link grup belum diisi
                    </span>
                  )}
                </div>
                <pre className="whitespace-pre-wrap rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 text-[11px] text-gray-800 font-sans leading-relaxed max-h-40 overflow-y-auto">
                  {waTemplateText}
                </pre>
              </div>
            )}

            {/* DAFTAR FOTO TERUPLOAD */}
            {uploadedFotoUrls.length > 0 && (
              <div className="mt-4 text-left space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-600 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#800020]" />
                  Dokumentasi Terupload ({uploadedFotoUrls.length} foto)
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {uploadedFotoUrls.map((url, idx) => (
                    <a
                      key={`${url}-${idx}`}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-xl overflow-hidden border border-gray-200 aspect-square bg-gray-100 hover:opacity-90 transition"
                    >
                      <img
                        src={url}
                        alt={`Dokumentasi ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={handleCopyAndOpenWa}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-2xl font-bold text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/25 transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
              >
                {copiedWa ? (
                  <Check className="w-4 h-4" />
                ) : waData?.whatsappGroupUrl ? (
                  <ExternalLink className="w-4 h-4" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>
                  {copiedWa
                    ? "Template & Link Tersalin!"
                    : waData?.whatsappGroupUrl
                      ? "Salin Template & Buka Grup WA"
                      : "Salin Template WA"}
                </span>
              </button>

              {canUseNativeFileShare && (
                <button
                  type="button"
                  disabled={sharingPhotos}
                  onClick={handleSharePhotosNative}
                  className="w-full bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Share2 className="w-4 h-4 text-emerald-700" />
                  <span>
                    {sharingPhotos
                      ? "Menyiapkan Foto..."
                      : "Share Foto (HP / Browser)"}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowSuccessModal(false);
                  window.location.href = "/dashboard/history";
                }}
                className="w-full bg-[#800020] hover:bg-[#6a001b] text-white py-3 rounded-2xl font-bold text-xs uppercase tracking-wider shadow-lg shadow-[#800020]/25 transition active:scale-95 cursor-pointer"
              >
                Lihat History Laporan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FORM UTAMA */}
      <form
        key={`${selectedProjectId}-${formResetKey}`}
        onSubmit={handleSubmit}
        className="space-y-6"
      >
        <input type="hidden" name="projectId" value={selectedProjectId || ""} />

        {/* PESAN WARNING JIKA DOUBLE DATE ATAU ERROR */}
        {errorMessage && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 px-5 py-4 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-3 shadow-sm animate-shake">
            <AlertCircle className="w-5 h-5 text-[#800020] shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Informasi Waktu & Tenaga Kerja */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-5 transition-all hover:shadow-md">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2 border-b border-gray-100 pb-3">
            <Clock className="w-4 h-4 text-[#800020]" /> Informasi Waktu &
            Tenaga Kerja
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Tanggal Laporan
              </label>
              <input
                type="date"
                name="tanggal"
                value={tanggalLaporan}
                onChange={(e) => setTanggalLaporan(e.target.value)}
                required
                max={new Date().toISOString().split("T")[0]}
                className="w-full bg-gray-50/50 border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-800 focus:bg-white focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Jam Kerja
              </label>
              <div className="flex items-center gap-3 bg-gray-50/80 border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-600 font-medium">
                <Clock className="w-4 h-4 text-gray-400 shrink-0" />
                <span>08:30 - 17:00 (Tetap)</span>
                <input type="hidden" name="jamKerja" value="8" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Jumlah Tenaga Bantu (Helper)
              </label>
              <div className="relative">
                <Users className="absolute left-4 top-3.5 w-4 h-4 text-gray-400" />
                <input
                  type="number"
                  name="jumlahHelper"
                  min="0"
                  placeholder="Masukkan jumlah orang"
                  className="w-full bg-gray-50/50 border border-gray-200 rounded-2xl pl-11 pr-4 py-3 text-sm text-gray-800 focus:bg-white focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Progress Keseluruhan Project Anda
              </label>
              <div className="bg-gradient-to-r from-red-50/50 to-orange-50/30 border border-red-100 rounded-2xl px-4 py-2.5 text-sm font-medium text-gray-700 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-white border-2 border-[#800020] flex items-center justify-center text-[10px] font-black text-[#800020] shadow-sm">
                    {progressPersen}%
                  </div>
                  <span className="text-xs font-semibold text-gray-800">
                    {tugasSelesaiCount} dari {totalTugas} pekerjaan selesai
                  </span>
                </div>
                <span className="text-[10px] bg-[#800020] text-white px-2.5 py-1 rounded-full font-bold flex items-center gap-1 shadow-sm">
                  <Sparkles className="w-2.5 h-2.5" /> Realtime
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Checklist Pekerjaan Teknisi */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4 transition-all hover:shadow-md">
          <div className="border-b border-gray-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-[#800020]" />
              1. Checklist Pekerjaan Teknisi (Divisi: {divisiName})
            </h2>
          </div>
          <p className="text-xs text-gray-500">
            Centang tugas dan pilih status penyelesaiannya untuk hari ini. Tugas
            yang sudah dilock tidak bisa diubah.
          </p>

          <div className="space-y-3 pt-2">
            {Object.keys(groupedPekerjaan).length > 0 ? (
              Object.entries(groupedPekerjaan).map(
                ([subKat, groupData]: [string, any], index) => {
                  const totalItemsInGroup =
                    groupData.aktif.length + groupData.selesai.length;
                  return (
                    <details
                      key={subKat}
                      className="group bg-gray-50/60 border border-gray-200/80 rounded-2xl overflow-hidden transition-all duration-200 open:bg-white open:shadow-sm open:border-gray-300"
                      open={index === 0}
                    >
                      <summary className="flex items-center justify-between p-4 sm:p-5 cursor-pointer font-bold text-xs text-gray-800 select-none hover:bg-gray-100/60 transition">
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-red-100 text-[#800020] flex items-center justify-center text-[10px] font-black">
                            {index + 1}
                          </span>
                          <span className="text-sm font-extrabold text-gray-900 tracking-tight">
                            {subKat}
                          </span>
                          <span className="text-[10px] text-gray-400 font-medium bg-gray-200/60 px-2 py-0.5 rounded-full">
                            {groupData.selesai.length}/{totalItemsInGroup}{" "}
                            selesai
                          </span>
                        </div>
                        <ChevronDown className="w-4 h-4 text-gray-400 group-open:rotate-180 transition-transform duration-200" />
                      </summary>

                      <div className="p-4 sm:p-5 bg-white border-t border-gray-100 space-y-2.5">
                        {groupData.aktif.map((item: any) => (
                          <div
                            key={item.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-gray-50/70 rounded-2xl border border-gray-200/60 hover:bg-gray-50 hover:border-gray-300 transition"
                          >
                            <div className="flex items-center gap-3 flex-1">
                              <input
                                type="checkbox"
                                name="pekerjaanIds"
                                value={item.id}
                                className="w-4 h-4 text-[#800020] rounded border-gray-300 focus:ring-[#800020] cursor-pointer"
                              />
                              <span className="text-xs font-bold text-gray-900 flex-1 leading-relaxed">
                                {item.namaTugas}
                              </span>
                            </div>
                            <div className="shrink-0 self-end sm:self-auto">
                              <select
                                name={`status_${item.id}`}
                                defaultValue="SEDANG_DIKERJAKAN"
                                className="text-[11px] bg-white border border-gray-200 rounded-xl px-3 py-1.5 font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] shadow-sm cursor-pointer"
                              >
                                <option value="SEDANG_DIKERJAKAN">
                                  Sedang Dikerjakan
                                </option>
                                <option value="SELESAI">Selesai</option>
                              </select>
                            </div>
                          </div>
                        ))}

                        {groupData.selesai.map((item: any) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-3.5 bg-emerald-50/50 rounded-2xl border border-emerald-200/60"
                          >
                            <div className="flex items-center gap-3 flex-1">
                              <div className="w-4 h-4 bg-emerald-600 text-white rounded flex items-center justify-center shrink-0 shadow-sm">
                                <CheckCircle className="w-3 h-3" />
                              </div>
                              <span className="text-xs font-semibold text-gray-500 line-through flex-1">
                                {item.namaTugas}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-100/70 px-3 py-1 rounded-xl text-[11px] font-bold shrink-0">
                              <Lock className="w-3 h-3" /> Sudah Dilock
                            </div>
                          </div>
                        ))}
                      </div>
                    </details>
                  );
                },
              )
            ) : (
              <div className="text-center py-10 text-gray-400 text-xs bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
                Belum ada data master pekerjaan untuk project dan divisi Anda di
                database.
              </div>
            )}
          </div>
        </div>

        {/* 2. Kendala Pekerjaan */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4 transition-all hover:shadow-md">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2 border-b border-gray-100 pb-3">
            <AlertCircle className="w-4 h-4 text-amber-500" /> 2. Kendala
            Pekerjaan
          </h2>
          <div>
            <textarea
              name="kendala"
              rows={3}
              placeholder="Tuliskan kendala yang dihadapi di lapangan jika ada..."
              className="w-full bg-gray-50/50 border border-gray-200 rounded-2xl p-4 text-sm text-gray-800 focus:bg-white focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition outline-none resize-none"
            ></textarea>
          </div>
        </div>

        {/* 3. Dokumentasi Foto Lapangan */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4 transition-all hover:shadow-md">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#800020]" /> 3. Dokumentasi Foto
              Lapangan (Hari Ini)
            </h2>
            <span className="text-[10px] font-bold bg-gray-100 text-gray-500 px-2.5 py-0.5 rounded-full">
              Opsional · Maks {MAX_PHOTOS_PER_REPORT} foto
            </span>
          </div>

          <div className="border-2 border-dashed border-gray-200 hover:border-[#800020]/40 rounded-3xl p-6 sm:p-8 text-center bg-gray-50/50 hover:bg-gray-50 transition-all group">
            <input
              type="file"
              name="fotoDokumentasi"
              accept="image/*"
              multiple
              disabled={selectedPhotos.length >= MAX_PHOTOS_PER_REPORT}
              onChange={(e) => {
                handleAddPhotos(e.target.files);
                e.currentTarget.value = "";
              }}
              className="w-full text-xs text-gray-500 file:mr-4 file:py-2.5 file:px-5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#800020]/10 file:text-[#800020] hover:file:bg-[#800020]/20 cursor-pointer disabled:opacity-50"
            />
            <p className="mt-2.5 text-[11px] text-gray-400">
              {selectedPhotos.length > 0
                ? `${selectedPhotos.length}/${MAX_PHOTOS_PER_REPORT} foto dipilih — bisa pilih lagi untuk menambah, otomatis dikompres (maks ${MAX_DIMENSION}px, kualitas 80%) saat kirim.`
                : `Foto otomatis dikompres (maks ${MAX_DIMENSION}px, kualitas 80%) agar tetap tajam & cepat terupload.`}
            </p>

            {photoPreviewUrls.length > 0 && (
              <div className="mt-5 text-left space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-gray-600">
                  <span className="font-bold">
                    Daftar Lampiran ({photoPreviewUrls.length}/
                    {MAX_PHOTOS_PER_REPORT})
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedPhotos([])}
                    className="inline-flex items-center gap-1 text-[#800020] font-bold hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Bersihkan Semua
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {photoPreviewUrls.map((url, idx) => (
                    <div
                      key={`${selectedPhotos[idx]?.name}-${selectedPhotos[idx]?.lastModified}-${idx}`}
                      className="relative rounded-2xl overflow-hidden border border-gray-200 aspect-square bg-gray-100 shadow-xs"
                    >
                      <img
                        src={url}
                        alt={`Preview ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        aria-label={`Hapus foto ${idx + 1}`}
                        className="absolute top-2 right-2 bg-black/75 hover:bg-black text-white p-1.5 rounded-xl transition cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Tombol Submit */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto bg-[#800020] hover:bg-[#6a001b] text-white px-10 py-4 rounded-2xl font-bold text-sm shadow-xl shadow-[#800020]/25 transition-all transform hover:-translate-y-0.5 active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>{isSubmitting ? statusLabel : "Kirim Laporan Harian"}</span>
          </button>
        </div>
      </form>
    </>
  );
}
