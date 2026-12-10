import { jsPDF } from 'jspdf';
import { ImportedLabelRecord, ReferenceItem, SheetSettings } from '../types';
import {
  formatLabelDate,
  shouldInvertTitleBanner,
  shouldShowInspectionHeader,
  shouldShowL460Symbol,
} from '../data/defaultReferences';
import { LABELS_PER_A4_PAGE, paginateLabels } from './excelImport';

interface PdfLabelData {
  name: string;
  quantity: number | null;
  category?: string;
  lotNumber: string;
  dateDisplay: string;
  plantName: string;
}

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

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

function loadImageAsPngDataUrl(src: string, filter: string): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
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
        dataUrl: canvas.toDataURL('image/png'),
        width: w,
        height: h,
      });
    };
    img.src = src;
  });
}

async function preparePdfLogo(settings: SheetSettings): Promise<LoadedImage | null> {
  try {
    if (settings.customLogoDataUrl) {
      const idx = Math.max(
        0,
        Math.min(LOGO_CLARITY_FILTERS.length - 1, Math.round(settings.logoClarity ?? 1))
      );
      return await loadImageAsPngDataUrl(settings.customLogoDataUrl, LOGO_CLARITY_FILTERS[idx]);
    }
    return await loadImageAsPngDataUrl('/epp-logo.png', 'none');
  } catch {
    return null;
  }
}

async function preparePdfSignature(settings: SheetSettings): Promise<LoadedImage | null> {
  if (settings.signatureMode === 'none') return null;
  try {
    if (settings.signatureMode === 'custom' && settings.customSignatureDataUrl) {
      const idx = Math.max(
        0,
        Math.min(
          SIGNATURE_DARKNESS_FILTERS.length - 1,
          Math.round(settings.signatureDarkness ?? 2)
        )
      );
      return await loadImageAsPngDataUrl(
        settings.customSignatureDataUrl,
        SIGNATURE_DARKNESS_FILTERS[idx]
      );
    }
    return await loadImageAsPngDataUrl('/epp-signature.png', 'none');
  } catch {
    return null;
  }
}

/**
 * Draws a single EPP Natur QC label in exact millimeter vector geometry:
 * - Physical sticker cell: 105.0 mm × 74.25 mm (2 cols × 4 rows on A4 210 × 297 mm)
 * - Centered artwork box: 94.0 mm × 62.0 mm (5.5 mm H inset, 6.125 mm V inset)
 */
function drawLabelVector(
  doc: jsPDF,
  colIndex: number,
  rowIndex: number,
  label: PdfLabelData,
  settings: SheetSettings,
  logo: LoadedImage | null,
  signature: LoadedImage | null
): void {
  const cellW = 105.0;
  const cellH = 74.25;
  const cardW = 94.0;
  const cardH = 62.0;

  const x = colIndex * cellW + (cellW - cardW) / 2; // 5.5mm or 110.5mm
  const y = rowIndex * cellH + (cellH - cardH) / 2; // 6.125mm, 80.375mm, 154.625mm, 228.875mm

  const leftColW = cardW * 0.29; // 27.26mm
  const rightColX = x + leftColW;
  const rightColW = cardW - leftColW; // 66.74mm

  // Row heights summing to exact 62.0 mm
  const r1H = 6.5; // Top title banner
  const r2H = 16.0; // 100% REVISADAS + Logo
  const r3H = 5.5; // PLANTA PRODUCTIVA
  const r4H = 8.0; // REF.
  const r5H = 5.5; // LOTE Nº
  const r6H = cardH - (r1H + r2H + r3H + r4H + r5H); // 20.5mm bottom block

  const y1 = y + r1H;
  const y2 = y1 + r2H;
  const y3 = y2 + r3H;
  const y4 = y3 + r4H;
  const y5 = y4 + r5H;
  const yBottom = y + cardH;

  // Clean white card background + crisp black outer frame
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.35);
  doc.rect(x, y, cardW, cardH, 'FD');

  // Horizontal dividers
  doc.setLineWidth(0.26);
  doc.line(x, y1, x + cardW, y1);
  doc.line(x, y2, x + cardW, y2);
  doc.line(x, y3, x + cardW, y3);
  doc.line(x, y4, x + cardW, y4);
  doc.line(x, y5, x + cardW, y5);

  // Vertical divider from Row 3 down to bottom
  doc.line(rightColX, y2, rightColX, yBottom);

  doc.setTextColor(0, 0, 0);

  // Row 1: Top Reference Title Banner (black background + white text for L460 LH/LHD references)
  const invertTitleBanner = shouldInvertTitleBanner(label.category, label.name);
  if (invertTitleBanner) {
    doc.setFillColor(0, 0, 0);
    doc.rect(x, y, cardW, r1H, 'F');
    doc.setTextColor(255, 255, 255);
  } else {
    doc.setTextColor(0, 0, 0);
  }

  const titleText = label.name.toUpperCase();
  let titleFontSize = 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(titleFontSize);
  const maxTitleW = cardW - 4;
  while (doc.getTextWidth(titleText) > maxTitleW && titleFontSize > 6.5) {
    titleFontSize -= 0.4;
    doc.setFontSize(titleFontSize);
  }
  doc.text(titleText, x + 2, y + r1H / 2, { baseline: 'middle', maxWidth: maxTitleW });

  // Reset text color to crisp black for all remaining rows
  doc.setTextColor(0, 0, 0);

  // Row 2: 100% REVISADAS (omitted for MALLAS, HJB, L460, VW216PA) + Orange E.P.P. Natur Logo
  if (shouldShowInspectionHeader(label.category)) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12.5);
    doc.text(settings.inspectionHeader, x + 2, y1 + r2H / 2, { baseline: 'middle' });
  }

  if (logo) {
    const maxLogoH = 13.0;
    const maxLogoW = 36.0;
    const aspect = logo.width / logo.height;
    let drawH = maxLogoH;
    let drawW = drawH * aspect;
    if (drawW > maxLogoW) {
      drawW = maxLogoW;
      drawH = drawW / aspect;
    }
    const logoX = x + cardW - 2.2 - drawW;
    const logoY = y1 + (r2H - drawH) / 2;
    doc.addImage(logo.dataUrl, 'PNG', logoX, logoY, drawW, drawH, 'epp-logo', 'FAST');
  }

  // Row 3: PLANTA PRODUCTIVA | TANGER
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.4);
  doc.text('PLANTA PRODUCTIVA', x + 1.4, y2 + r3H / 2, {
    baseline: 'middle',
    maxWidth: leftColW - 2.4,
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(label.plantName, rightColX + 2, y2 + r3H / 2, {
    baseline: 'middle',
    maxWidth: rightColW - 3.5,
  });

  // Row 4: REF. | Reference Name (supports up to 2 crisp wrapped lines)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('REF.', x + 1.4, y3 + r4H / 2, { baseline: 'middle' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  const refMaxW = rightColW - 4;
  const wrappedRef: string[] = doc.splitTextToSize(label.name, refMaxW).slice(0, 2);
  if (wrappedRef.length === 1) {
    doc.text(wrappedRef[0], rightColX + 2, y3 + r4H / 2, { baseline: 'middle' });
  } else {
    const lineGap = 3.1;
    const firstLineY = y3 + r4H / 2 - lineGap / 2;
    doc.text(wrappedRef[0], rightColX + 2, firstLineY, { baseline: 'middle' });
    doc.text(wrappedRef[1], rightColX + 2, firstLineY + lineGap, { baseline: 'middle' });
  }

  // Row 5: LOTE Nº | Lot Number
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('LOTE Nº', x + 1.4, y4 + r5H / 2, { baseline: 'middle' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(label.lotNumber || '', rightColX + 2, y4 + r5H / 2, {
    baseline: 'middle',
    maxWidth: rightColW - 3.5,
  });

  // Row 6 Left: Pieces Quantity anchored near bottom-center
  const qtyText =
    label.quantity !== null && label.quantity > 0
      ? `${label.quantity}  ${settings.unitLabel}`
      : `___  ${settings.unitLabel}`;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(qtyText, x + leftColW / 2, yBottom - 2.3, {
    align: 'center',
    baseline: 'middle',
    maxWidth: leftColW - 2,
  });

  // Row 6 Right: FECHA Y FIRMA header
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('FECHA Y FIRMA', rightColX + 2, y5 + 2.6, { baseline: 'middle' });

  // Row 6 Right Bottom: Bordered Date Box (42% width × 5.2mm height)
  const dateBoxW = rightColW * 0.42;
  const dateBoxH = 5.2;
  const dateBoxX = x + cardW - dateBoxW;
  const dateBoxY = yBottom - dateBoxH;

  doc.setLineWidth(0.26);
  doc.line(dateBoxX, dateBoxY, x + cardW, dateBoxY);
  doc.line(dateBoxX, dateBoxY, dateBoxX, yBottom);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.text(label.dateDisplay || '', x + cardW - 2, dateBoxY + dateBoxH / 2, {
    align: 'right',
    baseline: 'middle',
    maxWidth: dateBoxW - 3,
  });

  // Row 6 Right Above Date Box: L460 Vector Safety/Regulatory Symbol (ONLY for L460 project)
  if (shouldShowL460Symbol(label.category)) {
    const symRadius = 5.0; // 10.0mm diameter circle centered cleanly above the Date Box
    const symCx = dateBoxX + dateBoxW / 2 - 1.9;
    const symCy = y5 + (dateBoxY - y5) / 2;

    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.46);
    doc.setLineJoin('round');
    doc.setLineCap('round');
    doc.circle(symCx, symCy, symRadius, 'S');

    const dx = symRadius * Math.cos(Math.PI / 6);
    const dyTop = symRadius * Math.sin(Math.PI / 6);
    const topY = symCy - dyTop;
    const leftX = symCx - dx;
    const rightX = symCx + dx;
    const botY = symCy + symRadius;

    doc.triangle(leftX, topY, rightX, topY, symCx, botY, 'S');

    doc.setLineWidth(0.26);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('R', symCx + symRadius + 1.3, botY - 0.1, { baseline: 'bottom' });
  }

  // Row 6 Right Middle: Balanced, Clean Inspector Signature PNG centered in open space
  if (signature) {
    const sigAreaW = rightColW - dateBoxW;
    const maxSigH = 11.0;
    const maxSigW = Math.min(26.0, sigAreaW - 4);
    const sigAspect = signature.width / signature.height;
    let sigH = maxSigH;
    let sigW = sigH * sigAspect;
    if (sigW > maxSigW) {
      sigW = maxSigW;
      sigH = sigW / sigAspect;
    }
    const sigX = rightColX + (sigAreaW - sigW) / 2;
    const sigY = y5 + 4.4 + (r6H - 5.2 - sigH) / 2;
    doc.addImage(signature.dataUrl, 'PNG', sigX, sigY, sigW, sigH, 'epp-sig', 'FAST');
  }
}

async function generateAndDownloadA4Pdf(
  labels: PdfLabelData[],
  settings: SheetSettings,
  fileName: string
): Promise<void> {
  const pages = paginateLabels(labels, LABELS_PER_A4_PAGE);
  if (pages.length === 0) return;

  const [logo, signature] = await Promise.all([
    preparePdfLogo(settings),
    preparePdfSignature(settings),
  ]);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pages.forEach((pageLabels, pageIdx) => {
    if (pageIdx > 0) {
      doc.addPage('a4', 'portrait');
    }

    pageLabels.forEach((label, slotIdx) => {
      const colIndex = slotIdx % 2; // 0 = left, 1 = right
      const rowIndex = Math.floor(slotIdx / 2); // 0..3
      drawLabelVector(doc, colIndex, rowIndex, label, settings, logo, signature);
    });
  });

  // Trigger reliable browser download (works inside iframes and standalone deployments)
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Generates an exact 1-page A4 portrait PDF with 8 identical copies (2 × 4) of the selected reference.
 */
export async function exportSingleReferenceA4Pdf(
  reference: ReferenceItem,
  settings: SheetSettings
): Promise<void> {
  const formattedDate = formatLabelDate(settings.dateISO, settings.dateFormat);
  const labels: PdfLabelData[] = Array.from({ length: LABELS_PER_A4_PAGE }, () => ({
    name: reference.name,
    quantity: reference.quantity,
    category: reference.category,
    lotNumber: settings.lotNumber,
    dateDisplay: formattedDate,
    plantName: settings.plantName,
  }));

  const safeRef = reference.name.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 42);
  await generateAndDownloadA4Pdf(labels, settings, `ETIQUETTES_${safeRef}_A4.pdf`);
}

/**
 * Generates an exact multi-page A4 portrait PDF (8 labels per page, 2 × 4) for imported Excel records.
 */
export async function exportBatchA4Pdf(
  records: ImportedLabelRecord[],
  settings: SheetSettings,
  sourceFileName?: string
): Promise<void> {
  const defaultDate = formatLabelDate(settings.dateISO, settings.dateFormat);
  const labels: PdfLabelData[] = records.map((rec) => ({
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

  await generateAndDownloadA4Pdf(labels, settings, `ETIQUETTES_${baseName}_A4.pdf`);
}
