import { DateFormatOption, ReferenceItem, SheetSettings } from '../types';

export const STORAGE_KEYS = {
  REFERENCES: 'epp_natur_references_v2',
  SETTINGS: 'epp_natur_settings_v1',
  SELECTED_REF_ID: 'epp_natur_selected_ref_id_v1',
} as const;

export const DEFAULT_REFERENCES: ReferenceItem[] = [
  { id: 'ref-01', name: 'SF013854 CLIO SPORT TEP GEN 1', quantity: 105, category: 'CLIO / CMFB' },
  { id: 'ref-02', name: 'SF002535 CORPS GUINE POME CMFB', quantity: 105, category: 'CLIO / CMFB' },
  { id: 'ref-03', name: 'SF013735 CORPS TEP POM CMFB GEN1', quantity: 105, category: 'CLIO / CMFB' },
  { id: 'ref-04', name: 'SF00137636 CORPS GAINE POM CLIO GEN 2 TEP', quantity: 105, category: 'CLIO / CMFB' },
  { id: 'ref-05', name: 'SF0017134 CORPS GAINE POM CLIO 2 GENRACION+ANILLO', quantity: 105, category: 'CLIO / ANILLO' },
  { id: 'ref-06', name: 'SF0017132 CORPS TEP POM CMFB GEN1+ANILLO', quantity: 105, category: 'CLIO / ANILLO' },
  { id: 'ref-07', name: 'SF0017133 CORPS GAINE POM CLIO GEN 2 TEP+ANILLO', quantity: 105, category: 'CLIO / ANILLO' },
  { id: 'ref-08', name: 'SF 006021 BOULET T5 ALOURDE GAINE CUIR ZR (L005 HZR)', quantity: 30, category: 'BOULE / BOULET' },
  { id: 'ref-09', name: 'SF 006173 BOULET T5 ALOURDE GAINE CUIR ZD', quantity: 30, category: 'BOULE / BOULET' },
  { id: 'ref-10', name: 'SF 006102 BOULE ML 5C D9 - Z8 (X7 MISTRAL)', quantity: 90, category: 'BOULE / BOULET' },
  { id: 'ref-11', name: 'SF 006104 BOULE ML 5C D9 - Z8 ZD GAINE CUIR', quantity: 90, category: 'BOULE / BOULET' },
  { id: 'ref-12', name: '006106 BOULE ML 5C D9 - X7 ZW GAINE CUIR', quantity: 90, category: 'BOULE / BOULET' },
  { id: 'ref-13', name: 'CODERAS EBONY LHD 17201', quantity: 23, category: 'CODERAS' },
  { id: 'ref-14', name: 'CODERAS EBONY RHD 17101', quantity: 23, category: 'CODERAS' },
  { id: 'ref-15', name: 'CODERAS NIMBUS LHD 17202', quantity: 23, category: 'CODERAS' },
  { id: 'ref-16', name: 'CODERAS NIMBUS RHD 17102', quantity: 23, category: 'CODERAS' },
  { id: 'ref-17', name: 'SF006666 CORPS BVM 67 V CUIRE CFJ77', quantity: 54, category: 'CORPS / POMO' },
  { id: 'ref-18', name: 'SF006622 CORPS POMO CARBONE FONCE+HILO AZUL X52', quantity: 60, category: 'CORPS / POMO' },
  { id: 'ref-19', name: 'SF006616 CORPS POMO CARBONE FONCE BVM J77', quantity: 60, category: 'CORPS / POMO' },
  { id: 'ref-20', name: 'SF006618 CORPS POMO CUIR GUINE GREGE X85', quantity: 60, category: 'CORPS / POMO' },
  { id: 'ref-21', name: 'SF006925 POMO CUIR X98 CTF+FIL NOIR', quantity: 60, category: 'CORPS / POMO' },
  { id: 'ref-22', name: 'SF OO6898 BOULE LV J81 /3 CTF+FIL BD', quantity: 54, category: 'BOULE / BOULET' },
  { id: 'ref-23', name: 'SF 006670 CORPS BVM 6V GAINE GTC X85PH2', quantity: 54, category: 'CORPS / POMO' },
  { id: 'ref-24', name: 'SF006266 TAPETA BVM 5V HG A9', quantity: 54, category: 'CORPS / POMO' },
  { id: 'ref-25', name: 'SF007830 VIGNET GAINE POM CUIR 6V', quantity: 54, category: 'CORPS / POMO' },
  { id: 'ref-26', name: 'SF006771 CORPS GUINE CTF BVM 6V X9', quantity: 54, category: 'CORPS / POMO' },
  { id: 'ref-27', name: 'SF007829 JOUE GUINE CUIRE MISTRAL A55', quantity: 350, category: 'CORPS / POMO' },
  { id: 'ref-28', name: 'SF006002 CORPS POMOS BVA Z8/T5 CUIR ZR', quantity: 104, category: 'CORPS / POMO' },
  { id: 'ref-29', name: 'DC4 LEATHER NOIR 119171651', quantity: 80, category: 'GRIP / LEATHER' },
  { id: 'ref-30', name: '119215259-GRIP B299 TITANIUM SERRAJE', quantity: 90, category: 'GRIP / LEATHER' },
  { id: 'ref-31', name: '119216760-A GRIP B479 PUR HILO RED EDITION', quantity: 90, category: 'GRIP / LEATHER' },
  { id: 'ref-32', name: '119216759-A GRIP B479 PUR HILO GREY NEW', quantity: 90, category: 'GRIP / LEATHER' },
  { id: 'ref-33', name: 'GRIP B479 PUR HILO WHITE BERRY', quantity: 90, category: 'GRIP / LEATHER' },
  { id: 'ref-34', name: 'SF003355 COQUILLE G CUIR NOIRE TITANE', quantity: 161, category: 'COQUILLE' },
  { id: 'ref-35', name: 'SF003353 COQUILLE D CUIR NOIRE TITANE', quantity: 161, category: 'COQUILLE' },
  { id: 'ref-36', name: '119216891-A GRIP B479 PUR HILO GOLDEN', quantity: 90, category: 'GRIP / LEATHER' },
  { id: 'ref-37', name: 'A 515 NEGRO 1087356', quantity: 90, category: 'OTHER' },
  { id: 'ref-38', name: 'INFERIOR 119214262', quantity: 266, category: 'OTHER' },
  { id: 'ref-39', name: 'SUPERIOR 119214264', quantity: 252, category: 'OTHER' },
  { id: 'ref-40', name: 'SACO P2JO 6G LJB 119173396', quantity: 108, category: 'SACO / SOUFF' },
  { id: 'ref-41', name: 'SACO P2JO 5G LJB 119173397', quantity: 108, category: 'SACO / SOUFF' },
  { id: 'ref-42', name: 'SACO P2QO DEA0373', quantity: 200, category: 'SACO / SOUFF' },
  { id: 'ref-43', name: '119172443 BOOT MERIVA ATX JB', quantity: 200, category: 'MERIVA / LOW ROOF' },
  { id: 'ref-44', name: 'SACO BVA TEP COSTURA HILO GOLD', quantity: 150, category: 'SACO / SOUFF' },
  { id: 'ref-45', name: 'TEC 0006 SOUFF BVA TEP HORN RIVIERA NOIR SIMPLE COUTURE', quantity: 150, category: 'SACO / SOUFF' },
  { id: 'ref-46', name: 'TEC 0007 SOUFF BVA TEP HORN RIVIERA NOIR DOUBLE COUTURE GRIS', quantity: 150, category: 'SACO / SOUFF' },
  { id: 'ref-47', name: 'SOUFF TEP PH2 BVA PHEV DOUBLE COUTURE GRIS', quantity: 150, category: 'SACO / SOUFF' },
  { id: 'ref-48', name: 'SOUFF Z 3C TP BVFBSBVA RS', quantity: 150, category: 'SACO / SOUFF' },
  { id: 'ref-49', name: 'SACO BVM X76 PH3 SF006697', quantity: 40, category: 'SACO / SOUFF' },
  { id: 'ref-50', name: 'SOUFF BVM TEP ENVERS COTON RIV DEA0554', quantity: 100, category: 'SACO / SOUFF' },
  { id: 'ref-51', name: 'SOUFF BVM TEP ENVERS COTON RIV CUSTURA SIMPLE DEA0552', quantity: 100, category: 'SACO / SOUFF' },
  { id: 'ref-52', name: 'SOUFF Z3C TEP BFBS BVA RS', quantity: 150, category: 'SACO / SOUFF' },
  { id: 'ref-53', name: 'ZAFIRA JET BLACK 119171404 MARCO ESPESCIAL', quantity: 126, category: 'ZAFIRA / BUIK / EPSILON' },
  { id: 'ref-54', name: 'ZAFIRA COCOA 119171405', quantity: 126, category: 'ZAFIRA / BUIK / EPSILON' },
  { id: 'ref-55', name: 'BUIK JET BLACK 169171438', quantity: 126, category: 'ZAFIRA / BUIK / EPSILON' },
  { id: 'ref-56', name: 'BUIK COCOA 169171439', quantity: 126, category: 'ZAFIRA / BUIK / EPSILON' },
  { id: 'ref-57', name: 'EPSILON NEGRO 119171327', quantity: 126, category: 'ZAFIRA / BUIK / EPSILON' },
  { id: 'ref-58', name: 'EPSILON COCOA BLOCKED', quantity: 126, category: 'ZAFIRA / BUIK / EPSILON' },
  { id: 'ref-59', name: 'MERIVA J,BLACK 119171179', quantity: 60, category: 'MERIVA / LOW ROOF' },
  { id: 'ref-60', name: 'MERIVA S,SILVER 119171182', quantity: 60, category: 'MERIVA / LOW ROOF' },
  { id: 'ref-61', name: 'MERIVA BLOOD ORANGE COCOA', quantity: 60, category: 'MERIVA / LOW ROOF' },
  { id: 'ref-62', name: 'LOW ROOF J,BLACK 119171253', quantity: 126, category: 'MERIVA / LOW ROOF' },
  { id: 'ref-63', name: 'LOW ROOF STAR SILVER 119171147', quantity: 126, category: 'MERIVA / LOW ROOF' },
  { id: 'ref-64', name: 'EPSILON COCOA 119172323', quantity: 126, category: 'ZAFIRA / BUIK / EPSILON' },
  { id: 'ref-65', name: 'SACO CORSA NEGRO 1077726', quantity: 126, category: 'SACO / SOUFF' },
  { id: 'ref-66', name: 'SACO CORSA RECAMBIOS 1075977 HILO J,BLACK', quantity: 126, category: 'SACO / SOUFF' },
  { id: 'ref-67', name: '119172236 EPSILON JET BLACK TITANUIMBLOCKED', quantity: 126, category: 'ZAFIRA / BUIK / EPSILON' },
  { id: 'ref-68', name: '119171348-G SACO FIAT NEGRO', quantity: 126, category: 'SACO / SOUFF' },
  { id: 'ref-69', name: 'BEZEL 119171627', quantity: 126, category: 'OTHER' },
  { id: 'ref-70', name: 'DELTA GLOBAL PKB LHD 11911776 -C7', quantity: 126, category: 'OTHER' },
];

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const DEFAULT_SETTINGS: SheetSettings = {
  plantName: 'TANGER',
  inspectionHeader: '100% REVISADAS',
  unitLabel: 'PIEZAS',
  lotNumber: '55/11',
  dateISO: '2026-11-28',
  dateFormat: 'MM/DD/YYYY',
  labelsPerSheet: 8,
  signatureMode: 'default',
  customSignatureDataUrl: null,
  customLogoDataUrl: null,
  logoSize: 4,
  logoOffsetY: 0,
  logoClarity: 1,
  signatureSize: 3,
  signatureOffsetY: 0,
  signatureDarkness: 2,
};

export function formatLabelDate(dateISO: string, format: DateFormatOption): string {
  if (!dateISO) return '';
  const parts = dateISO.split('-');
  if (parts.length !== 3) return dateISO;
  const [year, month, day] = parts;
  if (format === 'DD/MM/YYYY') return `${day}/${month}/${year}`;
  if (format === 'YYYY-MM-DD') return `${year}-${month}-${day}`;
  return `${month}/${day}/${year}`;
}

export function loadReferences(): ReferenceItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REFERENCES);
    if (!raw) return DEFAULT_REFERENCES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const existingIds = new Set(parsed.map((item: ReferenceItem) => item.id));
      const existingNames = new Set(
        parsed.map((item: ReferenceItem) => String(item.name || '').trim().toUpperCase())
      );
      const missingDefaults = DEFAULT_REFERENCES.filter(
        (def) => !existingIds.has(def.id) && !existingNames.has(def.name.trim().toUpperCase())
      );
      return missingDefaults.length > 0 ? [...parsed, ...missingDefaults] : parsed;
    }
  } catch {
    // Fallback to defaults if storage is corrupted
  }
  return DEFAULT_REFERENCES;
}

export function loadSettings(): SheetSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      labelsPerSheet: 8,
      signatureMode: 'default',
      customSignatureDataUrl: null,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function loadSelectedRefId(refs: ReferenceItem[]): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.SELECTED_REF_ID);
    if (saved && refs.some((r) => r.id === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage read failure
  }
  // Default to the pre-configured reference from the sample sheet (006106)
  const sample = refs.find((r) => r.name.includes('006106'));
  return sample ? sample.id : refs[0]?.id ?? '';
}

function escapeCsvCell(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Generates a CSV matching the user's 2x3 Excel sheet layout (Mustapha_test format)
 */
export function buildExcelSheetCsv(
  ref: ReferenceItem,
  settings: SheetSettings
): string {
  const formattedDate = formatLabelDate(settings.dateISO, settings.dateFormat);
  const qtyText =
    ref.quantity !== null ? `${ref.quantity} ${settings.unitLabel}` : `___ ${settings.unitLabel}`;
  const safeRef = escapeCsvCell(ref.name);
  const safeHeader = escapeCsvCell(settings.inspectionHeader);
  const safePlant = escapeCsvCell(settings.plantName);
  const safeLot = escapeCsvCell(settings.lotNumber);
  const safeQty = escapeCsvCell(qtyText);
  const safeDate = escapeCsvCell(formattedDate);

  const buildRowPair = () => [
    `${safeRef},,,,,${safeRef},,,`,
    `,,,,,,,,`,
    `,,,,,,,,`,
    `${safeHeader},,,,,${safeHeader},,,`,
    `,,,,,,,,`,
    `PLANTA PRODUCTIVA,${safePlant},,,,PLANTA PRODUCTIVA,${safePlant},,`,
    `REF.,${safeRef},,,,REF.,${safeRef},,`,
    `LOTE Nº,${safeLot},,,,LOTE Nº,${safeLot},,`,
    `,FECHA Y FIRMA,,,,,FECHA Y FIRMA,,`,
    `,,,,,,,,`,
    `,,,,,,,,`,
    `${safeQty},,,${safeDate},,${safeQty},,,${safeDate}`,
  ];

  const rows = [
    ...buildRowPair(),
    `,,,,,,,,`,
    `,,,,,,,,`,
    ...buildRowPair(),
    `,,,,,,,,`,
    `,,,,,,,,`,
    ...buildRowPair(),
  ];

  return rows.join('\r\n');
}

export function buildCatalogCsv(refs: ReferenceItem[]): string {
  const header = 'Reference,Quantity,Category';
  const lines = refs.map((r) =>
    [
      escapeCsvCell(r.name),
      r.quantity !== null ? String(r.quantity) : '',
      escapeCsvCell(r.category ?? ''),
    ].join(',')
  );
  return [header, ...lines].join('\r\n');
}
