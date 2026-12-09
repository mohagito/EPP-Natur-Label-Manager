import React from 'react';
import { ReferenceItem, SheetSettings } from '../types';
import { formatLabelDate } from '../data/defaultReferences';
import {
  getLogoClarityClass,
  getLogoSizeClass,
  getOffsetYClass,
  getSignatureDarknessClass,
  getSignatureSizeClass,
} from '../utils/imageUpload';
import { EppNaturLogo, SignatureGraphic } from './EppAssets';

interface LabelCardProps {
  reference: ReferenceItem;
  settings: SheetSettings;
  compact?: boolean;
}

/**
 * Exact 1:1 reproduction of the EPP NATUR MAROC QC label.
 * Keeps the finalized design locked cleanly without hover upload overlays.
 */
export const LabelCard: React.FC<LabelCardProps> = ({
  reference,
  settings,
  compact = false,
}) => {
  const formattedDate = formatLabelDate(settings.dateISO, settings.dateFormat);
  const hasQty = reference.quantity !== null && reference.quantity > 0;

  const logoClasses = `${getLogoSizeClass(settings.logoSize)} ${getOffsetYClass(
    settings.logoOffsetY
  )} ${settings.customLogoDataUrl ? getLogoClarityClass(settings.logoClarity) : ''} shrink-0`;

  const signatureClasses = `${getSignatureSizeClass(settings.signatureSize)} ${getOffsetYClass(
    settings.signatureOffsetY
  )} ${
    settings.signatureMode === 'custom' && settings.customSignatureDataUrl
      ? getSignatureDarknessClass(settings.signatureDarkness)
      : ''
  }`;

  return (
    <div
      className={`qc-label-card font-label bg-white text-black border-[1.5px] border-black select-none ${
        compact ? 'text-[10px]' : 'text-[12px]'
      }`}
    >
      {/* Row 1: Top Reference Title Banner */}
      <div className="border-b border-black px-2 py-1 font-bold tracking-tight text-[13px] leading-tight uppercase truncate">
        {reference.name}
      </div>

      {/* Row 2: 100% REVISADAS + Logo */}
      <div className="border-b border-black px-2 py-1 flex items-center justify-between gap-2 min-h-[64px]">
        <div className="text-[17px] font-normal tracking-tight leading-none text-black shrink-0">
          {settings.inspectionHeader}
        </div>
        <EppNaturLogo
          customLogoDataUrl={settings.customLogoDataUrl}
          className={logoClasses}
        />
      </div>

      {/* Row 3: PLANTA PRODUCTIVA */}
      <div className="grid grid-cols-[29%_71%] border-b border-black">
        <div className="border-r border-black px-1.5 py-0.5 font-bold text-[9.5px] tracking-tight flex items-center leading-tight">
          PLANTA PRODUCTIVA
        </div>
        <div className="px-2 py-0.5 text-[13px] font-normal flex items-center leading-tight">
          {settings.plantName}
        </div>
      </div>

      {/* Row 4: REF. */}
      <div className="grid grid-cols-[29%_71%] border-b border-black">
        <div className="border-r border-black px-1.5 py-0.5 text-[12px] font-normal flex items-center">
          REF.
        </div>
        <div className="px-2 py-0.5 text-[11px] font-bold flex items-center leading-snug break-words">
          {reference.name}
        </div>
      </div>

      {/* Row 5: LOTE Nº */}
      <div className="grid grid-cols-[29%_71%] border-b border-black">
        <div className="border-r border-black px-1.5 py-0.5 text-[12px] font-normal flex items-center">
          LOTE Nº
        </div>
        <div className="px-2 py-0.5 text-[13px] font-normal tabular-nums flex items-center">
          {settings.lotNumber || '\u00A0'}
        </div>
      </div>

      {/* Row 6: Quantity (Left) + FECHA Y FIRMA + Signature + Bordered Date Box (Right) */}
      <div className="grid grid-cols-[29%_71%] min-h-[82px]">
        {/* Left cell: Pieces quantity anchored at bottom */}
        <div className="border-r border-black px-1.5 pb-1 flex flex-col justify-end items-center">
          <div className="font-bold text-[12.5px] tabular-nums tracking-tight leading-none text-center">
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

        {/* Right cell: FECHA Y FIRMA top, Signature middle-left, Date box bottom-right */}
        <div className="flex flex-col justify-between">
          <div className="px-2 pt-0.5 text-[11.5px] font-normal leading-tight">
            FECHA Y FIRMA
          </div>
          <div className="flex items-end justify-between flex-1 gap-1">
            <div className="pl-2 pb-1 flex items-center justify-start min-h-[46px] flex-1">
              <SignatureGraphic
                mode={settings.signatureMode}
                customSignatureDataUrl={settings.customSignatureDataUrl}
                className={signatureClasses}
              />
            </div>
            <div className="border-t border-l border-black px-2 py-0.5 min-w-[42%] shrink-0 text-right text-[12.5px] tabular-nums leading-tight">
              {formattedDate || '\u00A0'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
