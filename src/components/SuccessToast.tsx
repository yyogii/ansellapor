"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, X } from "lucide-react";

interface SuccessToastProps {
  message: string;
  onClose?: () => void;
}

export default function SuccessToast({ message, onClose }: SuccessToastProps) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      if (onClose) onClose();
    }, 4000); // Otomatis hilang setelah 4 detik

    return () => clearTimeout(timer);
  }, [onClose]);

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-slate-900/95 px-5 py-4 text-white shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-5 duration-300">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
        <CheckCircle2 className="h-5 w-5" />
      </div>
      <div className="space-y-0.5 pr-2">
        <p className="text-xs font-extrabold tracking-tight text-white">
          Berhasil!
        </p>
        <p className="text-[11px] font-medium text-slate-300">{message}</p>
      </div>
      <button
        onClick={() => {
          setIsVisible(false);
          if (onClose) onClose();
        }}
        className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
