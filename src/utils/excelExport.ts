import ExcelJS from 'exceljs';
import { ImportedLabelRecord, ReferenceItem, SheetSettings } from '../types';
import {
  formatLabelDate,
  shouldInvertTitleBanner,
  shouldShowInspectionHeader,
  shouldShowL460Symbol,
} from '../data/defaultReferences';
import { L460_SYMBOL_SVG } from '../components/EppAssets';
import { LABELS_PER_A4_PAGE, paginateLabels } from './excelImport';

const DEFAULT_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="660" height="228" viewBox="0 0 220 76" fill="none">
  <path d="M36 25C58 8 92 2 126 11C137 14 146 21 151 28L108 38C101 26 83 22 61 27L36 25Z" fill="#0024E6"/>
  <path d="M114 35C138 18 168 12 197 19C205 21 211 26 214 33L182 47C178 35 162 31 139 38L114 35Z" fill="#0024E6"/>
  <path d="M52 29C84 18 118 17 145 27" stroke="#0024E6" stroke-width="2.2" stroke-linecap="round" opacity="0.7"/>
  <text x="18" y="46" fill="#1E293B" font-family="Georgia, 'Times New Roman', serif" font-weight="600" font-size="16" letter-spacing="1.6" transform="scale(1.18, 0.95)">EPP</text>
  <text x="16" y="69" fill="#0F172A" font-family="Georgia, 'Times New Roman', serif" font-weight="600" font-size="19" letter-spacing="3" transform="scale(1.14, 0.98)">NATUR</text>
  <text x="151" y="67" fill="#0F172A" font-family="Georgia, 'Times New Roman', serif" font-weight="600" font-size="10.5" letter-spacing="0.8">MAROC</text>
</svg>`;

const DEFAULT_SIGNATURE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="390" height="174" viewBox="0 0 130 58" fill="none">
  <path d="M57 12C39 14 14 27 11 38C9 45 21 44 37 37C52 30 76 14 82 14C86 14 75 26 67 34C61 40 53 45 55 46C58 47 71 33 78 29C84 26 83 34 86 35C90 36 96 29 94 34C91 40 79 49 69 53" stroke="#7E8EC9" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M36 42C51 37 74 30 92 27" stroke="#7E8EC9" stroke-width="1.2" stroke-linecap="round" opacity="0.65"/>
</svg>`;

const LOGO_CLARITY_FILTERS = [
  'none',
  'contrast(1.1) saturate(1.1)',
  'contrast(1.25) saturate(1.25)',
  'contrast(1.5) saturate(1.5)',
];

const SIGNATURE_DARKNESS_FILTERS = [
  'none',
  'contrast(1.25) brightness(0.95) saturate(1.25)',
  'contrast(1.5) brightness(0.9) saturate(1.5)',
  'contrast(2) brightness(0.75) saturate(1.5)',
  'contrast(2) brightness(0.55) saturate(2)',
];

interface RenderedPng {
  base64: string;
  width: number;
  height: number;
}

interface PrintableLabelData {
  name: string;
  quantity: number | null;
  category?: string;
  lotNumber: string;
  dateDisplay: string;
  plantName: string;
}

function renderSourceToPng(src: string, filter: string): Promise<RenderedPng> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => reject(new Error('Failed to render image for Excel export'));
    img.onload = () => {
      const w = Math.max(1, img.naturalWidth || img.width);
      const h = Math.max(1, img.naturalHeight || img.height);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (filter && filter !== 'none') {
        ctx.filter = filter;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve({
        base64: canvas.toDataURL('image/png'),
        width: w,
        height: h,
      });
    };
    img.src = src;
  });
}

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function prepareLogoPng(settings: SheetSettings): Promise<RenderedPng> {
  const clarityIdx = Math.max(
    0,
    Math.min(LOGO_CLARITY_FILTERS.length - 1, Math.round(settings.logoClarity ?? 1))
  );
  if (settings.customLogoDataUrl) {
    return renderSourceToPng(settings.customLogoDataUrl, LOGO_CLARITY_FILTERS[clarityIdx]);
  }
  try {
    return await renderSourceToPng('/epp-logo.png', 'none');
  } catch {
    return renderSourceToPng(svgToDataUrl(DEFAULT_LOGO_SVG), 'none');
  }
}

async function prepareSignaturePng(settings: SheetSettings): Promise<RenderedPng | null> {
  if (settings.signatureMode === 'none') {
    return null;
  }
  const darkIdx = Math.max(
    0,
    Math.min(SIGNATURE_DARKNESS_FILTERS.length - 1, Math.round(settings.signatureDarkness ?? 2))
  );
  if (settings.signatureMode === 'custom' && settings.customSignatureDataUrl) {
    return renderSourceToPng(
      settings.customSignatureDataUrl,
      SIGNATURE_DARKNESS_FILTERS[darkIdx]
    );
  }
  try {
    return await renderSourceToPng('/epp-signature.png', 'none');
  } catch {
    return renderSourceToPng(svgToDataUrl(DEFAULT_SIGNATURE_SVG), 'none');
  }
}

const THIN_BLACK: Partial<ExcelJS.Border> = {
  style: 'thin',
  color: { argb: 'FF000000' },
};

const WHITE_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFFFFFF' },
};

const BLACK_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF000000' },
};

async function buildAndDownloadStyledWorkbook(
  labels: PrintableLabelData[],
  settings: SheetSettings,
  downloadFileName: string
): Promise<void> {
  const ExcelLib = ExcelJS as unknown as {
    Workbook?: typeof ExcelJS.Workbook;
    default?: { Workbook?: typeof ExcelJS.Workbook };
  };
  const WorkbookCtor = ExcelLib.Workbook ?? ExcelLib.default?.Workbook;
  if (!WorkbookCtor) {
    throw new Error('ExcelJS Workbook constructor could not be loaded.');
  }

  const pages = paginateLabels(labels, LABELS_PER_A4_PAGE);
  const pageCount = Math.max(1, pages.length);

  const workbook = new WorkbookCtor();
  workbook.creator = 'EPP Natur Label Manager';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Etiquettes', {
    views: [{ showGridLines: true }],
    pageSetup: {
      paperSize: 9, // A4 (210mm × 297mm)
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: pageCount,
      horizontalCentered: true,
      verticalCentered: true,
      margins: {
        left: 0.2,
        right: 0.2,
        top: 0.2,
        bottom: 0.2,
        header: 0,
        footer: 0,
      },
    },
  });

  // Balanced A4 portrait 2-column geometry (A-D left sticker, E center spacer, F-I right sticker)
  sheet.columns = [
    { key: 'A', width: 17.5 },
    { key: 'B', width: 13.5 },
    { key: 'C', width: 13.5 },
    { key: 'D', width: 19 },
    { key: 'E', width: 3.5 },
    { key: 'F', width: 17.5 },
    { key: 'G', width: 13.5 },
    { key: 'H', width: 13.5 },
    { key: 'I', width: 19 },
  ];

  // Prepare crisp embedded PNGs for logo, signature, and L460 symbol (if needed)
  const needsL460Symbol = labels.some((l) => shouldShowL460Symbol(l.category));
  const [logoPng, signaturePng, l460SymbolPng] = await Promise.all([
    prepareLogoPng(settings),
    prepareSignaturePng(settings),
    needsL460Symbol ? renderSourceToPng(svgToDataUrl(L460_SYMBOL_SVG), 'none') : Promise.resolve(null),
  ]);

  const stripDataPrefix = (dataUrl: string) =>
    dataUrl.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');

  const logoImageId = workbook.addImage({
    base64: stripDataPrefix(logoPng.base64),
    extension: 'png',
  });

  const signatureImageId = signaturePng
    ? workbook.addImage({
        base64: stripDataPrefix(signaturePng.base64),
        extension: 'png',
      })
    : null;

  const l460SymbolImageId = l460SymbolPng
    ? workbook.addImage({
        base64: stripDataPrefix(l460SymbolPng.base64),
        extension: 'png',
      })
    : null;

  // Calculate crisp pixel dimensions for logo and signature preserving aspect ratio
  const logoSizeStep = Math.max(0, Math.min(8, Math.round(settings.logoSize ?? 4)));
  const logoHeightPx = 34 + logoSizeStep * 4.5;
  const logoAspect = logoPng.width / logoPng.height;
  let finalLogoH = Math.min(58, Math.round(logoHeightPx));
  let finalLogoW = Math.round(finalLogoH * logoAspect);
  if (finalLogoW > 175) {
    finalLogoW = 175;
    finalLogoH = Math.max(20, Math.round(finalLogoW / logoAspect));
  }

  let finalSigW = 0;
  let finalSigH = 0;
  if (signaturePng) {
    const sigSizeStep = Math.max(0, Math.min(8, Math.round(settings.signatureSize ?? 3)));
    const sigHeightPx = 30 + sigSizeStep * 3.5;
    const sigAspect = signaturePng.width / signaturePng.height;
    finalSigH = Math.min(44, Math.round(sigHeightPx));
    finalSigW = Math.round(finalSigH * sigAspect);
    if (finalSigW > 115) {
      finalSigW = 115;
      finalSigH = Math.max(18, Math.round(finalSigW / sigAspect));
    }
  }

  const getColLetter = (col1Based: number) => String.fromCharCode(64 + col1Based);

  const renderLabelBlock = (
    baseRow: number,
    startCol1Based: number,
    labelData: PrintableLabelData
  ) => {
    const c1 = getColLetter(startCol1Based); // A or F
    const c2 = getColLetter(startCol1Based + 1); // B or G
    const c3 = getColLetter(startCol1Based + 2); // C or H
    const c4 = getColLetter(startCol1Based + 3); // D or I

    const qtyText =
      labelData.quantity !== null && labelData.quantity > 0
        ? `${labelData.quantity}  ${settings.unitLabel}`
        : `___  ${settings.unitLabel}`;

    // Paint clean white background across all 12 rows x 4 columns of the label
    for (let rOffset = 0; rOffset < 12; rOffset++) {
      const r = baseRow + rOffset;
      for (let cOffset = 0; cOffset < 4; cOffset++) {
        const cell = sheet.getCell(r, startCol1Based + cOffset);
        cell.fill = WHITE_FILL;
      }
    }

    // Row +0: Top Reference Title Banner (merged c1:c4)
    const invertTitleBanner = shouldInvertTitleBanner(labelData.category, labelData.name);
    sheet.mergeCells(`${c1}${baseRow}:${c4}${baseRow}`);
    const titleCell = sheet.getCell(`${c1}${baseRow}`);
    titleCell.value = labelData.name;
    titleCell.font = {
      name: 'Calibri',
      size: 11,
      bold: true,
      color: { argb: invertTitleBanner ? 'FFFFFFFF' : 'FF000000' },
    };
    if (invertTitleBanner) {
      titleCell.fill = BLACK_FILL;
    }
    titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 0 };
    titleCell.border = {
      top: THIN_BLACK,
      bottom: THIN_BLACK,
      left: THIN_BLACK,
      right: THIN_BLACK,
    };

    // Rows +1..+4: 100% REVISADAS (omitted for MALLAS, HJB, L460, VW216PA) + Logo area
    sheet.mergeCells(`${c1}${baseRow + 1}:${c4}${baseRow + 4}`);
    const revCell = sheet.getCell(`${c1}${baseRow + 1}`);
    revCell.value = shouldShowInspectionHeader(labelData.category) ? settings.inspectionHeader : '';
    revCell.font = { name: 'Calibri', size: 14, bold: false, color: { argb: 'FF000000' } };
    revCell.alignment = { vertical: 'middle', horizontal: 'left' };
    revCell.border = {
      top: THIN_BLACK,
      bottom: THIN_BLACK,
      left: THIN_BLACK,
      right: THIN_BLACK,
    };

    // Row +5: PLANTA PRODUCTIVA | Plant Name
    const plantLabelCell = sheet.getCell(`${c1}${baseRow + 5}`);
    plantLabelCell.value = 'PLANTA PRODUCTIVA';
    plantLabelCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF000000' } };
    plantLabelCell.alignment = { vertical: 'middle', horizontal: 'left' };
    plantLabelCell.border = {
      top: THIN_BLACK,
      bottom: THIN_BLACK,
      left: THIN_BLACK,
      right: THIN_BLACK,
    };

    sheet.mergeCells(`${c2}${baseRow + 5}:${c4}${baseRow + 5}`);
    const plantValCell = sheet.getCell(`${c2}${baseRow + 5}`);
    plantValCell.value = labelData.plantName;
    plantValCell.font = { name: 'Calibri', size: 11, bold: false, color: { argb: 'FF000000' } };
    plantValCell.alignment = { vertical: 'middle', horizontal: 'left' };
    plantValCell.border = {
      top: THIN_BLACK,
      bottom: THIN_BLACK,
      left: THIN_BLACK,
      right: THIN_BLACK,
    };

    // Row +6: REF. | Reference Name
    const refLabelCell = sheet.getCell(`${c1}${baseRow + 6}`);
    refLabelCell.value = 'REF.';
    refLabelCell.font = { name: 'Calibri', size: 10.5, bold: false, color: { argb: 'FF000000' } };
    refLabelCell.alignment = { vertical: 'middle', horizontal: 'left' };
    refLabelCell.border = {
      top: THIN_BLACK,
      bottom: THIN_BLACK,
      left: THIN_BLACK,
      right: THIN_BLACK,
    };

    sheet.mergeCells(`${c2}${baseRow + 6}:${c4}${baseRow + 6}`);
    const refValCell = sheet.getCell(`${c2}${baseRow + 6}`);
    refValCell.value = labelData.name;
    refValCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF000000' } };
    refValCell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    refValCell.border = {
      top: THIN_BLACK,
      bottom: THIN_BLACK,
      left: THIN_BLACK,
      right: THIN_BLACK,
    };

    // Row +7: LOTE Nº | Lot Number
    const lotLabelCell = sheet.getCell(`${c1}${baseRow + 7}`);
    lotLabelCell.value = 'LOTE Nº';
    lotLabelCell.font = { name: 'Calibri', size: 10.5, bold: false, color: { argb: 'FF000000' } };
    lotLabelCell.alignment = { vertical: 'middle', horizontal: 'left' };
    lotLabelCell.border = {
      top: THIN_BLACK,
      bottom: THIN_BLACK,
      left: THIN_BLACK,
      right: THIN_BLACK,
    };

    sheet.mergeCells(`${c2}${baseRow + 7}:${c4}${baseRow + 7}`);
    const lotValCell = sheet.getCell(`${c2}${baseRow + 7}`);
    lotValCell.value = labelData.lotNumber;
    lotValCell.font = { name: 'Calibri', size: 11, bold: false, color: { argb: 'FF000000' } };
    lotValCell.alignment = { vertical: 'middle', horizontal: 'left' };
    lotValCell.border = {
      top: THIN_BLACK,
      bottom: THIN_BLACK,
      left: THIN_BLACK,
      right: THIN_BLACK,
    };

    // Rows +8..+11: Bottom Quantity (left) + FECHA Y FIRMA + Signature + Bordered Date cell (right)
    for (let rOffset = 8; rOffset <= 11; rOffset++) {
      const r = baseRow + rOffset;
      sheet.getCell(r, startCol1Based).border = {
        top: rOffset === 8 ? THIN_BLACK : undefined,
        left: THIN_BLACK,
        right: THIN_BLACK,
        bottom: rOffset === 11 ? THIN_BLACK : undefined,
      };
      if (rOffset > 8) {
        sheet.getCell(r, startCol1Based + 1).border = {
          left: THIN_BLACK,
          bottom: rOffset === 11 ? THIN_BLACK : undefined,
        };
        sheet.getCell(r, startCol1Based + 2).border = {
          bottom: rOffset === 11 ? THIN_BLACK : undefined,
        };
      }
      sheet.getCell(r, startCol1Based + 3).border = {
        top: rOffset === 8 ? THIN_BLACK : undefined,
        right: THIN_BLACK,
        bottom: rOffset === 11 ? THIN_BLACK : undefined,
      };
    }

    // Quantity cell at bottom of left column (Row +11)
    const qtyCell = sheet.getCell(`${c1}${baseRow + 11}`);
    qtyCell.value = qtyText;
    qtyCell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF000000' } };
    qtyCell.alignment = { vertical: 'middle', horizontal: 'center' };

    // FECHA Y FIRMA header at Row +8, Col 2..3
    sheet.mergeCells(`${c2}${baseRow + 8}:${c3}${baseRow + 8}`);
    const fechaLabelCell = sheet.getCell(`${c2}${baseRow + 8}`);
    fechaLabelCell.value = 'FECHA Y FIRMA';
    fechaLabelCell.font = { name: 'Calibri', size: 10, bold: false, color: { argb: 'FF000000' } };
    fechaLabelCell.alignment = { vertical: 'middle', horizontal: 'left' };
    fechaLabelCell.border = {
      top: THIN_BLACK,
      left: THIN_BLACK,
    };

    // Bordered Date box at bottom-right cell (Row +11, Col 4)
    const dateCell = sheet.getCell(`${c4}${baseRow + 11}`);
    dateCell.value = labelData.dateDisplay;
    dateCell.font = { name: 'Calibri', size: 10.5, bold: false, color: { argb: 'FF000000' } };
    dateCell.alignment = { vertical: 'middle', horizontal: 'right' };
    dateCell.border = {
      top: THIN_BLACK,
      left: THIN_BLACK,
      right: THIN_BLACK,
      bottom: THIN_BLACK,
    };

    // 0-indexed anchors for embedded images inside this label block
    const baseCol0 = startCol1Based - 1;
    const baseRow0 = baseRow - 1;

    // Embed L460 safety/regulatory symbol directly above the Date box (col 4, rows +8..+10) ONLY for L460 labels
    if (l460SymbolImageId !== null && shouldShowL460Symbol(labelData.category)) {
      sheet.addImage(l460SymbolImageId, {
        tl: {
          col: baseCol0 + 3.25,
          row: baseRow0 + 8.15,
        },
        ext: {
          width: 58,
          height: 44,
        },
        editAs: 'oneCell',
      });
    }

    // Embed Logo PNG right-aligned in rows +1..+4 (0-indexed anchor)
    const colSpanForLogo = Math.min(1.85, finalLogoW / 108);
    const logoColAnchor = baseCol0 + 3.9 - colSpanForLogo;
    const logoRowOffset = (settings.logoOffsetY ?? 0) * 0.16;
    const logoRowCenterOffset = Math.max(0.15, (4 - finalLogoH / 18) / 2);

    sheet.addImage(logoImageId, {
      tl: {
        col: Math.max(baseCol0 + 1.85, logoColAnchor),
        row: Math.max(baseRow0 + 1.05, baseRow0 + 1 + logoRowCenterOffset + logoRowOffset),
      },
      ext: {
        width: finalLogoW,
        height: finalLogoH,
      },
      editAs: 'oneCell',
    });

    // Embed Signature PNG inside FECHA Y FIRMA (rows +9..+11, col 2)
    if (signatureImageId !== null && finalSigW > 0 && finalSigH > 0) {
      const sigRowOffset = (settings.signatureOffsetY ?? 0) * 0.14;
      const sigRowAnchor = Math.max(
        baseRow0 + 8.75,
        baseRow0 + 9.05 + (3 - finalSigH / 19) / 2 + sigRowOffset
      );

      sheet.addImage(signatureImageId, {
        tl: {
          col: baseCol0 + 1.12,
          row: sigRowAnchor,
        },
        ext: {
          width: finalSigW,
          height: finalSigH,
        },
        editAs: 'oneCell',
      });
    }
  };

  // Render pages of 8 labels (4 rows × 2 columns per A4 portrait page)
  let currentRow = 1;
  pages.forEach((pageLabels, pageIndex) => {
    // Always lay out 4 row pairs per A4 page for consistent physical sticker geometry
    for (let pairIdx = 0; pairIdx < 4; pairIdx++) {
      const leftLabel = pageLabels[pairIdx * 2];
      const rightLabel = pageLabels[pairIdx * 2 + 1];
      const baseRow = currentRow;

      // Consistent 12-row label heights (~170pt total = ~60mm)
      sheet.getRow(baseRow).height = 17; // Title bar
      sheet.getRow(baseRow + 1).height = 11; // Logo top
      sheet.getRow(baseRow + 2).height = 13; // Logo mid
      sheet.getRow(baseRow + 3).height = 14; // 100% REVISADAS
      sheet.getRow(baseRow + 4).height = 11; // Logo bottom
      sheet.getRow(baseRow + 5).height = 15; // PLANTA PRODUCTIVA
      sheet.getRow(baseRow + 6).height = 16; // REF.
      sheet.getRow(baseRow + 7).height = 15; // LOTE Nº
      sheet.getRow(baseRow + 8).height = 13; // FECHA Y FIRMA
      sheet.getRow(baseRow + 9).height = 15; // Signature
      sheet.getRow(baseRow + 10).height = 15; // Signature
      sheet.getRow(baseRow + 11).height = 15; // PIEZAS + Date box

      if (leftLabel) {
        renderLabelBlock(baseRow, 1, leftLabel);
      }
      if (rightLabel) {
        renderLabelBlock(baseRow, 6, rightLabel);
      }

      currentRow += 12;

      // Equal vertical spacing between rows within the A4 page
      if (pairIdx < 3) {
        sheet.getRow(currentRow).height = 14;
        sheet.getRow(currentRow + 1).height = 14;
        currentRow += 2;
      }
    }

    // Explicit page break after every 8-label A4 page (except the last page)
    if (pageIndex < pages.length - 1) {
      sheet.getRow(currentRow - 1).addPageBreak();
    }
  });

  // Write binary .xlsx and trigger browser download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = downloadFileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exports a single-reference 8-label (2×4) A4 portrait Excel workbook.
 */
export async function exportStyledExcelWorkbook(
  reference: ReferenceItem,
  settings: SheetSettings
): Promise<void> {
  const formattedDate = formatLabelDate(settings.dateISO, settings.dateFormat);
  const count = settings.labelsPerSheet || LABELS_PER_A4_PAGE;
  const labels: PrintableLabelData[] = Array.from({ length: count }, () => ({
    name: reference.name,
    quantity: reference.quantity,
    category: reference.category,
    lotNumber: settings.lotNumber,
    dateDisplay: formattedDate,
    plantName: settings.plantName,
  }));

  const safeRef = reference.name.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 42);
  await buildAndDownloadStyledWorkbook(labels, settings, `ETIQUETTES_${safeRef}.xlsx`);
}

/**
 * Exports an imported multi-record batch into a multi-page A4 portrait Excel workbook
 * with exactly 8 labels (2 columns × 4 rows) per A4 page.
 */
export async function exportBatchStyledExcelWorkbook(
  records: ImportedLabelRecord[],
  settings: SheetSettings,
  sourceFileName?: string
): Promise<void> {
  const defaultDate = formatLabelDate(settings.dateISO, settings.dateFormat);
  const labels: PrintableLabelData[] = records.map((rec) => ({
    name: rec.name,
    quantity: rec.quantity,
    category: rec.category,
    lotNumber: rec.lotNumber || settings.lotNumber,
    dateDisplay: rec.dateDisplay || defaultDate,
    plantName: rec.plantName || settings.plantName,
  }));

  const baseName = sourceFileName
    ? sourceFileName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 32)
    : `BATCH_${records.length}_LABELS`;

  await buildAndDownloadStyledWorkbook(labels, settings, `ETIQUETTES_${baseName}.xlsx`);
}
