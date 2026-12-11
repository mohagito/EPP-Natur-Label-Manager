import ExcelJS from 'exceljs';
import { ImportedLabelRecord, ReferenceItem, SheetSettings } from '../types';
import { DEFAULT_REFERENCES, formatLabelDate } from '../data/defaultReferences';

export const LABELS_PER_A4_PAGE = 8;

export interface ExcelImportResult {
  records: ImportedLabelRecord[];
  fileName: string;
  detectedColumns: {
    referenceCol: number;
    quantityCol: number | null;
    lotCol: number | null;
    dateCol: number | null;
    plantCol: number | null;
  };
}

/**
 * Splits any list of label records into exact A4 portrait pages of 8 labels (2 columns × 4 rows)
 * while preserving original record order with zero duplication, skipping, or mixing.
 */
export function paginateLabels<T>(items: T[], perPage: number = LABELS_PER_A4_PAGE): T[][] {
  if (items.length === 0) return [];
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += perPage) {
    pages.push(items.slice(i, i + perPage));
  }
  return pages;
}

function normalizeHeader(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

function extractCellString(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '';
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  if (val instanceof Date) {
    const year = val.getUTCFullYear();
    const month = String(val.getUTCMonth() + 1).padStart(2, '0');
    const day = String(val.getUTCDate()).padStart(2, '0');
    return `${day}/${month}/${year}`;
  }
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if (Array.isArray(obj.richText)) {
      return obj.richText
        .map((part) => (typeof (part as { text?: unknown }).text === 'string' ? (part as { text: string }).text : ''))
        .join('')
        .trim();
    }
    if ('result' in obj && obj.result !== undefined && obj.result !== null) {
      return extractCellString(obj.result);
    }
    if (typeof obj.text === 'string') {
      return obj.text.trim();
    }
  }
  return String(val).trim();
}

function parseQuantity(raw: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^0-9.,-]/g, '').replace(',', '.');
  if (!cleaned) return null;
  const num = Math.round(Number(cleaned));
  return Number.isFinite(num) && num > 0 ? num : null;
}

function formatImportedDate(val: unknown, _settings: SheetSettings): { dateISO?: string; dateDisplay?: string } {
  if (val instanceof Date) {
    const year = val.getUTCFullYear();
    const month = String(val.getUTCMonth() + 1).padStart(2, '0');
    const day = String(val.getUTCDate()).padStart(2, '0');
    const iso = `${year}-${month}-${day}`;
    return { dateISO: iso, dateDisplay: formatLabelDate(iso, 'DD/MM/YYYY') };
  }
  const str = extractCellString(val);
  if (!str) return {};
  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return { dateISO: str, dateDisplay: formatLabelDate(str, 'DD/MM/YYYY') };
  }
  // Normalize unambiguous MM/DD/YYYY strings where the middle segment is > 12 into DD/MM/YYYY
  const slashMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (slashMatch) {
    const first = parseInt(slashMatch[1], 10);
    const second = parseInt(slashMatch[2], 10);
    const year = slashMatch[3];
    if (first <= 12 && second > 12) {
      return {
        dateDisplay: `${String(second).padStart(2, '0')}/${String(first).padStart(2, '0')}/${year}`,
      };
    }
    return {
      dateDisplay: `${String(first).padStart(2, '0')}/${String(second).padStart(2, '0')}/${year}`,
    };
  }
  return { dateDisplay: str };
}

function matchHeaderType(header: string): 'reference' | 'quantity' | 'lot' | 'date' | 'plant' | null {
  const h = normalizeHeader(header);
  if (!h) return null;
  if (
    h === 'REFERENCE' ||
    h === 'REF' ||
    h === 'REFERENCIA' ||
    h === 'REFERENCES' ||
    h === 'PART' ||
    h === 'CODE' ||
    h === 'ARTICLE' ||
    h === 'DESIGNATION' ||
    h === 'NAME' ||
    h.includes('REFERENCE') ||
    h.startsWith('REF ')
  ) {
    return 'reference';
  }
  if (
    h === 'QUANTITY' ||
    h === 'QTY' ||
    h === 'PIEZAS' ||
    h === 'PIECES' ||
    h === 'QTE' ||
    h === 'QUANTITE' ||
    h === 'CANTIDAD' ||
    h === 'PCS' ||
    h.includes('QUANTITY') ||
    h.includes('PIEZAS')
  ) {
    return 'quantity';
  }
  if (h === 'LOTE' || h === 'LOT' || h === 'LOTE N' || h === 'LOTE NO' || h === 'BATCH' || h.startsWith('LOTE')) {
    return 'lot';
  }
  if (h === 'FECHA' || h === 'DATE' || h === 'FECHA Y FIRMA') {
    return 'date';
  }
  if (h === 'PLANTA' || h === 'PLANT' || h === 'PLANTA PRODUCTIVA' || h === 'SITE') {
    return 'plant';
  }
  return null;
}

function parseCsvLines(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  // Detect semicolon vs comma delimiter on the first non-empty line
  const firstLine = text.split(/\r?\n/).find((l) => l.trim().length > 0) ?? '';
  const commaCount = (firstLine.match(/,/g) ?? []).length;
  const semiCount = (firstLine.match(/;/g) ?? []).length;
  const delimiter = semiCount > commaCount ? ';' : ',';

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

function parseMatrixToRecords(
  matrix: unknown[][],
  knownReferences: ReferenceItem[],
  settings: SheetSettings,
  fileName: string
): ExcelImportResult {
  if (matrix.length === 0) {
    throw new Error('The imported file is empty.');
  }

  // Lookup maps so imported sheets inherit saved quantities and project groups
  const knownQtyMap = new Map<string, number>();
  const knownCategoryMap = new Map<string, string>();
  for (const ref of knownReferences) {
    const key = ref.name.trim().toUpperCase();
    if (ref.quantity !== null && ref.quantity > 0) {
      knownQtyMap.set(key, ref.quantity);
    }
    if (ref.category) {
      knownCategoryMap.set(key, ref.category);
    }
  }

  // Scan the first 5 non-empty rows for recognized headers
  let headerRowIdx = -1;
  let referenceCol = 0;
  let quantityCol: number | null = 1;
  let lotCol: number | null = null;
  let dateCol: number | null = null;
  let plantCol: number | null = null;

  const scanLimit = Math.min(matrix.length, 5);
  for (let r = 0; r < scanLimit; r++) {
    const row = matrix[r] ?? [];
    let foundRef: number | null = null;
    let foundQty: number | null = null;
    let foundLot: number | null = null;
    let foundDate: number | null = null;
    let foundPlant: number | null = null;

    for (let c = 0; c < row.length; c++) {
      const text = extractCellString(row[c]);
      const match = matchHeaderType(text);
      if (match === 'reference' && foundRef === null) foundRef = c;
      else if (match === 'quantity' && foundQty === null) foundQty = c;
      else if (match === 'lot' && foundLot === null) foundLot = c;
      else if (match === 'date' && foundDate === null) foundDate = c;
      else if (match === 'plant' && foundPlant === null) foundPlant = c;
    }

    if (foundRef !== null || foundQty !== null) {
      headerRowIdx = r;
      referenceCol = foundRef ?? 0;
      quantityCol = foundQty;
      lotCol = foundLot;
      dateCol = foundDate;
      plantCol = foundPlant;
      break;
    }
  }

  const startRow = headerRowIdx >= 0 ? headerRowIdx + 1 : 0;
  const records: ImportedLabelRecord[] = [];

  for (let r = startRow; r < matrix.length; r++) {
    const row = matrix[r] ?? [];
    const name = extractCellString(row[referenceCol]);
    if (!name) continue;

    // Skip accidental repeated header rows
    if (headerRowIdx >= 0 && matchHeaderType(name) === 'reference') {
      const qtyCheck = quantityCol !== null ? extractCellString(row[quantityCol]) : '';
      if (!qtyCheck || matchHeaderType(qtyCheck) === 'quantity') {
        continue;
      }
    }

    const rawQty = quantityCol !== null ? extractCellString(row[quantityCol]) : '';
    let quantity = parseQuantity(rawQty);
    if (quantity === null) {
      const fallbackQty = knownQtyMap.get(name.trim().toUpperCase());
      if (fallbackQty !== undefined) {
        quantity = fallbackQty;
      }
    }

    const lotNumber = lotCol !== null ? extractCellString(row[lotCol]) : undefined;
    const plantName = plantCol !== null ? extractCellString(row[plantCol]) : undefined;
    const dateParsed =
      dateCol !== null ? formatImportedDate(row[dateCol], settings) : {};

    const category = knownCategoryMap.get(name.trim().toUpperCase());

    records.push({
      id: `imp-${r + 1}-${records.length + 1}`,
      rowNumber: r + 1,
      name,
      quantity,
      category,
      lotNumber: lotNumber || undefined,
      dateISO: dateParsed.dateISO,
      dateDisplay: dateParsed.dateDisplay,
      plantName: plantName || undefined,
    });
  }

  if (records.length === 0) {
    throw new Error('No label records were found in this file. Make sure there is a REFERENCE column.');
  }

  return {
    records,
    fileName,
    detectedColumns: {
      referenceCol,
      quantityCol,
      lotCol,
      dateCol,
      plantCol,
    },
  };
}

/**
 * Parses an uploaded Excel (.xlsx) or CSV file into ordered label records.
 * Each valid row produces exactly one label in exact row order.
 */
export async function importExcelLabelFile(
  file: File,
  knownReferences: ReferenceItem[],
  settings: SheetSettings
): Promise<ExcelImportResult> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.csv')) {
    const text = await file.text();
    const matrix = parseCsvLines(text);
    return parseMatrixToRecords(matrix, knownReferences, settings, file.name);
  }

  const ExcelLib = ExcelJS as unknown as {
    Workbook?: typeof ExcelJS.Workbook;
    default?: { Workbook?: typeof ExcelJS.Workbook };
  };
  const WorkbookCtor = ExcelLib.Workbook ?? ExcelLib.default?.Workbook;
  if (!WorkbookCtor) {
    throw new Error('ExcelJS Workbook loader unavailable.');
  }

  const buffer = await file.arrayBuffer();
  const workbook = new WorkbookCtor();
  await workbook.xlsx.load(buffer);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new Error('This Excel file contains no worksheets.');
  }

  const matrix: unknown[][] = [];
  worksheet.eachRow({ includeEmpty: false }, (row) => {
    const values: unknown[] = [];
    const colCount = Math.max(row.cellCount, 6);
    for (let c = 1; c <= colCount; c++) {
      values.push(row.getCell(c).value);
    }
    if (values.some((v) => extractCellString(v).length > 0)) {
      matrix.push(values);
    }
  });

  return parseMatrixToRecords(matrix, knownReferences, settings, file.name);
}

export interface ProjectCatalogImportResult {
  references: ReferenceItem[];
  projects: string[];
  fileName: string;
}

function isPureNumericQuantity(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  return /^\d+([.,]\d+)?$/.test(trimmed);
}

function isHeaderText(text: string): boolean {
  const h = normalizeHeader(text);
  return (
    h === 'REFERENCE' ||
    h === 'REFERENCES' ||
    h === 'REF' ||
    h === 'REFERENCIA' ||
    h === 'QUANTITY' ||
    h === 'QTY' ||
    h === 'PIEZAS' ||
    h === 'PIECES' ||
    h === 'QTE' ||
    h === 'PROJECT' ||
    h === 'PROJECTS' ||
    h === 'PROJET' ||
    h === 'PROYECTO' ||
    h === 'GROUP' ||
    h === 'CODE' ||
    h === 'DESCRIPTION' ||
    h === 'DESIGNATION' ||
    h === 'PART NUMBER'
  );
}

/**
 * Extracts unique non-empty cell values from an ExcelJS row while skipping slave merged cells
 * (e.g., VW216PA where columns A:D are merged for the reference name and column E holds quantity).
 */
function extractUniqueRowCells(row: ExcelJS.Row): string[] {
  const values: string[] = [];
  const maxCol = Math.min(Math.max(row.cellCount, 8), 20);
  for (let c = 1; c <= maxCol; c++) {
    const cell = row.getCell(c);
    // Skip slave cells inside horizontal/vertical merges so merged labels aren't duplicated
    if (cell.isMerged && cell.master && cell.master !== cell) {
      continue;
    }
    const str = extractCellString(cell.value);
    if (str.length > 0) {
      values.push(str);
    }
  }
  return values;
}

/**
 * Imports a master catalog Excel workbook (.xlsx or .csv) organized by projects:
 * - Multi-sheet .xlsx: Each worksheet tab name becomes a Project group (e.g., POMOS, CODERAS,
 *   BVA, GALAXY, SACOS, MALLAS, HJB, L460, VW216PA). Automatically handles 2-column sheets,
 *   3-column code+description+qty sheets (like L460), and merged-column sheets (like VW216PA).
 * - Single-sheet .xlsx or .csv: Detects an optional PROJECT column, or uses the sheet/file name.
 */
export async function importProjectCatalogExcel(file: File): Promise<ProjectCatalogImportResult> {
  const lower = file.name.toLowerCase();
  const references: ReferenceItem[] = [];
  const projectSet = new Set<string>();
  let counter = 1;

  if (lower.endsWith('.csv')) {
    const text = await file.text();
    const rows = parseCsvLines(text);
    if (rows.length === 0) {
      throw new Error('The uploaded CSV file is empty.');
    }

    const firstRow = rows[0] ?? [];
    let projectCol: number | null = null;
    let refCol = 0;
    let qtyCol: number | null = 1;
    let startRow = 0;

    firstRow.forEach((cell, idx) => {
      const h = normalizeHeader(cell);
      if (h === 'PROJECT' || h === 'PROJET' || h === 'PROYECTO' || h === 'GROUP' || h === 'CATEGORY') {
        projectCol = idx;
        startRow = 1;
      } else if (matchHeaderType(cell) === 'reference') {
        refCol = idx;
        startRow = 1;
      } else if (matchHeaderType(cell) === 'quantity') {
        qtyCol = idx;
        startRow = 1;
      }
    });

    const fallbackProject = file.name.replace(/\.[^.]+$/, '').trim().toUpperCase() || 'GENERAL';

    for (let r = startRow; r < rows.length; r++) {
      const row = rows[r] ?? [];
      const name = (row[refCol] ?? '').trim();
      if (!name) continue;
      const project =
        projectCol !== null && row[projectCol]?.trim()
          ? row[projectCol].trim().toUpperCase()
          : fallbackProject;
      const qty = qtyCol !== null ? parseQuantity(row[qtyCol] ?? '') : null;

      projectSet.add(project);
      references.push({
        id: `cat-${counter++}`,
        name,
        quantity: qty,
        category: project,
      });
    }

    if (references.length === 0) {
      throw new Error('No references were found in this CSV file.');
    }

    return {
      references,
      projects: Array.from(projectSet),
      fileName: file.name,
    };
  }

  const ExcelLib = ExcelJS as unknown as {
    Workbook?: typeof ExcelJS.Workbook;
    default?: { Workbook?: typeof ExcelJS.Workbook };
  };
  const WorkbookCtor = ExcelLib.Workbook ?? ExcelLib.default?.Workbook;
  if (!WorkbookCtor) {
    throw new Error('ExcelJS Workbook loader unavailable.');
  }

  const buffer = await file.arrayBuffer();
  const workbook = new WorkbookCtor();
  await workbook.xlsx.load(buffer);

  if (workbook.worksheets.length === 0) {
    throw new Error('This Excel workbook contains no sheets.');
  }

  // Check if single-sheet workbook has an explicit PROJECT column
  if (workbook.worksheets.length === 1) {
    const ws = workbook.worksheets[0];
    const firstRowCells: string[] = [];
    const headerRow = ws.getRow(1);
    for (let c = 1; c <= Math.min(Math.max(headerRow.cellCount, 6), 15); c++) {
      firstRowCells.push(extractCellString(headerRow.getCell(c).value));
    }
    const projectColIdx = firstRowCells.findIndex((txt) => {
      const h = normalizeHeader(txt);
      return h === 'PROJECT' || h === 'PROJET' || h === 'PROYECTO' || h === 'GROUP' || h === 'CATEGORY';
    });

    if (projectColIdx >= 0) {
      let refColIdx = firstRowCells.findIndex((txt) => matchHeaderType(txt) === 'reference');
      let qtyColIdx = firstRowCells.findIndex((txt) => matchHeaderType(txt) === 'quantity');
      if (refColIdx < 0) refColIdx = projectColIdx === 0 ? 1 : 0;
      if (qtyColIdx < 0) qtyColIdx = Math.max(projectColIdx, refColIdx) + 1;

      ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
        if (rowNumber === 1) return;
        const project = extractCellString(row.getCell(projectColIdx + 1).value).toUpperCase() || 'GENERAL';
        const name = extractCellString(row.getCell(refColIdx + 1).value);
        if (!name) return;
        const qty = parseQuantity(extractCellString(row.getCell(qtyColIdx + 1).value));
        projectSet.add(project);
        references.push({
          id: `cat-${counter++}`,
          name,
          quantity: qty,
          category: project,
        });
      });

      if (references.length > 0) {
        return {
          references,
          projects: Array.from(projectSet),
          fileName: file.name,
        };
      }
    }
  }

  // Multi-sheet workbook (or single sheet without PROJECT column): each tab = 1 Project!
  for (const ws of workbook.worksheets) {
    const projectName = ws.name.trim().toUpperCase() || 'GENERAL';
    const seenInSheet = new Set<string>();

    ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      const nonEmpty = extractUniqueRowCells(row);
      if (nonEmpty.length === 0) return;

      // Skip header rows on row 1 (e.g., REFERENCE | QUANTITY)
      if (rowNumber === 1 && nonEmpty.every((v) => isHeaderText(v))) {
        return;
      }

      let nameParts: string[];
      let quantity: number | null = null;

      if (nonEmpty.length >= 2 && isPureNumericQuantity(nonEmpty[nonEmpty.length - 1])) {
        quantity = parseQuantity(nonEmpty[nonEmpty.length - 1]);
        nameParts = nonEmpty.slice(0, -1);
      } else {
        // Row has reference name only (blank quantity cell, e.g. SF006266)
        nameParts = nonEmpty;
        quantity = null;
      }

      const name = nameParts.join(' ').replace(/\s+/g, ' ').trim();
      if (!name || isHeaderText(name)) return;

      const dedupeKey = name.toUpperCase();
      if (seenInSheet.has(dedupeKey)) return;
      seenInSheet.add(dedupeKey);

      projectSet.add(projectName);
      references.push({
        id: `cat-${projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${counter++}`,
        name,
        quantity,
        category: projectName,
      });
    });
  }

  if (references.length === 0) {
    throw new Error('No references were found in this Excel workbook.');
  }

  return {
    references,
    projects: Array.from(projectSet),
    fileName: file.name,
  };
}

/**
 * Generates and downloads a ready-to-import 16-record Excel (.xlsx) sample file
 * (Page 1: records 1–8, Page 2: records 9–16) compatible with LabelManager.
 */
export async function downloadSample16RecordExcel(settings: SheetSettings): Promise<void> {
  const ExcelLib = ExcelJS as unknown as {
    Workbook?: typeof ExcelJS.Workbook;
    default?: { Workbook?: typeof ExcelJS.Workbook };
  };
  const WorkbookCtor = ExcelLib.Workbook ?? ExcelLib.default?.Workbook;
  if (!WorkbookCtor) {
    throw new Error('ExcelJS Workbook constructor unavailable.');
  }

  const workbook = new WorkbookCtor();
  workbook.creator = 'EPP Natur Label Manager';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Labels_16_Sample');
  sheet.columns = [
    { header: 'REFERENCE', key: 'reference', width: 52 },
    { header: 'QUANTITY', key: 'quantity', width: 12 },
    { header: 'LOTE', key: 'lote', width: 12 },
    { header: 'FECHA', key: 'fecha', width: 14 },
    { header: 'PLANTA', key: 'planta', width: 14 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1E293B' },
  };
  headerRow.height = 22;

  const formattedDate = formatLabelDate(settings.dateISO, settings.dateFormat);
  const sampleRefs = DEFAULT_REFERENCES.slice(0, 16);

  sampleRefs.forEach((ref, index) => {
    sheet.addRow({
      reference: ref.name,
      quantity: ref.quantity ?? 25,
      lote: `${settings.lotNumber || '55/11'}-${String(index + 1).padStart(2, '0')}`,
      fecha: formattedDate,
      planta: settings.plantName || 'TANGER',
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'LabelManager_Sample_16_Records.xlsx';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
