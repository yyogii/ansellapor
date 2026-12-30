"use client";

import { useMemo, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileSpreadsheet,
  FolderKanban,
  Grid,
  Image as ImageIcon,
  Wind,
  Zap,
} from "lucide-react";

export interface SerializedDetailPekerjaan {
  id: string;
  isCompleted: boolean;
  namaTugas: string;
}

export interface SerializedLaporanHarian {
  id: string;
  teknisiId: string;
  teknisiNama: string;
  tanggalIso: string;
  jamKerja: number | string;
  jumlahTenagaBantu: number | string;
  catatanHarian: string | null;
  fotoUrls: string[];
  detailPekerjaan: SerializedDetailPekerjaan[];
}

export interface SerializedDateGroup {
  dateKey: string;
  formattedDate: string;
  laporanByDivision: Record<string, SerializedLaporanHarian[]>;
}

interface DivisionHistorySliderProps {
  projectName?: string;
  quotationNumber?: string | null;
  lokasi?: string | null;
  targetHari?: number | null;
  divisions: readonly string[];
  divisionProgressMap: Record<string, number>;
  dateGroups: SerializedDateGroup[];
  pageSize?: number;
}

interface HistoryTableRow {
  no: number;
  dateKey: string;
  formattedDate: string;
  hariKe: number;
  tenagaBantu: number;
  jamKerja: number;
  keterangan: string;
  catatan: string | null;
  statusLabel: string;
  isAllDone: boolean;
  fotoUrls: string[];
}

function toDayStartUtc(iso: string): number {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 0;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function escapeXml(val: unknown): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function sanitizeSheetName(raw: string, used: Set<string>): string {
  const cleaned =
    raw
      .replace(/[\\/?*[\]:]/g, " ")
      .trim()
      .slice(0, 28) || "Kategori";
  let candidate = cleaned;
  let counter = 2;
  while (used.has(candidate.toLowerCase())) {
    const suffix = ` (${counter})`;
    candidate = `${cleaned.slice(0, 31 - suffix.length)}${suffix}`;
    counter += 1;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

export function DivisionHistorySlider({
  projectName = "Project",
  quotationNumber = "-",
  lokasi = "-",
  targetHari = null,
  divisions,
  divisionProgressMap,
  dateGroups,
  pageSize = 25,
}: DivisionHistorySliderProps) {
  const [pageByDivision, setPageByDivision] = useState<Record<string, number>>(
    {},
  );
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  const divisionIcons = useMemo(
    () => ({
      Electrical: Zap,
      Cages: Grid,
      Ventilasi: Wind,
    }),
    [],
  );

  const rowsByDivision = useMemo(() => {
    const result: Record<
      string,
      {
        technicians: string[];
        startDateLabel: string;
        rows: HistoryTableRow[];
      }
    > = {};

    const sortedGroupsAsc = [...dateGroups].sort((a, b) =>
      a.dateKey.localeCompare(b.dateKey),
    );

    for (const divName of divisions) {
      const techSet = new Set<string>();
      const entries: {
        dateKey: string;
        iso: string;
        tenagaSum: number;
        jamSum: number;
        tasks: string[];
        doneCount: number;
        totalCount: number;
        notes: string[];
        fotos: string[];
      }[] = [];

      for (const group of sortedGroupsAsc) {
        const list = group.laporanByDivision[divName] || [];
        if (list.length === 0) continue;

        const tasks: string[] = [];
        const notes: string[] = [];
        const fotos: string[] = [];
        let tenagaSum = 0;
        let jamSum = 0;
        let doneCount = 0;
        let totalCount = 0;

        for (const lap of list) {
          if (lap.teknisiNama) techSet.add(lap.teknisiNama);
          tenagaSum += Number(lap.jumlahTenagaBantu) || 0;
          jamSum += Number(lap.jamKerja) || 0;
          if (lap.catatanHarian?.trim()) {
            notes.push(lap.catatanHarian.trim());
          }
          fotos.push(...lap.fotoUrls);

          for (const det of lap.detailPekerjaan) {
            totalCount += 1;
            if (det.isCompleted) {
              doneCount += 1;
              tasks.push(det.namaTugas);
            }
          }
        }

        const fallbackTasks =
          tasks.length > 0
            ? tasks
            : list.flatMap((lap) =>
                lap.detailPekerjaan.map((det) => det.namaTugas),
              );

        entries.push({
          dateKey: group.dateKey,
          iso: list[0].tanggalIso,
          tenagaSum,
          jamSum,
          tasks: Array.from(new Set(fallbackTasks)),
          doneCount,
          totalCount,
          notes: Array.from(new Set(notes)),
          fotos: Array.from(new Set(fotos)),
        });
      }

      const firstDayMs = entries.length > 0 ? toDayStartUtc(entries[0].iso) : 0;

      const rows: HistoryTableRow[] = entries.map((entry, idx) => {
        const currDayMs = toDayStartUtc(entry.iso);
        const hariKe =
          firstDayMs > 0 && currDayMs > 0
            ? Math.max(1, Math.floor((currDayMs - firstDayMs) / 86400000) + 1)
            : idx + 1;

        const keterangan =
          entry.tasks.length > 0
            ? entry.tasks.join(", ")
            : entry.notes.length > 0
              ? entry.notes.join(" | ")
              : "-";

        const isAllDone =
          entry.totalCount > 0 && entry.doneCount >= entry.totalCount;
        const statusLabel =
          entry.totalCount > 0
            ? `${entry.doneCount}/${entry.totalCount} Selesai`
            : "Tercatat";

        return {
          no: idx + 1,
          dateKey: entry.dateKey,
          formattedDate: formatShortDate(entry.iso),
          hariKe,
          tenagaBantu: entry.tenagaSum,
          jamKerja: entry.jamSum,
          keterangan,
          catatan: entry.notes.length > 0 ? entry.notes.join(" | ") : null,
          statusLabel,
          isAllDone,
          fotoUrls: entry.fotos,
        };
      });

      const technicians = Array.from(techSet);
      result[divName] = {
        technicians,
        startDateLabel: rows.length > 0 ? rows[0].formattedDate : "-",
        rows,
      };
    }

    return result;
  }, [divisions, dateGroups]);

  const handleExportExcel = (targetDiv?: string) => {
    const usedNames = new Set<string>();
    const targetList = targetDiv ? [targetDiv] : [...divisions];
    const nowLabel = new Date().toLocaleDateString("id-ID");

    const worksheetsXml = targetList
      .map((divName) => {
        const info = rowsByDivision[divName] || {
          technicians: [],
          startDateLabel: "-",
          rows: [],
        };
        const sheetName = escapeXml(sanitizeSheetName(divName, usedNames));
        const techText = info.technicians.join(", ") || "-";
        const progressVal = divisionProgressMap[divName] ?? 0;

        const bodyRowsXml =
          info.rows.length === 0
            ? `<Row><Cell ss:StyleID="DataCenter"><Data ss:Type="String">-</Data></Cell><Cell ss:StyleID="DataCenter"><Data ss:Type="String">-</Data></Cell><Cell ss:StyleID="DataCenter"><Data ss:Type="String">-</Data></Cell><Cell ss:StyleID="DataCenter"><Data ss:Type="String">0</Data></Cell><Cell ss:StyleID="DataLeft"><Data ss:Type="String">Belum ada laporan pekerjaan.</Data></Cell></Row>`
            : info.rows
                .map(
                  (r) =>
                    `<Row><Cell ss:StyleID="DataCenter"><Data ss:Type="Number">${r.no}</Data></Cell><Cell ss:StyleID="DataCenter"><Data ss:Type="String">${escapeXml(r.formattedDate)}</Data></Cell><Cell ss:StyleID="DataCenter"><Data ss:Type="Number">${r.hariKe}</Data></Cell><Cell ss:StyleID="DataCenter"><Data ss:Type="Number">${r.tenagaBantu}</Data></Cell><Cell ss:StyleID="DataLeft"><Data ss:Type="String">${escapeXml(r.keterangan)}</Data></Cell></Row>`,
                )
                .join("");

        return `
          <Worksheet ss:Name="${sheetName}">
            <Table>
              <Column ss:Width="45"/>
              <Column ss:Width="85"/>
              <Column ss:Width="65"/>
              <Column ss:Width="85"/>
              <Column ss:Width="460"/>
              <Row ss:Height="24">
                <Cell ss:MergeAcross="4" ss:StyleID="Title"><Data ss:Type="String">Laporan Harian ${escapeXml(divName)} — ${escapeXml(projectName)}</Data></Cell>
              </Row>
              <Row ss:Height="18">
                <Cell ss:MergeAcross="4" ss:StyleID="Subtitle"><Data ss:Type="String">Periode Mulai : ${escapeXml(info.startDateLabel)}   |   Dicetak : ${escapeXml(nowLabel)}</Data></Cell>
              </Row>
              <Row ss:Height="10"/>
              <Row>
                <Cell ss:MergeAcross="1" ss:StyleID="Meta"><Data ss:Type="String">Quotation : ${escapeXml(quotationNumber || "-")}</Data></Cell>
                <Cell ss:MergeAcross="1" ss:StyleID="Meta"><Data ss:Type="String">Mulai : ${escapeXml(info.startDateLabel)}</Data></Cell>
                <Cell ss:StyleID="Meta"><Data ss:Type="String">Lokasi : ${escapeXml(lokasi || "-")}</Data></Cell>
              </Row>
              <Row>
                <Cell ss:MergeAcross="1" ss:StyleID="Meta"><Data ss:Type="String">Kategori : ${escapeXml(divName)}</Data></Cell>
                <Cell ss:MergeAcross="1" ss:StyleID="Meta"><Data ss:Type="String">Teknisi : ${escapeXml(techText)}</Data></Cell>
                <Cell ss:StyleID="Meta"><Data ss:Type="String">Progress : ${escapeXml(progressVal)}%</Data></Cell>
              </Row>
              <Row>
                <Cell ss:MergeAcross="1" ss:StyleID="Meta"><Data ss:Type="String">Target Hari : ${escapeXml(targetHari ? `${targetHari} Hari` : "-")}</Data></Cell>
                <Cell ss:MergeAcross="2" ss:StyleID="Meta"><Data ss:Type="String">Total Hari Laporan : ${escapeXml(info.rows.length)} Hari</Data></Cell>
              </Row>
              <Row ss:Height="10"/>
              <Row ss:Height="24">
                <Cell ss:StyleID="Header"><Data ss:Type="String">NO</Data></Cell>
                <Cell ss:StyleID="Header"><Data ss:Type="String">TANGGAL</Data></Cell>
                <Cell ss:StyleID="Header"><Data ss:Type="String">HARI KE-</Data></Cell>
                <Cell ss:StyleID="Header"><Data ss:Type="String">TENAGA BANTU</Data></Cell>
                <Cell ss:StyleID="Header"><Data ss:Type="String">KETERANGAN</Data></Cell>
              </Row>
              ${bodyRowsXml}
            </Table>
          </Worksheet>
        `;
      })
      .join("");

    const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Title"><Font ss:Bold="1" ss:Size="13"/></Style>
    <Style ss:ID="Subtitle"><Font ss:Size="10" ss:Color="#555555"/></Style>
    <Style ss:ID="Meta"><Font ss:Size="9.5" ss:Bold="1"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E7EB"/></Borders></Style>
    <Style ss:ID="Header"><Font ss:Bold="1" ss:Size="10" ss:Color="#FFFFFF"/><Interior ss:Color="#800020" ss:Pattern="Solid"/><Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/><Borders><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1"/><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1"/></Borders></Style>
    <Style ss:ID="DataCenter"><Font ss:Size="9.5"/><Alignment ss:Horizontal="Center" ss:Vertical="Top" ss:WrapText="1"/><Borders><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D1D5DB"/><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D1D5DB"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D1D5DB"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D1D5DB"/></Borders></Style>
    <Style ss:ID="DataLeft"><Font ss:Size="9.5"/><Alignment ss:Horizontal="Left" ss:Vertical="Top" ss:WrapText="1"/><Borders><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D1D5DB"/><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D1D5DB"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D1D5DB"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#D1D5DB"/></Borders></Style>
  </Styles>
  ${worksheetsXml}
</Workbook>`;

    const blob = new Blob([xml], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const slug = projectName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const suffix = targetDiv
      ? `-${targetDiv.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
      : "-semua-kategori";
    link.href = url;
    link.download = `laporan-${slug || "project"}${suffix}.xls`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = (targetDiv?: string) => {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const targetList = targetDiv ? [targetDiv] : [...divisions];
    const nowLabel = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    doc.setFillColor(128, 0, 32);
    doc.rect(0, 0, 210, 26, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(`LAPORAN HARIAN — ${projectName.toUpperCase()}`, 14, 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(
      `Quotation: ${quotationNumber || "-"}  |  Lokasi: ${lokasi || "-"}  |  Cetak: ${nowLabel}`,
      14,
      20,
    );

    let currentY = 34;

    targetList.forEach((divName, idx) => {
      const info = rowsByDivision[divName] || {
        technicians: [],
        startDateLabel: "-",
        rows: [],
      };

      if (idx > 0 && currentY > 235) {
        doc.addPage();
        currentY = 18;
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(128, 0, 32);
      doc.text(
        `${idx + 1}. ${divName.toUpperCase()} (${divisionProgressMap[divName] ?? 0}% Selesai)`,
        14,
        currentY,
      );

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(75, 85, 99);
      doc.text(
        `Teknisi: ${info.technicians.join(", ") || "-"}  |  Mulai: ${info.startDateLabel}  |  Total: ${info.rows.length} Hari`,
        14,
        currentY + 5,
      );

      autoTable(doc, {
        startY: currentY + 8,
        head: [["NO", "TANGGAL", "HARI KE-", "TENAGA BANTU", "KETERANGAN"]],
        body:
          info.rows.length > 0
            ? info.rows.map((r) => [
                r.no,
                r.formattedDate,
                r.hariKe,
                `${r.tenagaBantu} Orang`,
                r.keterangan,
              ])
            : [["-", "-", "-", "-", "Belum ada laporan pekerjaan."]],
        styles: {
          fontSize: 8.2,
          cellPadding: 2.2,
          textColor: [30, 30, 30],
          valign: "top",
        },
        headStyles: {
          fillColor: [128, 0, 32],
          textColor: [255, 255, 255],
          fontStyle: "bold",
          halign: "center",
        },
        alternateRowStyles: {
          fillColor: [250, 245, 246],
        },
        columnStyles: {
          0: { halign: "center", cellWidth: 10 },
          1: { halign: "center", cellWidth: 24 },
          2: { halign: "center", cellWidth: 16, fontStyle: "bold" },
          3: { halign: "center", cellWidth: 24 },
        },
      });

      currentY =
        ((
          doc as unknown as {
            lastAutoTable?: { finalY?: number };
          }
        ).lastAutoTable?.finalY || currentY + 20) + 10;
    });

    const slug = projectName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const suffix = targetDiv
      ? `-${targetDiv.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
      : "-semua-kategori";
    doc.save(`laporan-${slug || "project"}${suffix}.pdf`);
  };

  return (
    <>
      <div className="space-y-6">
        <div className="bg-white px-6 py-4 rounded-3xl border border-gray-200/80 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs font-bold text-gray-600">
            Kategori Aktif:{" "}
            <span className="font-black text-[#800020]">
              {divisions.join(", ") || "-"}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExportExcel()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-800 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={() => handleExportPdf()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#800020] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-rose-950 transition-colors cursor-pointer"
            >
              <FileDown className="h-3.5 w-3.5" />
              Export PDF
            </button>
          </div>
        </div>

        {divisions.map((divName) => {
          const IconComponent =
            divisionIcons[divName as keyof typeof divisionIcons] ||
            FolderKanban;
          const info = rowsByDivision[divName] || {
            technicians: [],
            startDateLabel: "-",
            rows: [],
          };

          const totalPages = Math.max(
            1,
            Math.ceil(info.rows.length / pageSize),
          );
          const currentPage = Math.min(
            pageByDivision[divName] ?? 0,
            totalPages - 1,
          );
          const visibleRows = info.rows.slice(
            currentPage * pageSize,
            currentPage * pageSize + pageSize,
          );

          const allFotos = info.rows.flatMap((r) =>
            r.fotoUrls.map((url, idx) => ({
              url,
              label: `${divName} ${r.formattedDate} #${idx + 1}`,
            })),
          );

          return (
            <div
              key={divName}
              className="bg-white rounded-3xl border border-gray-200/80 shadow-md overflow-hidden min-w-0"
            >
              <div className="px-6 md:px-7 py-5 border-b border-gray-100 bg-rose-50/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="p-2 bg-rose-100 text-[#800020] rounded-xl border border-rose-200/60">
                      <IconComponent className="h-4 w-4" />
                    </div>
                    <h3 className="text-base font-black text-gray-900">
                      {divName}
                    </h3>
                    <span className="text-xs font-extrabold text-[#800020] bg-white px-3 py-1 rounded-xl border border-rose-200/70">
                      {divisionProgressMap[divName] ?? 0}% Selesai
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600 pl-10">
                    <span>
                      Teknisi:{" "}
                      <strong className="text-gray-900">
                        {info.technicians.length > 0
                          ? info.technicians.join(", ")
                          : "-"}
                      </strong>
                    </span>
                    <span>
                      Mulai:{" "}
                      <strong className="text-gray-900">
                        {info.startDateLabel}
                      </strong>
                    </span>
                    <span>
                      Total:{" "}
                      <strong className="text-gray-900">
                        {info.rows.length} Hari
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleExportExcel(divName)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportPdf(divName)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-extrabold text-[#800020] hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    PDF
                  </button>
                </div>
              </div>

              {visibleRows.length === 0 ? (
                <div className="p-6">
                  <p className="text-xs text-gray-400 italic bg-gray-50 p-4 rounded-2xl text-center border border-gray-100">
                    Belum ada laporan
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-rose-950 text-white text-[11px] font-extrabold uppercase tracking-wider">
                        <th className="py-3 px-3 text-center w-14">No</th>
                        <th className="py-3 px-3 text-center w-28">Tanggal</th>
                        <th className="py-3 px-3 text-center w-20">Hari Ke-</th>
                        <th className="py-3 px-3 text-center w-28">
                          Tenaga Bantu
                        </th>
                        <th className="py-3 px-4">Keterangan Pekerjaan</th>
                        <th className="py-3 px-3 text-center w-28">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-xs text-gray-800">
                      {visibleRows.map((row) => (
                        <tr
                          key={`${divName}-${row.dateKey}-${row.no}`}
                          className="odd:bg-white even:bg-rose-50/20 hover:bg-rose-50/50 transition-colors align-top"
                        >
                          <td className="py-3 px-3 text-center font-bold text-gray-600">
                            {row.no}
                          </td>
                          <td className="py-3 px-3 text-center font-semibold whitespace-nowrap">
                            {row.formattedDate}
                          </td>
                          <td className="py-3 px-3 text-center font-black text-[#800020]">
                            {row.hariKe}
                          </td>
                          <td className="py-3 px-3 text-center font-semibold whitespace-nowrap">
                            {row.tenagaBantu} Orang
                          </td>
                          <td className="py-3 px-4 leading-relaxed whitespace-normal break-words">
                            <span className="font-medium text-gray-900">
                              {row.keterangan}
                            </span>
                            {row.catatan && (
                              <span className="mt-1 block text-[11px] text-gray-500">
                                <strong className="text-[#800020]">
                                  Catatan:
                                </strong>{" "}
                                {row.catatan}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                                row.isAllDone
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-amber-50 text-amber-700 border-amber-200"
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {row.statusLabel}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {allFotos.length > 0 && (
                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/60">
                  <details className="group">
                    <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-[11px] font-extrabold text-gray-600 hover:text-[#800020]">
                      <ImageIcon className="h-3.5 w-3.5 text-[#800020]" />
                      Foto Dokumentasi ({allFotos.length})
                    </summary>
                    <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-2">
                      {allFotos.map((foto, i) => (
                        <button
                          key={`${divName}-foto-${i}`}
                          type="button"
                          onClick={() => setPreviewPhoto(foto.url)}
                          className="relative aspect-square rounded-xl overflow-hidden border border-gray-200 bg-white hover:border-[#800020] transition-colors cursor-pointer group/img"
                          title={foto.label}
                        >
                          <img
                            src={foto.url}
                            alt={foto.label}
                            className="w-full h-full object-cover group-hover/img:scale-105 transition-transform"
                            loading="lazy"
                          />
                        </button>
                      ))}
                    </div>
                  </details>
                </div>
              )}

              {totalPages > 1 && (
                <div className="px-6 py-3.5 border-t border-gray-100 bg-white flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={currentPage === 0}
                    onClick={() =>
                      setPageByDivision((prev) => ({
                        ...prev,
                        [divName]: Math.max(0, currentPage - 1),
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border border-gray-200 bg-gray-50 text-gray-700 hover:bg-rose-50 hover:text-[#800020] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Slide {currentPage}
                  </button>

                  <span className="text-[11px] font-extrabold text-gray-500">
                    Slide {currentPage + 1} / {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={currentPage >= totalPages - 1}
                    onClick={() =>
                      setPageByDivision((prev) => ({
                        ...prev,
                        [divName]: Math.min(totalPages - 1, currentPage + 1),
                      }))
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border border-gray-200 bg-gray-50 text-gray-700 hover:bg-rose-50 hover:text-[#800020] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    Slide {currentPage + 2}{" "}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-gray-200"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <span className="text-xs font-extrabold text-gray-800">
                Preview Foto Dokumentasi
              </span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="text-xs font-bold px-3 py-1 rounded-lg bg-rose-50 text-[#800020] hover:bg-rose-100 cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <div className="bg-gray-950 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={previewPhoto}
                alt="Preview dokumentasi"
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
