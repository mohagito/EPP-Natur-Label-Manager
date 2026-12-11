import { DateFormatOption, ReferenceItem, SheetSettings } from '../types';

export const STORAGE_KEYS = {
  REFERENCES: 'epp_natur_references_v3',
  SETTINGS: 'epp_natur_settings_v1',
  SELECTED_REF_ID: 'epp_natur_selected_ref_id_v1',
} as const;

export const DEFAULT_PROJECTS = [
  'POMOS',
  'CODERAS',
  'BVA',
  'GALAXY',
  'SACOS',
  'MALLAS',
  'HJB',
  'L460',
  'VW216PA',
] as const;

const PROJECTS_WITHOUT_REVISADAS = new Set([
  'MALLAS',
  'HJB',
  'L460',
  'VW216PA',
  'VW216',
]);

export function shouldShowInspectionHeader(project?: string | null): boolean {
  if (!project) return true;
  const normalized = project.trim().toUpperCase();
  if (PROJECTS_WITHOUT_REVISADAS.has(normalized)) return false;
  if (normalized.startsWith('VW216')) return false;
  return true;
}

export function shouldShowL460Symbol(project?: string | null): boolean {
  if (!project) return false;
  return project.trim().toUpperCase() === 'L460';
}

export function shouldInvertTitleBanner(
  project?: string | null,
  referenceName?: string | null
): boolean {
  if (!project || !referenceName) return false;
  if (project.trim().toUpperCase() !== 'L460') return false;
  return /\b(LHD|LH)\b/i.test(referenceName);
}

export const DEFAULT_REFERENCES: ReferenceItem[] = [
  // 1. POMOS (31 references)
  { id: 'pomos-01', name: 'SF013854 CLIO SPORT TEP GEN 1', quantity: 105, category: 'POMOS' },
  { id: 'pomos-02', name: 'SF002535 CORPS GUINE POME CMFB', quantity: 105, category: 'POMOS' },
  { id: 'pomos-03', name: 'SF013735 CORPS TEP POM CMFB GEN1', quantity: 105, category: 'POMOS' },
  { id: 'pomos-04', name: 'SF00137636 CORPS GAINE POM CLIO GEN 2 TEP', quantity: 105, category: 'POMOS' },
  { id: 'pomos-05', name: 'SF0017134 CORPS GAINE POM CLIO 2 GENRACION+ANILLO', quantity: 105, category: 'POMOS' },
  { id: 'pomos-06', name: 'SF0017132 CORPS TEP POM CMFB GEN1+ANILLO', quantity: 105, category: 'POMOS' },
  { id: 'pomos-07', name: 'SF0017133 CORPS GAINE POM CLIO GEN 2 TEP+ANILLO', quantity: 105, category: 'POMOS' },
  { id: 'pomos-08', name: 'SF 006021 BOULET T5 ALOURDE GAINE CUIR ZR (L005 HZR)', quantity: 30, category: 'POMOS' },
  { id: 'pomos-09', name: 'SF 006173 BOULET T5 ALOURDE GAINE CUIR ZD', quantity: 30, category: 'POMOS' },
  { id: 'pomos-10', name: 'SF 006102 BOULE ML 5C D9 - Z8 (X7 MISTRAL)', quantity: 90, category: 'POMOS' },
  { id: 'pomos-11', name: 'SF 006104 BOULE ML 5C D9 - Z8 ZD GAINE CUIR', quantity: 90, category: 'POMOS' },
  { id: 'pomos-12', name: '006106 BOULE ML 5C D9 - X7 ZW GAINE CUIR', quantity: 90, category: 'POMOS' },
  { id: 'pomos-13', name: 'SF006666 CORPS BVM 67 V CUIRE CFJ77', quantity: 54, category: 'POMOS' },
  { id: 'pomos-14', name: 'SF006622 CORPS POMO CARBONE FONCE+HILO AZUL X52', quantity: 60, category: 'POMOS' },
  { id: 'pomos-15', name: 'SF006616 CORPS POMO CARBONE FONCE BVM J77', quantity: 60, category: 'POMOS' },
  { id: 'pomos-16', name: 'SF006618 CORPS POMO CUIR GUINE GREGE X85', quantity: 60, category: 'POMOS' },
  { id: 'pomos-17', name: 'SF006925 POMO CUIR X98 CTF+FIL NOIR', quantity: 60, category: 'POMOS' },
  { id: 'pomos-18', name: 'SF OO6898 BOULE LV J81 /3 CTF+FIL BD', quantity: 54, category: 'POMOS' },
  { id: 'pomos-19', name: 'SF 006670 CORPS BVM 6V GAINE GTC X85PH2', quantity: 54, category: 'POMOS' },
  { id: 'pomos-20', name: 'SF006266 TAPETA BVM 5V HG A9', quantity: 54, category: 'POMOS' },
  { id: 'pomos-21', name: 'SF007830 VIGNET GAINE POM CUIR 6V', quantity: 54, category: 'POMOS' },
  { id: 'pomos-22', name: 'SF006771 CORPS GUINE CTF BVM 6V X9', quantity: 54, category: 'POMOS' },
  { id: 'pomos-23', name: 'SF007829 JOUE GUINE CUIRE MISTRAL A55', quantity: 350, category: 'POMOS' },
  { id: 'pomos-24', name: 'SF006002 CORPS POMOS BVA Z8/T5 CUIR ZR', quantity: 104, category: 'POMOS' },
  { id: 'pomos-25', name: 'DC4 LEATHER NOIR 119171651', quantity: 80, category: 'POMOS' },
  { id: 'pomos-26', name: '119215259-GRIP B299 TITANIUM SERRAJE', quantity: 90, category: 'POMOS' },
  { id: 'pomos-27', name: '119216760-A GRIP B479 PUR HILO RED EDITION', quantity: 90, category: 'POMOS' },
  { id: 'pomos-28', name: '119216759-A GRIP B479 PUR HILO GREY NEW', quantity: 90, category: 'POMOS' },
  { id: 'pomos-29', name: 'GRIP B479 PUR HILO WHITE BERRY', quantity: 90, category: 'POMOS' },
  { id: 'pomos-30', name: 'A 515 NEGRO 1087356', quantity: 90, category: 'POMOS' },
  { id: 'pomos-31', name: '119216891-A GRIP B479 PUR HILO GOLDEN', quantity: 90, category: 'POMOS' },

  // 2. CODERAS (4 references)
  { id: 'coderas-01', name: 'CODERAS EBONY LHD 17201', quantity: 23, category: 'CODERAS' },
  { id: 'coderas-02', name: 'CODERAS EBONY RHD 17101', quantity: 23, category: 'CODERAS' },
  { id: 'coderas-03', name: 'CODERAS NIMBUS LHD 17202', quantity: 23, category: 'CODERAS' },
  { id: 'coderas-04', name: 'CODERAS NIMBUS RHD 17102', quantity: 23, category: 'CODERAS' },

  // 3. BVA (2 references)
  { id: 'bva-01', name: 'SF003355 COQUILLE G CUIR NOIRE TITANE', quantity: 161, category: 'BVA' },
  { id: 'bva-02', name: 'SF003353 COQUILLE D CUIR NOIRE TITANE', quantity: 161, category: 'BVA' },

  // 4. GALAXY (2 references)
  { id: 'galaxy-01', name: 'INFERIOR 119214262', quantity: 266, category: 'GALAXY' },
  { id: 'galaxy-02', name: 'SUPERIOR 119214264', quantity: 252, category: 'GALAXY' },

  // 5. SACOS (31 references)
  { id: 'sacos-01', name: 'SACO P2JO 6G LJB 119173396', quantity: 108, category: 'SACOS' },
  { id: 'sacos-02', name: 'SACO P2JO 5G LJB 119173397', quantity: 108, category: 'SACOS' },
  { id: 'sacos-03', name: 'SACO P2QO DEA0373', quantity: 200, category: 'SACOS' },
  { id: 'sacos-04', name: '119172443 BOOT MERIVA ATX JB', quantity: 200, category: 'SACOS' },
  { id: 'sacos-05', name: 'SACO BVA TEP COSTURA HILO GOLD', quantity: 150, category: 'SACOS' },
  { id: 'sacos-06', name: 'TEC 0006 SOUFF BVA TEP HORN RIVIERA NOIR SIMPLE COUTURE', quantity: 150, category: 'SACOS' },
  { id: 'sacos-07', name: 'TEC 0007 SOUFF BVA TEP HORN RIVIERA NOIR DOUBLE COUTURE GRIS', quantity: 150, category: 'SACOS' },
  { id: 'sacos-08', name: 'SOUFF TEP PH2 BVA PHEV DOUBLE COUTURE GRIS', quantity: 150, category: 'SACOS' },
  { id: 'sacos-09', name: 'SOUFF Z 3C TP BVFBSBVA RS', quantity: 150, category: 'SACOS' },
  { id: 'sacos-10', name: 'SACO BVM X76 PH3 SF006697', quantity: 40, category: 'SACOS' },
  { id: 'sacos-11', name: 'SOUFF BVM TEP ENVERS COTON RIV DEA0554', quantity: 100, category: 'SACOS' },
  { id: 'sacos-12', name: 'SOUFF BVM TEP ENVERS COTON RIV CUSTURA SIMPLE DEA0552', quantity: 100, category: 'SACOS' },
  { id: 'sacos-13', name: 'SOUFF Z3C TEP BFBS BVA RS', quantity: 100, category: 'SACOS' },
  { id: 'sacos-14', name: 'ZAFIRA JET BLACK 119171404 MARCO ESPESCIAL', quantity: 126, category: 'SACOS' },
  { id: 'sacos-15', name: 'ZAFIRA COCOA 119171405', quantity: 126, category: 'SACOS' },
  { id: 'sacos-16', name: 'BUIK JET BLACK 169171438', quantity: 126, category: 'SACOS' },
  { id: 'sacos-17', name: 'BUIK COCOA 169171439', quantity: 126, category: 'SACOS' },
  { id: 'sacos-18', name: 'EPSILON NEGRO 119171327', quantity: 126, category: 'SACOS' },
  { id: 'sacos-19', name: 'EPSILON COCOA BLOCKED', quantity: 126, category: 'SACOS' },
  { id: 'sacos-20', name: 'MERIVA J,BLACK 119171179', quantity: 60, category: 'SACOS' },
  { id: 'sacos-21', name: 'MERIVA S,SILVER 119171182', quantity: 60, category: 'SACOS' },
  { id: 'sacos-22', name: 'MERIVA BLOOD ORANGE COCOA', quantity: 60, category: 'SACOS' },
  { id: 'sacos-23', name: 'LOW ROOF J,BLACK 119171253', quantity: 126, category: 'SACOS' },
  { id: 'sacos-24', name: 'LOW ROOF STAR SILVER 119171147', quantity: 126, category: 'SACOS' },
  { id: 'sacos-25', name: 'EPSILON COCOA 119172323', quantity: 126, category: 'SACOS' },
  { id: 'sacos-26', name: 'SACO CORSA NEGRO 1077726', quantity: 126, category: 'SACOS' },
  { id: 'sacos-27', name: 'SACO CORSA RECAMBIOS 1075977 HILO J,BLACK', quantity: 126, category: 'SACOS' },
  { id: 'sacos-28', name: '119172236 EPSILON JET BLACK TITANUIMBLOCKED', quantity: 126, category: 'SACOS' },
  { id: 'sacos-29', name: '119171348-G SACO FIAT NEGRO', quantity: 126, category: 'SACOS' },
  { id: 'sacos-30', name: 'BEZEL 119171627', quantity: 126, category: 'SACOS' },
  { id: 'sacos-31', name: 'DELTA GLOBAL PKB LHD 11911776 -C7', quantity: 126, category: 'SACOS' },

  // 6. MALLAS (8 references)
  { id: 'mallas-01', name: '241938 Airbag Net BCB', quantity: 1000, category: 'MALLAS' },
  { id: 'mallas-02', name: '245111 Airbag Net XJX MARRUECOS', quantity: 1000, category: 'MALLAS' },
  { id: 'mallas-03', name: 'SOUND FABRIC RHD FORD CX482', quantity: 300, category: 'MALLAS' },
  { id: 'mallas-04', name: 'SOUND FABRIC LHD FORD CX482', quantity: 300, category: 'MALLAS' },
  { id: 'mallas-05', name: 'Airbag Net VW110', quantity: 600, category: 'MALLAS' },
  { id: 'mallas-06', name: 'Airbag Net VW217', quantity: 600, category: 'MALLAS' },
  { id: 'mallas-07', name: 'Airbag Net SK216', quantity: 600, category: 'MALLAS' },
  { id: 'mallas-08', name: '00250893-03-0000-1 Airbag Net Crafter 2', quantity: 1800, category: 'MALLAS' },

  // 7. HJB (5 references)
  { id: 'hjb-01', name: '2300489 PEAU ACCOUDOIR FPA PVC', quantity: 180, category: 'HJB' },
  { id: 'hjb-02', name: '2300484 PEAU ACCOUDOIR FPM PVC', quantity: 180, category: 'HJB' },
  { id: 'hjb-03', name: '2300605 PEAU ACCOUDOIR ALPINE', quantity: 30, category: 'HJB' },
  { id: 'hjb-04', name: '2300606 PEAU ACCOUDOIR ICONIC', quantity: 30, category: 'HJB' },
  { id: 'hjb-05', name: '2301532 STEERING COLUMN BELLOWS K9 SCK', quantity: 400, category: 'HJB' },

  // 8. L460 (46 references)
  { id: 'l460-01', name: '191045251-418 SOCK L460 RH PERLINO NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-02', name: '191045251-383 SOCK L460 RH CARAWAY NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-03', name: '191045251-001 SOCK L460 RH EBONY NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-04', name: '191045251-419 SOCK L460 RH DEEP GARNET NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-05', name: '174990141-418 SOCK L460 RH PERLINO SOR', quantity: 15, category: 'L460' },
  { id: 'l460-06', name: '174990141-383 SOCK L460 RH CARAWAY SOR', quantity: 15, category: 'L460' },
  { id: 'l460-07', name: '174990141-001 SOCK L460 RH EBONY SOR', quantity: 15, category: 'L460' },
  { id: 'l460-08', name: '174990141-419 SOCK L460 RH GARNET SOR', quantity: 15, category: 'L460' },
  { id: 'l460-09', name: '174008011-484 SOCK L460 RH LIBERTY BLUE NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-10', name: '174008011-485 SOCK L460 RH SEQUOIA GREEN NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-11', name: '174990571-484 SOCK L460 RH LIBERTY BLUE SOR', quantity: 15, category: 'L460' },
  { id: 'l460-12', name: '174990571-485 SOCK L460 RH SEQUOIA GREEN SOR', quantity: 15, category: 'L460' },
  { id: 'l460-13', name: '174008011-486 SOCK RH CINDER GREY (GE) NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-14', name: '174589981-486 SOCK RH CINDER GREY (GE) SOR', quantity: 15, category: 'L460' },
  { id: 'l460-15', name: '174624631-682 SOCK L460 RH ORCHID NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-16', name: '174624641-682 SOCK L460 RH ORCHID SOR', quantity: 15, category: 'L460' },
  { id: 'l460-17', name: '174624631-457 SOCK L460 RH LIGHT CLOUD NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-18', name: '174624641-457 SOCK L460 RH LIGHT CLOUD SOR', quantity: 15, category: 'L460' },
  { id: 'l460-19', name: '174658491-682 SOCK little L460 RH ORCHID', quantity: 15, category: 'L460' },
  { id: 'l460-20', name: '174008021-486 Sock litte screen RH CINDER GREY', quantity: 25, category: 'L460' },
  { id: 'l460-21', name: '174658491-457 SOCK LITTLE L460 RH LIGHT CLOUD', quantity: 25, category: 'L460' },
  { id: 'l460-22', name: '156845941-484 Sock litte screen RH Gunby Liberty Blue', quantity: 25, category: 'L460' },
  { id: 'l460-23', name: '156845941-485 Sock litte screen RH Gunby Sequoia Gree', quantity: 25, category: 'L460' },
  { id: 'l460-24', name: '191045252-418 SOCK L460 LH PERLINO NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-25', name: '191045252-383 SOCK L460 LH CARAWAY NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-26', name: '191045252-001 SOCK L460 LH EBONY NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-27', name: '191045252-419 SOCK L460 LH DEEP GARNET NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-28', name: '174990142-418 SOCK L460 LH PERLINO SOR', quantity: 15, category: 'L460' },
  { id: 'l460-29', name: '174990142-383 SOCK L460 LH CARAWAY SOR', quantity: 15, category: 'L460' },
  { id: 'l460-30', name: '174990142-001 SOCK L460 LH EBONY SOR', quantity: 15, category: 'L460' },
  { id: 'l460-31', name: '174990142-419 SOCK L460 LH GARNET SOR', quantity: 15, category: 'L460' },
  { id: 'l460-32', name: '174008012-484 SOCK L460 LH LIBERTY BLUE NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-33', name: '174008012-485 SOCK L460 LH SEQUOIA GREEN NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-34', name: '174990572-484 SOCK L460 LH LIBERTY BLUE SOR', quantity: 15, category: 'L460' },
  { id: 'l460-35', name: '174990572-485 SOCK L460 LH SEQUOIA GREEN SOR', quantity: 15, category: 'L460' },
  { id: 'l460-36', name: '174008012-486 SOCK LH CINDER GREY (GE)NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-37', name: '174589982-486 SOCK LH CINDER GREY (GE) SOR', quantity: 15, category: 'L460' },
  { id: 'l460-38', name: '174624632-682 SOCK L460 LH ORCHID NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-39', name: '174624642-682 SOCK L460 LH ORCHID SOR', quantity: 15, category: 'L460' },
  { id: 'l460-40', name: '174624632-457 SOCK L460 LH LIGHT CLOUD NOSOR', quantity: 15, category: 'L460' },
  { id: 'l460-41', name: '174624642-457 SOCK L460 LH LIGHT CLOUD SOR', quantity: 15, category: 'L460' },
  { id: 'l460-42', name: '174658492-682 SOCK little L460 LH ORCHID', quantity: 25, category: 'L460' },
  { id: 'l460-43', name: '174658492-457 SOCK LITTLE L460 LH LIGHT CLOUD', quantity: 25, category: 'L460' },
  { id: 'l460-44', name: '174008022-486 Sock litte screen LH CINDER GREY', quantity: 25, category: 'L460' },
  { id: 'l460-45', name: '156845942-484 Sock litte screen LH Gunby Liberty Blu', quantity: 25, category: 'L460' },
  { id: 'l460-46', name: '156845942-485 Sock litte screen LH Gunby Sequoia GR', quantity: 25, category: 'L460' },

  // 9. VW216PA (12 references)
  { id: 'vw216pa-01', name: 'LHD DRIVER A1288900A00101 TITANBLACK', quantity: 23, category: 'VW216PA' },
  { id: 'vw216pa-02', name: 'LHD DRIVER A1288900A01001 COSMICBLUE', quantity: 23, category: 'VW216PA' },
  { id: 'vw216pa-03', name: 'LHD DRIVER A12889-00A01101 MISTRAL', quantity: 23, category: 'VW216PA' },
  { id: 'vw216pa-04', name: 'LHD PASSENEGER A12892-00A00102 TITANBLACK', quantity: 32, category: 'VW216PA' },
  { id: 'vw216pa-05', name: 'LHD PASSENEGER A12892-00A01002 COSMICBLUE', quantity: 32, category: 'VW216PA' },
  { id: 'vw216pa-06', name: 'LHD PASSENEGER A12892-00A01102 MISTRAL', quantity: 32, category: 'VW216PA' },
  { id: 'vw216pa-07', name: 'RHD PASSENEGER A12897-00A00102 TITANBLACK', quantity: 32, category: 'VW216PA' },
  { id: 'vw216pa-08', name: 'RHD PASSENEGER A12897-00A01002 COSMICBLUE', quantity: 32, category: 'VW216PA' },
  { id: 'vw216pa-09', name: 'RHD PASSENEGER A12897-00A01102 MISTRAL', quantity: 32, category: 'VW216PA' },
  { id: 'vw216pa-10', name: 'RHD DRIVER A1290000A00101 TITANBLACK', quantity: 23, category: 'VW216PA' },
  { id: 'vw216pa-11', name: 'RHD DRIVER A1290000A01001 COSMICBLUE', quantity: 23, category: 'VW216PA' },
  { id: 'vw216pa-12', name: 'RHD DRIVER A1290000A01101 MISTRAL', quantity: 23, category: 'VW216PA' },
];

/**
 * Returns the ordered unique list of projects present in the current reference catalog,
 * keeping the canonical 9 projects first followed by any newly uploaded/custom projects.
 */
export function getOrderedProjects(refs: ReferenceItem[]): string[] {
  const present = new Set<string>();
  const customOrder: string[] = [];
  for (const r of refs) {
    const project = (r.category ?? 'OTHER').trim() || 'OTHER';
    if (!present.has(project)) {
      present.add(project);
      customOrder.push(project);
    }
  }
  const canonical = DEFAULT_PROJECTS.filter((p) => present.has(p));
  const extras = customOrder.filter(
    (p) => !(DEFAULT_PROJECTS as readonly string[]).includes(p)
  );
  return [...canonical, ...extras];
}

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
  dateFormat: 'DD/MM/YYYY',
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

export function formatLabelDate(
  dateISO: string,
  format: DateFormatOption = 'DD/MM/YYYY'
): string {
  if (!dateISO) return '';
  const parts = dateISO.split('-');
  if (parts.length !== 3) return dateISO;
  const [year, month, day] = parts;
  if (format === 'YYYY-MM-DD') return `${year}-${month}-${day}`;
  if (format === 'MM/DD/YYYY') return `${month}/${day}/${year}`;
  return `${day}/${month}/${year}`;
}

export function loadReferences(): ReferenceItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REFERENCES);
    if (!raw) return DEFAULT_REFERENCES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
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
      dateFormat: 'DD/MM/YYYY',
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
  // Default to the pre-configured reference (006106)
  const sample = refs.find((r) => r.name.includes('006106'));
  return sample ? sample.id : refs[0]?.id ?? '';
}

function escapeCsvCell(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildCatalogCsv(refs: ReferenceItem[]): string {
  const header = 'Project,Reference,Quantity';
  const lines = refs.map((r) =>
    [
      escapeCsvCell(r.category ?? 'OTHER'),
      escapeCsvCell(r.name),
      r.quantity !== null ? String(r.quantity) : '',
    ].join(',')
  );
  return [header, ...lines].join('\r\n');
}
