"use client";

import Image from "next/image";
import { X } from "lucide-react";

interface SuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  buttonText?: string;
}

export default function SuccessModal({
  isOpen,
  onClose,
  title = "Laporan Berhasil Dikirim!",
  message = "Terima Kasih, Laporan anda telah kami terima, Stay Safe and Stay Healthy. Semangatt!!",
  buttonText = "Oke, Mengerti",
}: SuccessModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-sm rounded-[32px] bg-white p-6 sm:p-8 text-center shadow-2xl border border-rose-100/50 space-y-6 animate-scaleUp">
        {/* TOMBOL SILANG CLOSE */}
        <button
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* MASKOT AYAM ADMIN 3D */}
        <div className="relative mx-auto h-28 w-28 drop-shadow-md transition-transform hover:scale-105 duration-300">
          <Image
            src="/ayam-admin.png"
            alt="Mascot Ayam Ansellapor"
            fill
            className="object-contain"
            priority
          />
        </div>

        {/* TEXT TEKS KONFIRMASI */}
        <div className="space-y-3">
          <h3 className="text-xl font-black tracking-tight text-slate-900 leading-snug">
            {title}
          </h3>
          <p className="text-xs text-slate-600 font-medium leading-relaxed px-2">
            "{message}"
          </p>
        </div>

        {/* TOMBOL AKSI UTAMA MAROON */}
        <button
          onClick={onClose}
          className="w-full bg-[#800020] hover:bg-[#600018] text-white text-xs font-bold py-3.5 px-6 rounded-2xl shadow-lg shadow-rose-950/20 active:scale-[0.98] transition-all cursor-pointer tracking-wide uppercase"
        >
          {buttonText}
        </button>
      </div>
    </div>
  );
}
