export interface ReferenceItem {
  id: string;
  name: string;
  quantity: number | null;
  category?: string;
}

export type DateFormatOption = 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD';

export type LabelsPerSheet = 8 | 6 | 4 | 2 | 1;

export type SignatureMode = 'default' | 'custom' | 'none';

export interface SheetSettings {
  plantName: string;
  inspectionHeader: string;
  unitLabel: string;
  lotNumber: string;
  dateISO: string; // YYYY-MM-DD
  dateFormat: DateFormatOption;
  labelsPerSheet: LabelsPerSheet;
  signatureMode: SignatureMode;
  customSignatureDataUrl: string | null;
  customLogoDataUrl: string | null;
  logoSize: number; // 0..8
  logoOffsetY: number; // -3..3
  logoClarity: number; // 0..3
  signatureSize: number; // 0..8
  signatureOffsetY: number; // -3..3
  signatureDarkness: number; // 0..4
}

export interface ImportedLabelRecord {
  id: string;
  rowNumber: number;
  name: string;
  quantity: number | null;
  category?: string;
  lotNumber?: string;
  dateISO?: string;
  dateDisplay?: string;
  plantName?: string;
}

export type ActiveTab = 'sheet' | 'references';
