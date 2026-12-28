"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ExternalLink,
  MapPin,
  BarChart3,
  Gauge,
  CalendarClock,
} from "lucide-react";

interface LocationMapCardProps {
  lokasi: string;
  lokasiDetail?: string | null;
}

interface GeoBounds {
  lat: number;
  lon: number;
  displayName: string;
  bbox: [number, number, number, number];
}

export function LocationMapCard({
  lokasi,
  lokasiDetail,
}: LocationMapCardProps) {
  const [geo, setGeo] = useState<GeoBounds | null>(null);
  const [loading, setLoading] = useState(true);

  const cityQuery = useMemo(() => {
    const raw = (lokasi || "").trim();
    if (!raw) return "Bandung, Indonesia";
    const parts = raw
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    return parts.length >= 2 ? parts.slice(-2).join(", ") : raw;
  }, [lokasi]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function fetchCityGeo() {
      setLoading(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(cityQuery)}`,
          {
            signal: controller.signal,
            headers: { Accept: "application/json" },
          },
        );
        if (!res.ok) throw new Error("geocode failed");
        const data = await res.json();
        if (!active) return;

        if (Array.isArray(data) && data.length > 0) {
          const item = data[0];
          const lat = parseFloat(item.lat);
          const lon = parseFloat(item.lon);
          const delta = 0.09;
          setGeo({
            lat,
            lon,
            displayName: item.display_name || cityQuery,
            bbox: [lon - delta, lat - delta, lon + delta, lat + delta],
          });
        } else {
          setGeo(null);
        }
      } catch {
        if (active) setGeo(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchCityGeo();
    return () => {
      active = false;
      controller.abort();
    };
  }, [cityQuery]);

  const embedUrl = geo
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${geo.bbox[0]},${geo.bbox[1]},${geo.bbox[2]},${geo.bbox[3]}&layer=mapnik&marker=${geo.lat},${geo.lon}`
    : null;

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cityQuery)}`;

  return (
    <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-md hover:shadow-xl transition-all space-y-3 flex flex-col justify-between">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-900 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#800020]" /> Lokasi Project
          </h3>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#800020] hover:underline"
          >
            Peta <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <p className="text-base font-bold text-gray-900">{lokasi}</p>
        {lokasiDetail && (
          <p className="text-xs text-gray-500 leading-relaxed">
            {lokasiDetail}
          </p>
        )}
      </div>

      <div className="relative rounded-2xl overflow-hidden border border-gray-200/90 bg-rose-50/30 h-36">
        {loading ? (
          <div className="h-full w-full animate-pulse flex items-center justify-center text-[11px] font-semibold text-gray-400">
            Memuat patokan peta kota...
          </div>
        ) : embedUrl ? (
          <>
            <iframe
              title={`Peta patokan ${cityQuery}`}
              src={embedUrl}
              className="w-full h-full border-0 pointer-events-none"
              loading="lazy"
            />
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2 pointer-events-none">
              <span className="text-[10px] font-bold bg-white/95 text-gray-800 px-2.5 py-1 rounded-lg border border-gray-200/80 shadow-xs truncate">
                Patokan: {cityQuery}
              </span>
            </div>
          </>
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center p-3 text-center text-[11px] text-gray-500">
            <span>Patokan kota belum terdeteksi otomatis.</span>
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 font-bold text-[#800020] underline"
            >
              Buka di Maps
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

interface TargetDeadlineChartCardProps {
  targetHari: number;
  tipe: string;
  qty: number | string | null;
  totalAccumulatedProgress: number;
  divisionProgress: Record<string, number>;
  startDateIso: string;
  latestReportIso?: string | null;
}

export function TargetDeadlineChartCard({
  targetHari,
  tipe,
  qty,
  totalAccumulatedProgress,
  divisionProgress,
  startDateIso,
  latestReportIso,
}: TargetDeadlineChartCardProps) {
  const [mode, setMode] = useState<"overview" | "divisions">("overview");
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const deadlineStats = useMemo(() => {
    const safeTarget = Math.max(Number(targetHari) || 1, 1);
    const start = new Date(startDateIso);
    const reference = latestReportIso ? new Date(latestReportIso) : new Date();
    const diffMs = Math.max(0, reference.getTime() - start.getTime());
    const elapsedDays = Math.min(
      safeTarget,
      Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)) || 1),
    );
    const expectedProgress = Math.min(
      100,
      Math.round((elapsedDays / safeTarget) * 100),
    );
    const delta = totalAccumulatedProgress - expectedProgress;

    const deadlineDate = new Date(start);
    deadlineDate.setDate(start.getDate() + safeTarget);

    return {
      safeTarget,
      elapsedDays,
      expectedProgress,
      delta,
      deadlineLabel: deadlineDate.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    };
  }, [targetHari, startDateIso, latestReportIso, totalAccumulatedProgress]);

  const rows = useMemo(() => {
    if (mode === "overview") {
      return [
        {
          key: "aktual",
          label: "Aktual",
          actual: totalAccumulatedProgress,
          target: deadlineStats.expectedProgress,
          hint: `Sisa ke target: ${Math.max(0, 100 - totalAccumulatedProgress)}%`,
        },
        {
          key: "deadline",
          label: "Pace Deadline",
          actual: deadlineStats.expectedProgress,
          target: 100,
          hint: `Hari ke-${deadlineStats.elapsedDays} / ${deadlineStats.safeTarget}`,
        },
      ];
    }

    return Object.entries(divisionProgress).map(([name, val]) => ({
      key: name,
      label: name,
      actual: val,
      target: deadlineStats.expectedProgress,
      hint: `Selisih pace: ${val - deadlineStats.expectedProgress >= 0 ? "+" : ""}${val - deadlineStats.expectedProgress}%`,
    }));
  }, [mode, totalAccumulatedProgress, deadlineStats, divisionProgress]);

  const statusBadge =
    deadlineStats.delta >= 0
      ? {
          text: `On Track (+${deadlineStats.delta}%)`,
          cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
        }
      : {
          text: `Behind (${deadlineStats.delta}%)`,
          cls: "bg-amber-50 text-amber-800 border-amber-200",
        };

  return (
    <div className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-md hover:shadow-xl transition-all space-y-4 flex flex-col justify-between">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-900 flex items-center gap-2">
            <Gauge className="h-4 w-4 text-[#800020]" /> Target & Spesifikasi
          </h3>
          <span
            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${statusBadge.cls}`}
          >
            {statusBadge.text}
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <p className="text-base font-bold text-gray-900">
            Target: {targetHari} Hari
          </p>
          <span className="text-[11px] font-semibold text-gray-500 flex items-center gap-1">
            <CalendarClock className="h-3.5 w-3.5 text-[#800020]" />
            Est. {deadlineStats.deadlineLabel}
          </span>
        </div>

        <p className="text-xs text-gray-500">
          Tipe: <span className="text-gray-900 font-semibold">{tipe}</span>{" "}
          (Qty: <span className="text-[#800020] font-bold">{qty ?? "-"}</span>)
        </p>
      </div>

      <div className="rounded-2xl bg-gray-50/90 border border-gray-200/80 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold text-gray-700 flex items-center gap-1.5">
            <BarChart3 className="h-3.5 w-3.5 text-[#800020]" />
            Progress vs Deadline
          </span>
          <div className="inline-flex rounded-lg bg-white p-0.5 border border-gray-200 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setMode("overview")}
              className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                mode === "overview"
                  ? "bg-[#800020] text-white"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Ringkas
            </button>
            <button
              type="button"
              onClick={() => setMode("divisions")}
              className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                mode === "divisions"
                  ? "bg-[#800020] text-white"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Divisi
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {rows.map((row) => {
            const isHovered = hoveredKey === row.key;
            return (
              <div
                key={row.key}
                onMouseEnter={() => setHoveredKey(row.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className="space-y-1 group"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-gray-800">{row.label}</span>
                  <span className="font-mono font-extrabold text-[#800020]">
                    {row.actual}%{" "}
                    <span className="text-gray-400 font-normal">
                      / {row.target}%
                    </span>
                  </span>
                </div>

                <div className="relative h-2.5 w-full rounded-full bg-gray-200 overflow-visible">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      row.key === "deadline" ? "bg-rose-300" : "bg-[#800020]"
                    }`}
                    style={{ width: `${Math.min(100, row.actual)}%` }}
                  />
                  <div
                    title={`Ekspektasi Deadline: ${row.target}%`}
                    className="absolute -top-0.5 bottom-0 w-0.5 bg-gray-900/80"
                    style={{ left: `${Math.min(100, row.target)}%` }}
                  />
                </div>

                {isHovered && (
                  <p className="text-[10px] text-gray-500 font-medium">
                    {row.hint}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
