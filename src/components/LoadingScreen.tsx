"use client";

import { useState, useEffect } from "react";

interface LoadingScreenProps {
  mode?: "login" | "logout" | "default";
  durationMs?: number;
}

export default function LoadingScreen({
  mode = "default",
  durationMs = 1500,
}: LoadingScreenProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [isFadeOut, setIsFadeOut] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const fadeDelay = Math.max(400, durationMs - 500);

    const timerFade = setTimeout(() => {
      setIsFadeOut(true);
    }, fadeDelay);

    const timerRemove = setTimeout(() => {
      setIsVisible(false);
    }, durationMs);

    return () => {
      clearTimeout(timerFade);
      clearTimeout(timerRemove);
    };
  }, [durationMs]);

  if (!isVisible) return null;

  const subtitleText =
    mode === "login"
      ? "Menyiapkan Sesi Kerja..."
      : mode === "logout"
        ? "Mengakhiri Sesi..."
        : "Technician Work System";

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-[#500012] via-[#800020] to-[#30000a] text-white transition-opacity duration-500 ease-in-out ${
        isFadeOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Efek Backdrop Blur Glow di Background */}
      <div className="absolute h-72 w-72 rounded-full bg-white/5 blur-3xl pointer-events-none animate-pulse" />

      <div className="relative z-10 flex flex-col items-center space-y-6">
        {/* Kotak Logo AnsellLapor */}
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-white/20 bg-white/10 p-3 shadow-2xl backdrop-blur-xl animate-bounce">
          {!imgError ? (
            <img
              src="/logoansell.png"
              alt="Logo AnsellLapor"
              onError={() => setImgError(true)}
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="text-2xl font-black tracking-wider text-white">
              AL
            </span>
          )}
        </div>

        {/* Teks Brand & Slogan */}
        <div className="space-y-1.5 text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-white drop-shadow-md">
            Ansell<span className="text-red-300">Lapor</span>
          </h1>
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-red-200/80">
            {subtitleText}
          </p>
        </div>

        {/* Modern Dot Progress Bar */}
        <div className="flex items-center gap-2 pt-2">
          <span className="h-2.5 w-2.5 rounded-full bg-white/50 animate-pulse [animation-delay:-0.4s]" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/80 animate-pulse [animation-delay:-0.2s]" />
          <span className="h-2.5 w-2.5 rounded-full bg-white animate-pulse" />
        </div>
      </div>
    </div>
  );
}
