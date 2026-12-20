"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, MessageSquareShare } from "lucide-react";
import { buildWaLaporanText, type BuildWaLaporanInput } from "@/lib/format-wa";

interface ShareLaporanWaButtonProps {
  laporan: BuildWaLaporanInput;
  whatsappGroupUrl?: string | null;
  className?: string;
}

export function ShareLaporanWaButton({
  laporan,
  whatsappGroupUrl,
  className = "",
}: ShareLaporanWaButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyAndOpen = async () => {
    const text = buildWaLaporanText(laporan);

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

    setCopied(true);
    setTimeout(() => setCopied(false), 2500);

    if (whatsappGroupUrl) {
      window.open(whatsappGroupUrl, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={handleCopyAndOpen}
        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition-colors cursor-pointer"
      >
        {copied ? (
          <Check className="h-4 w-4" />
        ) : whatsappGroupUrl ? (
          <MessageSquareShare className="h-4 w-4" />
        ) : (
          <Copy className="h-4 w-4" />
        )}
        {copied
          ? "Template Tersalin"
          : whatsappGroupUrl
            ? "Salin Template & Buka Grup WA"
            : "Salin Template WA"}
      </button>

      {whatsappGroupUrl && (
        <a
          href={whatsappGroupUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Buka Grup
        </a>
      )}
    </div>
  );
}
