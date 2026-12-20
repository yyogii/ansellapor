"use client";

import { useMemo } from "react";
import { CheckCircle2, X } from "lucide-react";
import { buildWaLaporanText, type BuildWaLaporanInput } from "@/lib/format-wa";
import { ShareLaporanWaButton } from "./ShareLaporanWaButton";

interface LaporanWaSuccessBannerProps {
  laporan: BuildWaLaporanInput;
  whatsappGroupUrl?: string | null;
  onClose?: () => void;
}

export function LaporanWaSuccessBanner({
  laporan,
  whatsappGroupUrl,
  onClose,
}: LaporanWaSuccessBannerProps) {
  const previewText = useMemo(() => buildWaLaporanText(laporan), [laporan]);

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 sm:p-5 space-y-3 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-emerald-950">
              Laporan harian berhasil disimpan
            </h3>
            <p className="text-xs text-emerald-800 mt-0.5">
              {whatsappGroupUrl
                ? "Klik tombol di bawah untuk menyalin template dan membuka grup WhatsApp project."
                : "Link grup WhatsApp belum diisi pada project ini. Kamu tetap bisa menyalin templatenya."}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <pre className="whitespace-pre-wrap rounded-xl border border-emerald-200/80 bg-white p-3 text-xs text-gray-800 font-sans leading-relaxed">
        {previewText}
      </pre>

      <ShareLaporanWaButton
        laporan={laporan}
        whatsappGroupUrl={whatsappGroupUrl}
      />
    </div>
  );
}
