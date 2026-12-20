import type { Divisi } from "@prisma/client";

export interface BuildWaLaporanInput {
  divisi?: Divisi | string | null;
  tanggalLaporan: Date | string;
  jumlahTenagaBantu: number;
  pekerjaan: string[]; // namaTugas dari detailPekerjaan yang dicentang (atau fallback catatanHarian)
  jamKirim?: Date;
}

function getGreetingWib(date: Date): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      hour12: false,
    }).format(date),
  );

  if (hour >= 4 && hour < 11) return "Selamat pagi";
  if (hour >= 11 && hour < 15) return "Selamat siang";
  if (hour >= 15 && hour < 18) return "Selamat sore";
  return "Selamat malam";
}

function formatDivisiLabel(divisi?: Divisi | string | null): string {
  switch (String(divisi ?? "").toUpperCase()) {
    case "ELECTRICAL":
      return "Electrical";
    case "CAGES":
      return "Cages";
    case "VENTILASI":
      return "Ventilasi";
    default:
      return "Pekerjaan";
  }
}

function formatTanggalIndo(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return String(value ?? "-");

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function buildWaLaporanText(input: BuildWaLaporanInput): string {
  const greeting = getGreetingWib(input.jamKirim ?? new Date());
  const divisiLabel = formatDivisiLabel(input.divisi);
  const tanggal = formatTanggalIndo(input.tanggalLaporan);

  const bullets = input.pekerjaan
    .map((item) => item.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean)
    .map((item) => `• ${item}`);

  return [
    greeting,
    `Update Pekerjaan ${divisiLabel}`,
    tanggal,
    `Tenaga bantu : ${input.jumlahTenagaBantu}`,
    ...(bullets.length > 0 ? bullets : ["• (Lihat catatan harian)"]),
  ].join("\n");
}
