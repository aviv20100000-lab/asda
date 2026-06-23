import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import ExcelJS from "exceljs";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

type RouteContext = { params: Promise<{ id: string }> };

const COLORS = {
  titleBg: "FF1F3A5F",
  titleText: "FFFFFFFF",
  headerBg: "FF1F3A5F",
  headerText: "FFFFFFFF",
  headerBorder: "FF3B5998",
  rowEven: "FFFAFBFF",
  rowOdd: "FFFFFFFF",
  rowBorder: "FFE5E7EB",
  summaryBg: "FFEEF2FF",
  summaryLabel: "FF374151",
  summaryValue: "FF1F3A5F",
  summaryBorder: "FFD1D5DB",
  attyBg: "FFFFF8DC",
};

// Per-parcel sheet columns (1-based)
const PARCEL_HEADERS = [
  "תת חלקה",              // A  1
  "הסכם חתום",            // B  2  → 1/0
  "חתימה מלאה",           // C  3  → 1/0
  "שם מלא",               // D  4
  "ת.ז",                  // E  5
  "אחוז בפרויקט",         // F  6  → 1/N value
  "% מצטבר",              // G  7  → =SUM($F$2:F{row})
  "תאריך חתימה",          // H  8
  "חלק ברכוש המשותף",     // I  9
  "טלפון",                // J  10
  "דוא\"ל",               // K  11
  "סוג בעלות",            // L  12
  "קומה",                 // M  13
  "שטח (מ\"ר)",           // N  14
  "הערות נסח",            // O  15
  "תאריך לידה",           // P  16
  "מתגוררים בדירה",       // Q  17
  "נכות",                 // R  18
  "הערות לחתימה",         // S  19
  "עו\"ד מחתים",          // T  20
] as const;

const OVERVIEW_HEADERS = [
  "גוש",
  "חלקה",
  "רחוב",
  "סה\"כ דירות",
  "סה\"כ חתימות",
  "סה\"כ חתימות מלאות",
  "סה\"כ לא מלאות",
  "אחוז חתימות מלאות",
];

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id: projectId } = await context.params;
    if (!isUuid(projectId)) {
      return NextResponse.json({ error: "Invalid project id" }, { status: 400 });
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: {
        name: true,
        properties: {
          orderBy: [{ block: "asc" }, { parcel: "asc" }, { subParcel: "asc" }],
          select: {
            block: true,
            parcel: true,
            subParcel: true,
            street: true,
            floor: true,
            areaSqm: true,
            deedNotes: true,
            tenantProperties: {
              orderBy: [{ tenant: { fullName: "asc" } }],
              select: {
                agreementSigned: true,
                fullSignature: true,
                signedAt: true,
                signingAttorney: true,
                signingNotes: true,
                livesInProperty: true,
                ownershipShare: true,
                ownershipType: true,
                mortgageStatus: true,
                tenant: {
                  select: {
                    fullName: true,
                    idNumber: true,
                    phone: true,
                    email: true,
                    hasDisability: true,
                    birthDate: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const logoPath = path.join(process.cwd(), "public", "images", "logo.png");
    if (!fs.existsSync(logoPath)) {
      return NextResponse.json({ error: "Missing logo file: public/images/logo.png" }, { status: 500 });
    }
    const logoBuffer = fs.readFileSync(logoPath);

    // Count total apartments (tenantProperties) across entire project for F column
    const totalApartments = project.properties.reduce(
      (sum, p) => sum + p.tenantProperties.length,
      0,
    );
    const sharePerApt = totalApartments > 0 ? 1 / totalApartments : 0;

    // Group properties by (block, parcel)
    const parcelMap = new Map<string, typeof project.properties>();
    for (const prop of project.properties) {
      const key = `${prop.block}__${prop.parcel}`;
      if (!parcelMap.has(key)) parcelMap.set(key, []);
      parcelMap.get(key)!.push(prop);
    }

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Tenant CRM";
    workbook.created = new Date();
    workbook.modified = new Date();

    // Create overview sheet first (will be filled after parcel sheets)
    const overviewSheet = workbook.addWorksheet("מבט על", {
      views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }],
    });

    // Build parcel sheets and collect refs for overview
    type ParcelRef = {
      sheetName: string;
      block: string;
      parcel: string;
      street: string;
      totalRows: number;      // lastDataRow (last data row number)
      summaryStart: number;   // row where summary section begins (lastDataRow + 2)
      totalApts: number;
    };

    const parcelRefs: ParcelRef[] = [];

    for (const [key, props] of parcelMap) {
      const [block, parcel] = key.split("__");
      const street = props.find((p) => p.street)?.street ?? "";
      const sheetName = makeSheetName(block, parcel);

      const ws = workbook.addWorksheet(sheetName, {
        views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }],
        pageSetup: {
          orientation: "landscape",
          fitToPage: true,
          fitToWidth: 1,
          fitToHeight: 0,
          paperSize: 9,
          margins: { left: 0.25, right: 0.25, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 },
        },
      });

      // Add logo + title
      const logoId = workbook.addImage({ buffer: logoBuffer, extension: "png" });
      const numCols = PARCEL_HEADERS.length;

      // Title row (row 1 will be used as header row; prepend a title row? No — keep it simple:
      // header is row 1 (matches plan: data starts row 2), freeze row 1).
      // We'll insert a title image above the sheet visually using the "above header" trick
      // by anchoring the image to col 0, row 0.
      ws.addImage(logoId, {
        tl: { col: numCols - 3.4, row: 0.05 },
        ext: { width: 160, height: 50 },
        editAs: "oneCell",
      });

      buildParcelHeaderRow(ws);

      // Flatten all tenantProperties in this parcel group into rows
      const rows: Array<{
        prop: typeof props[0];
        tp: typeof props[0]["tenantProperties"][0];
      }> = [];
      for (const prop of props) {
        for (const tp of prop.tenantProperties) {
          rows.push({ prop, tp });
        }
      }

      const DATA_START = 2;
      let rowNum = DATA_START;
      for (const { prop, tp } of rows) {
        buildParcelDataRow(ws, rowNum, prop, tp, sharePerApt);
        rowNum++;
      }

      const lastDataRow = rowNum - 1;
      const summaryStart = lastDataRow + 2;

      // Autofilter on header row
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: lastDataRow, column: numCols } };

      // Summary section
      buildSummarySection(ws, lastDataRow, summaryStart, rows.length);

      // Attorney table
      const attorneys = [...new Set(
        rows
          .map((r) => r.tp.signingAttorney)
          .filter((a): a is string => !!a && a.trim() !== ""),
      )].sort();
      const attyTableStart = summaryStart + 12;
      buildAttorneyTable(ws, lastDataRow, attyTableStart, attorneys);

      // Column widths
      autoFitParcelCols(ws, lastDataRow);

      parcelRefs.push({ sheetName, block, parcel, street, totalRows: lastDataRow, summaryStart, totalApts: rows.length });
    }

    // Populate overview sheet
    buildOverviewSheet(overviewSheet, project.name, parcelRefs, logoBuffer, workbook);

    const output = await workbook.xlsx.writeBuffer();
    const safeProjectName = project.name.replace(/[<>:"/\\|?* ]/g, "_").trim() || "project";
    const asciiFileName = `tenant-report-${projectId}.xlsx`;
    const utf8FileName = encodeURIComponent(`דוח דיירים - ${safeProjectName}.xlsx`);

    return new Response(new Uint8Array(output), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${asciiFileName}"; filename*=UTF-8''${utf8FileName}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Excel export failed", error);
    return NextResponse.json({ error: "Unable to export project" }, { status: 500 });
  }
}

// ─── Parcel sheet builders ───────────────────────────────────────────────────

function buildParcelHeaderRow(ws: ExcelJS.Worksheet) {
  const row = ws.getRow(1);
  row.values = [undefined, ...PARCEL_HEADERS];
  row.height = 36;
  row.eachCell((cell, col) => {
    if (col < 1) return;
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: COLORS.headerText } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBg } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true, readingOrder: "rtl" };
    cell.border = {
      top: { style: "thin", color: { argb: COLORS.headerBorder } },
      bottom: { style: "medium", color: { argb: COLORS.headerBorder } },
      left: { style: "thin", color: { argb: COLORS.headerBorder } },
      right: { style: "thin", color: { argb: COLORS.headerBorder } },
    };
  });
}

function buildParcelDataRow(
  ws: ExcelJS.Worksheet,
  rowNum: number,
  prop: {
    subParcel: string | null;
    floor: string | null;
    areaSqm: { toNumber: () => number } | null;
    deedNotes: string | null;
  },
  tp: {
    agreementSigned: boolean;
    fullSignature: boolean;
    signedAt: Date | null;
    signingAttorney: string | null;
    signingNotes: string | null;
    livesInProperty: boolean;
    ownershipShare: { toNumber: () => number } | null;
    ownershipType: string | null;
    mortgageStatus: string | null;
    tenant: {
      fullName: string;
      idNumber: string;
      phone: string | null;
      email: string | null;
      hasDisability: boolean;
      birthDate: Date | null;
    };
  },
  sharePerApt: number,
) {
  const row = ws.getRow(rowNum);
  row.values = [
    undefined,
    prop.subParcel ?? "",           // A  1 – תת חלקה
    tp.agreementSigned ? 1 : 0,    // B  2 – הסכם חתום (1/0)
    tp.fullSignature ? 1 : 0,      // C  3 – חתימה מלאה (1/0)
    tp.tenant.fullName,            // D  4 – שם מלא
    tp.tenant.idNumber,            // E  5 – ת.ז
    sharePerApt,                   // F  6 – אחוז בפרויקט
    { formula: `SUM($F$2:F${rowNum})` } as ExcelJS.CellFormulaValue,  // G  7 – % מצטבר
    tp.signedAt ?? null,           // H  8 – תאריך חתימה
    tp.ownershipShare?.toNumber() ?? null,  // I  9 – חלק ברכוש המשותף
    tp.tenant.phone ?? "",         // J  10 – טלפון
    tp.tenant.email ?? "",         // K  11 – דוא"ל
    tp.ownershipType ?? "",        // L  12 – סוג בעלות
    prop.floor ?? "",              // M  13 – קומה
    prop.areaSqm?.toNumber() ?? null,  // N  14 – שטח
    prop.deedNotes ?? "",          // O  15 – הערות נסח
    tp.tenant.birthDate ?? null,   // P  16 – תאריך לידה
    yesNo(tp.livesInProperty),     // Q  17 – מתגוררים בדירה
    yesNo(tp.tenant.hasDisability),// R  18 – נכות
    tp.signingNotes ?? "",         // S  19 – הערות לחתימה
    tp.signingAttorney ?? "",      // T  20 – עו"ד מחתים
  ];

  row.height = 22;
  const bgColor = rowNum % 2 === 0 ? COLORS.rowEven : COLORS.rowOdd;

  row.eachCell({ includeEmpty: true }, (cell, col) => {
    if (col < 1) return;
    cell.font = { name: "Arial", size: 10 };
    cell.alignment = { horizontal: "right", vertical: "middle", readingOrder: "rtl" };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bgColor } };
    cell.border = {
      bottom: { style: "hair", color: { argb: COLORS.rowBorder } },
      right: { style: "hair", color: { argb: COLORS.rowBorder } },
    };
  });

  // Column-specific formatting
  row.getCell(6).numFmt = "0.00%";       // F – אחוז בפרויקט
  row.getCell(7).numFmt = "0.00%";       // G – % מצטבר
  row.getCell(8).numFmt = "dd/mm/yyyy";  // H – תאריך חתימה
  row.getCell(9).numFmt = "0.00000000%"; // I – חלק ברכוש המשותף
  row.getCell(5).numFmt = "@";           // E – ת.ז
  row.getCell(10).numFmt = "@";          // J – טלפון
  row.getCell(14).numFmt = "#,##0.00";   // N – שטח
  row.getCell(16).numFmt = "dd/mm/yyyy"; // P – תאריך לידה

  // Color-code agreement column (B)
  const bCell = row.getCell(2);
  if (bCell.value === 1) {
    bCell.font = { name: "Arial", size: 10, color: { argb: "FF065F46" }, bold: true };
  } else {
    bCell.font = { name: "Arial", size: 10, color: { argb: "FF991B1B" } };
  }
}

function buildSummarySection(
  ws: ExcelJS.Worksheet,
  lastDataRow: number,
  summaryStart: number,
  totalApts: number,
) {
  const R = lastDataRow;
  const s = summaryStart;

  const sectionLabel = ws.getCell(`A${s}`);
  sectionLabel.value = "סיכום נתונים";
  sectionLabel.font = { name: "Arial", size: 12, bold: true, color: { argb: COLORS.summaryValue } };
  sectionLabel.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.summaryBg } };
  sectionLabel.alignment = { horizontal: "right", vertical: "middle", readingOrder: "rtl" };
  ws.getRow(s).height = 24;

  const rows: Array<[string, number | string | { formula: string }, string?]> = [
    ["סה\"כ דירות בחלקה", totalApts],
    ["סה\"כ חתימות בפועל", { formula: `SUM(B2:B${R})` }],
    ["סה\"כ חתימות מלאות", { formula: `SUM(C2:C${R})` }],
    ["שיעור חתימות מלאות", { formula: `IFERROR(C${s + 3}/C${s + 1},0)` }, "0.00%"],
    ["סה\"כ דירות שטרם חתמו", { formula: `C${s + 1}-C${s + 2}` }],
    ["סה\"כ חתימות לא מלאות", { formula: `C${s + 2}-C${s + 3}` }],
    ["שיעור חתימות לא מלאות", { formula: `IFERROR(C${s + 6}/C${s + 2},0)` }, "0.00%"],
    ["שיעור דירות לא חתומות", { formula: `IFERROR(C${s + 5}/C${s + 1},0)` }, "0.00%"],
  ];

  rows.forEach(([label, value, numFmt], i) => {
    const rowIdx = s + 1 + i;
    const aCell = ws.getCell(`A${rowIdx}`);
    aCell.value = label;
    aCell.font = { name: "Arial", size: 10, bold: true, color: { argb: COLORS.summaryLabel } };
    aCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.summaryBg } };
    aCell.alignment = { horizontal: "right", vertical: "middle", readingOrder: "rtl" };
    applySummaryBorder(aCell);

    const cCell = ws.getCell(`C${rowIdx}`);
    cCell.value = typeof value === "object" && "formula" in value
      ? (value as ExcelJS.CellFormulaValue)
      : value;
    if (numFmt) cCell.numFmt = numFmt;
    cCell.font = { name: "Arial", size: 11, bold: true, color: { argb: COLORS.summaryValue } };
    cCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.summaryBg } };
    cCell.alignment = { horizontal: "center", vertical: "middle" };
    applySummaryBorder(cCell);

    ws.getRow(rowIdx).height = 22;
  });
}

function buildAttorneyTable(
  ws: ExcelJS.Worksheet,
  lastDataRow: number,
  attyStart: number,
  attorneys: string[],
) {
  const R = lastDataRow;

  // Header
  const hRow = ws.getRow(attyStart);
  hRow.height = 28;
  const hdr = ["שם עו\"ד", "מספר חתימות", "% מצטבר מהפרויקט"];
  hdr.forEach((h, i) => {
    const cell = hRow.getCell(i + 1);
    cell.value = h;
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: COLORS.headerText } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBg } };
    cell.alignment = { horizontal: "center", vertical: "middle", readingOrder: "rtl" };
    cell.border = {
      bottom: { style: "medium", color: { argb: COLORS.headerBorder } },
      right: { style: "thin", color: { argb: COLORS.headerBorder } },
    };
  });

  attorneys.forEach((atty, i) => {
    const rowIdx = attyStart + 1 + i;
    const row = ws.getRow(rowIdx);
    row.height = 22;

    row.getCell(1).value = atty;
    row.getCell(2).value = { formula: `COUNTIF(T$2:T${R},A${rowIdx})` } as ExcelJS.CellFormulaValue;
    row.getCell(3).value = { formula: `IFERROR(SUMIF(T$2:T${R},A${rowIdx},G$2:G${R}),0)` } as ExcelJS.CellFormulaValue;
    row.getCell(3).numFmt = "0.00%";

    [1, 2, 3].forEach((c) => {
      const cell = row.getCell(c);
      cell.font = { name: "Arial", size: 10 };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.attyBg } };
      cell.alignment = { horizontal: c === 1 ? "right" : "center", vertical: "middle", readingOrder: "rtl" };
      cell.border = {
        bottom: { style: "hair", color: { argb: COLORS.rowBorder } },
        right: { style: "hair", color: { argb: COLORS.rowBorder } },
      };
    });
  });
}

// ─── Overview sheet ──────────────────────────────────────────────────────────

function buildOverviewSheet(
  ws: ExcelJS.Worksheet,
  projectName: string,
  parcelRefs: Array<{
    sheetName: string; block: string; parcel: string; street: string;
    totalRows: number; summaryStart: number; totalApts: number;
  }>,
  logoBuffer: Buffer,
  workbook: ExcelJS.Workbook,
) {
  // Title row
  const numCols = OVERVIEW_HEADERS.length;
  ws.getRow(1).height = 64;
  ws.mergeCells(`A1:${colLetter(numCols)}1`);
  const titleCell = ws.getCell("A1");
  titleCell.value = `דוח דיירים – ${projectName}`;
  titleCell.font = { name: "Arial", size: 22, bold: true, color: { argb: COLORS.titleText } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.titleBg } };
  titleCell.alignment = { horizontal: "right", vertical: "middle", readingOrder: "rtl", indent: 1 };

  const logoId = workbook.addImage({ buffer: logoBuffer, extension: "png" });
  ws.addImage(logoId, {
    tl: { col: numCols - 3.4, row: 0.1 },
    ext: { width: 185, height: 60 },
    editAs: "oneCell",
  });

  // Header row
  const headerRow = ws.getRow(2);
  headerRow.values = [undefined, ...OVERVIEW_HEADERS];
  headerRow.height = 34;
  headerRow.eachCell((cell, col) => {
    if (col < 1) return;
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: COLORS.headerText } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.headerBg } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true, readingOrder: "rtl" };
    cell.border = {
      bottom: { style: "medium", color: { argb: COLORS.headerBorder } },
      right: { style: "thin", color: { argb: COLORS.headerBorder } },
    };
  });

  // Data rows (one per parcel)
  const DATA_START = 3;
  parcelRefs.forEach(({ sheetName, block, parcel, street, totalRows: R, summaryStart: s, totalApts }, i) => {
    const rowIdx = DATA_START + i;
    const row = ws.getRow(rowIdx);
    row.height = 22;
    const esc = sheetName.replace(/'/g, "''");

    row.values = [
      undefined,
      block,   // A
      parcel,  // B
      street,  // C
      totalApts, // D
      { formula: `'${esc}'!C${s + 2}` } as ExcelJS.CellFormulaValue,  // E – חתימות
      { formula: `'${esc}'!C${s + 3}` } as ExcelJS.CellFormulaValue,  // F – מלאות
      { formula: `'${esc}'!C${s + 6}` } as ExcelJS.CellFormulaValue,  // G – לא מלאות
      { formula: `IFERROR('${esc}'!C${s + 3}/'${esc}'!C${s + 1},0)` } as ExcelJS.CellFormulaValue, // H – אחוז
    ];

    row.getCell(8).numFmt = "0.00%";

    row.eachCell({ includeEmpty: true }, (cell, col) => {
      if (col < 1) return;
      cell.font = { name: "Arial", size: 10 };
      cell.alignment = { horizontal: col <= 3 ? "right" : "center", vertical: "middle", readingOrder: "rtl" };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowIdx % 2 === 0 ? COLORS.rowEven : COLORS.rowOdd } };
      cell.border = {
        bottom: { style: "hair", color: { argb: COLORS.rowBorder } },
        right: { style: "hair", color: { argb: COLORS.rowBorder } },
      };
    });
  });

  // Summary row
  const summaryRow = DATA_START + parcelRefs.length + 1;
  const N = parcelRefs.length;
  const sr = ws.getRow(summaryRow);
  sr.height = 26;
  sr.values = [
    undefined,
    "סה\"כ",
    "",
    "",
    { formula: `SUM(D${DATA_START}:D${DATA_START + N - 1})` } as ExcelJS.CellFormulaValue,
    { formula: `SUM(E${DATA_START}:E${DATA_START + N - 1})` } as ExcelJS.CellFormulaValue,
    { formula: `SUM(F${DATA_START}:F${DATA_START + N - 1})` } as ExcelJS.CellFormulaValue,
    { formula: `SUM(G${DATA_START}:G${DATA_START + N - 1})` } as ExcelJS.CellFormulaValue,
    { formula: `IFERROR(F${summaryRow}/D${summaryRow},0)` } as ExcelJS.CellFormulaValue,
  ];
  sr.getCell(8).numFmt = "0.00%";

  sr.eachCell({ includeEmpty: true }, (cell, col) => {
    if (col < 1) return;
    cell.font = { name: "Arial", size: 11, bold: true, color: { argb: COLORS.summaryValue } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLORS.summaryBg } };
    cell.alignment = { horizontal: "center", vertical: "middle", readingOrder: "rtl" };
    applySummaryBorder(cell);
  });

  // Column widths
  ws.getColumn(1).width = 10;
  ws.getColumn(2).width = 10;
  ws.getColumn(3).width = 20;
  ws.getColumn(4).width = 14;
  ws.getColumn(5).width = 16;
  ws.getColumn(6).width = 18;
  ws.getColumn(7).width = 18;
  ws.getColumn(8).width = 18;
}

// ─── Utilities ───────────────────────────────────────────────────────────────

function makeSheetName(block: string, parcel: string): string {
  const name = `גוש ${block} חלקה ${parcel}`;
  return name.length > 31 ? name.slice(0, 31) : name;
}

function yesNo(value: boolean | null): string {
  if (value === null) return "";
  return value ? "כן" : "לא";
}

function colLetter(n: number): string {
  let result = "";
  while (n > 0) {
    const mod = (n - 1) % 26;
    result = String.fromCharCode(65 + mod) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function applySummaryBorder(cell: ExcelJS.Cell) {
  cell.border = {
    top: { style: "thin", color: { argb: COLORS.summaryBorder } },
    left: { style: "thin", color: { argb: COLORS.summaryBorder } },
    bottom: { style: "thin", color: { argb: COLORS.summaryBorder } },
    right: { style: "thin", color: { argb: COLORS.summaryBorder } },
  };
}

function autoFitParcelCols(ws: ExcelJS.Worksheet, lastDataRow: number) {
  ws.columns.forEach((column, idx) => {
    const colNum = idx + 1;
    let maxLen = 10;
    for (let r = 1; r <= lastDataRow; r++) {
      const val = ws.getCell(r, colNum).value;
      const text =
        val instanceof Date ? "00/00/0000"
        : typeof val === "object" && val !== null ? JSON.stringify(val)
        : String(val ?? "");
      maxLen = Math.max(maxLen, text.length + 2);
    }
    column.width = Math.min(Math.max(maxLen, 8), 38);
  });
  // Ensure minimum widths for key columns
  const mins: Array<[number, number]> = [[4, 20], [5, 12], [10, 14], [11, 24], [19, 28]];
  for (const [col, min] of mins) {
    const c = ws.getColumn(col);
    c.width = Math.max(c.width ?? 0, min);
  }
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
