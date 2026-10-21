"use client";

import { useState, useEffect } from "react";

export default function LoadingScreen() {
  const [isVisible, setIsVisible] = useState(true);
  const [isFadeOut, setIsFadeOut] = useState(false);

  useEffect(() => {
    // Mulai animasi fade-out setelah 1.2 detik
    const timerFade = setTimeout(() => {
      setIsFadeOut(true);
    }, 1200);

    // Hapus dari DOM sepenuhnya setelah animasi transisi selesai (1.7 detik)
    const timerRemove = setTimeout(() => {
      setIsVisible(false);
    }, 1700);

    return () => {
      clearTimeout(timerFade);
      clearTimeout(timerRemove);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-[#500012] via-[#800020] to-[#30000a] text-white transition-opacity duration-700 ease-in-out ${
        isFadeOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Efek Backdrop Blur Glow di Background */}
      <div className="absolute w-72 h-72 bg-white/5 rounded-full blur-3xl pointer-events-none animate-pulse" />

      <div className="relative z-10 flex flex-col items-center space-y-6">
        {/* Logo / Icon Kotak Mewah */}
        <div className="w-20 h-20 bg-white/10 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl flex items-center justify-center p-4 transform transition-transform duration-700 animate-bounce">
          <span className="text-3xl font-black tracking-wider bg-gradient-to-tr from-white to-red-200 bg-clip-text text-transparent">
            AL
          </span>
        </div>

        {/* Teks Brand & Slogan */}
        <div className="text-center space-y-1.5">
          <h1 className="text-3xl font-extrabold tracking-tight text-white drop-shadow-md">
            Ansell<span className="text-red-300">Lapor</span>
          </h1>
          <p className="text-[11px] uppercase tracking-[0.25em] text-red-200/80 font-semibold">
            Technician Work System
          </p>
        </div>

        {/* Modern Dot Progress Bar */}
        <div className="pt-2 flex items-center gap-2">
          <span className="w-2.5 h-2.5 bg-white/50 rounded-full animate-pulse [animation-delay:-0.4s]"></span>
          <span className="w-2.5 h-2.5 bg-white/80 rounded-full animate-pulse [animation-delay:-0.2s]"></span>
          <span className="w-2.5 h-2.5 bg-white rounded-full animate-pulse"></span>
        </div>
      </div>
    </div>
  );
}
