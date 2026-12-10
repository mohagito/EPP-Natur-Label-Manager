import React from 'react';
import { ReferenceItem, SheetSettings } from '../types';
import {
  formatLabelDate,
  shouldInvertTitleBanner,
  shouldShowInspectionHeader,
  shouldShowL460Symbol,
} from '../data/defaultReferences';
import {
  getLogoClarityClass,
  getOffsetYClass,
  getSignatureDarknessClass,
} from '../utils/imageUpload';
import { EppNaturLogo, L460SafetySymbol, SignatureGraphic } from './EppAssets';

interface LabelCardProps {
  reference: Pick<ReferenceItem, 'name' | 'quantity' | 'category'>;
  settings: SheetSettings;
  lotNumberOverride?: string;
  dateDisplayOverride?: string;
  plantNameOverride?: string;
}

/**
 * Exact 1:1 reproduction of the EPP NATUR MAROC QC label, sized precisely
 * to 94mm × 62mm so it sits centered inside each 105mm × 74.25mm physical
 * adhesive sticker on an A4 portrait (210mm × 297mm) 2×4 sheet without clipping.
 */
export const LabelCard: React.FC<LabelCardProps> = ({
  reference,
  settings,
  lotNumberOverride,
  dateDisplayOverride,
  plantNameOverride,
}) => {
  const formattedDate =
    dateDisplayOverride !== undefined && dateDisplayOverride !== ''
      ? dateDisplayOverride
      : formatLabelDate(settings.dateISO, settings.dateFormat);
  const lotNumber =
    lotNumberOverride !== undefined && lotNumberOverride !== ''
      ? lotNumberOverride
      : settings.lotNumber;
  const plantName =
    plantNameOverride !== undefined && plantNameOverride !== ''
      ? plantNameOverride
      : settings.plantName;

  const hasQty = reference.quantity !== null && reference.quantity > 0;
  const showInspectionHeader = shouldShowInspectionHeader(reference.category);
  const showL460Symbol = shouldShowL460Symbol(reference.category);
  const invertTitleBanner = shouldInvertTitleBanner(reference.category, reference.name);

  const logoClasses = `h-[13.2mm] max-w-[38mm] ${getOffsetYClass(settings.logoOffsetY)} ${
    settings.customLogoDataUrl ? getLogoClarityClass(settings.logoClarity) : ''
  } shrink-0`;

  const signatureClasses = `h-[11mm] max-w-[26mm] ${getOffsetYClass(
    settings.signatureOffsetY
  )} ${
    settings.signatureMode === 'custom' && settings.customSignatureDataUrl
      ? getSignatureDarknessClass(settings.signatureDarkness)
      : ''
  }`;

  return (
    <div className="qc-label-card a4-label-artwork font-label bg-white text-black border-[1.2px] border-black flex flex-col select-none">
      {/* Row 1: Top Reference Title Banner (6.5mm) */}
      <div
        className={`h-[6.5mm] shrink-0 border-b border-black px-[2mm] flex items-center font-bold tracking-tight text-[9pt] leading-none uppercase truncate ${
          invertTitleBanner ? 'bg-black text-white' : 'bg-white text-black'
        }`}
      >
        <span className="truncate">{reference.name}</span>
      </div>

      {/* Row 2: 100% REVISADAS + Orange E.P.P. Natur Logo (16mm) */}
      <div className="h-[16mm] shrink-0 border-b border-black px-[2mm] py-[0.8mm] flex items-center justify-between gap-[2mm] overflow-hidden">
        <div className="text-[12.5pt] font-normal tracking-tight leading-none text-black shrink-0">
          {showInspectionHeader ? settings.inspectionHeader : ''}
        </div>
        <EppNaturLogo
          customLogoDataUrl={settings.customLogoDataUrl}
          className={logoClasses}
        />
      </div>

      {/* Row 3: PLANTA PRODUCTIVA (5.5mm) */}
      <div className="h-[5.5mm] shrink-0 grid grid-cols-[29%_71%] border-b border-black">
        <div className="border-r border-black px-[1.4mm] font-bold text-[6.6pt] tracking-tight flex items-center leading-none whitespace-nowrap overflow-hidden">
          PLANTA PRODUCTIVA
        </div>
        <div className="px-[2mm] text-[9.5pt] font-normal flex items-center leading-none truncate">
          {plantName}
        </div>
      </div>

      {/* Row 4: REF. (8mm — fits up to 2 crisp wrapped lines for long references) */}
      <div className="h-[8mm] shrink-0 grid grid-cols-[29%_71%] border-b border-black">
        <div className="border-r border-black px-[1.4mm] text-[8.5pt] font-normal flex items-center leading-none">
          REF.
        </div>
        <div className="px-[2mm] py-[0.5mm] text-[7.5pt] font-bold flex items-center leading-[1.15] break-words overflow-hidden">
          <span className="line-clamp-2">{reference.name}</span>
        </div>
      </div>

      {/* Row 5: LOTE Nº (5.5mm) */}
      <div className="h-[5.5mm] shrink-0 grid grid-cols-[29%_71%] border-b border-black">
        <div className="border-r border-black px-[1.4mm] text-[8.5pt] font-normal flex items-center leading-none">
          LOTE Nº
        </div>
        <div className="px-[2mm] text-[9.5pt] font-normal tabular-nums flex items-center leading-none truncate">
          {lotNumber || '\u00A0'}
        </div>
      </div>

      {/* Row 6: Quantity (Left) + FECHA Y FIRMA + Signature + Bordered Date Box (Right) (20.5mm) */}
      <div className="flex-1 min-h-0 grid grid-cols-[29%_71%]">
        {/* Left cell: Pieces quantity anchored at bottom */}
        <div className="border-r border-black px-[1.2mm] pb-[1.2mm] flex flex-col justify-end items-center">
          <div className="font-bold text-[9pt] tabular-nums tracking-tight leading-none text-center whitespace-nowrap">
            {hasQty ? (
              <span>
                {reference.quantity}&nbsp;&nbsp;{settings.unitLabel}
              </span>
            ) : (
              <span className="text-amber-700 print:text-black">
                ___&nbsp;{settings.unitLabel}
              </span>
            )}
          </div>
        </div>

        {/* Right cell: FECHA Y FIRMA + Signature (left), optional L460 Symbol above Bordered Date Box (right) */}
        <div className="flex min-w-0 h-full">
          <div className="flex-1 min-w-0 flex flex-col justify-between">
            <div className="px-[2mm] pt-[0.8mm] text-[8pt] font-normal leading-none whitespace-nowrap">
              FECHA Y FIRMA
            </div>
            <div className="px-[2mm] pb-[1.5mm] flex items-center justify-center flex-1 min-h-0">
              <SignatureGraphic
                mode={settings.signatureMode}
                customSignatureDataUrl={settings.customSignatureDataUrl}
                className={signatureClasses}
              />
            </div>
          </div>
          <div className="w-[42%] shrink-0 flex flex-col justify-end">
            {showL460Symbol && (
              <div className="flex-1 min-h-0 flex items-center justify-center px-[1mm] py-[0.8mm]">
                <L460SafetySymbol className="h-[11.2mm]" />
              </div>
            )}
            <div className="border-t border-l border-black px-[2mm] py-[0.8mm] w-full text-right text-[9pt] tabular-nums leading-none">
              {formattedDate || '\u00A0'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
