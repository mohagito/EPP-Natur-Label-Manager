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

/**
 * High-resolution vector SVG of the L460 safety/regulatory characteristic symbol
 * (circle with inscribed inverted equilateral triangle and bottom-right "R").
 */
export const L460_SYMBOL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="528" height="400" viewBox="0 0 132 100" fill="none">
  <circle cx="50" cy="50" r="44" stroke="#000000" stroke-width="4.2" />
  <polygon points="11.9,28 88.1,28 50,94" stroke="#000000" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round" fill="none" />
  <text x="103" y="94" fill="#000000" font-family="Arial, Helvetica, sans-serif" font-weight="600" font-size="31">R</text>
</svg>`;

interface L460SafetySymbolProps {
  className?: string;
}

export const L460SafetySymbol: React.FC<L460SafetySymbolProps> = ({
  className = 'h-[12.8mm]',
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 132 100"
      fill="none"
      role="img"
      aria-label="L460 Regulatory Symbol R"
      className={`${className} w-auto shrink-0 block`}
    >
      <circle cx="50" cy="50" r="44" stroke="#000000" strokeWidth="4.2" />
      <polygon
        points="11.9,28 88.1,28 50,94"
        stroke="#000000"
        strokeWidth="4.2"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
      <text
        x="103"
        y="94"
        fill="#000000"
        fontFamily="Arial, Helvetica, sans-serif"
        fontWeight="600"
        fontSize="31"
      >
        R
      </text>
    </svg>
  );
};
