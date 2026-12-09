import React from 'react';

interface EppLogoProps {
  customLogoDataUrl?: string | null;
  className?: string;
}

export const DEFAULT_LOGO_SRC = '/epp-logo.png';
export const DEFAULT_SIGNATURE_SRC = '/epp-signature.png';

/**
 * Renders the EPP NATUR corporate mark shown on the Tanger QC label.
 * Uses the built-in real orange E.P.P. Natur logo by default, or a saved custom logo if present.
 */
export const EppNaturLogo: React.FC<EppLogoProps> = ({
  customLogoDataUrl,
  className = 'h-[58px] max-w-[230px]',
}) => {
  return (
    <img
      src={customLogoDataUrl || DEFAULT_LOGO_SRC}
      alt="EPP Natur Maroc"
      referrerPolicy="no-referrer"
      className={`${className} w-auto object-contain object-right mix-blend-multiply`}
    />
  );
};

interface SignatureGraphicProps {
  mode: 'default' | 'custom' | 'none';
  customSignatureDataUrl?: string | null;
  className?: string;
}

/**
 * Renders the QC inspector signature inside the FECHA Y FIRMA cell.
 * Uses the built-in real inspector signature by default, or a saved custom signature if present.
 */
export const SignatureGraphic: React.FC<SignatureGraphicProps> = ({
  mode,
  customSignatureDataUrl,
  className = 'h-[46px] max-w-[170px]',
}) => {
  if (mode === 'none') {
    return null;
  }

  const src =
    mode === 'custom' && customSignatureDataUrl
      ? customSignatureDataUrl
      : DEFAULT_SIGNATURE_SRC;

  return (
    <img
      src={src}
      alt="Inspector Signature"
      referrerPolicy="no-referrer"
      className={`${className} w-auto object-contain object-center mix-blend-multiply`}
    />
  );
};
