/**
 * Processes an uploaded logo or signature image for sharp, print-ready label output:
 * 1. Auto-trims empty white or transparent margins so the actual mark fills its slot.
 * 2. Preserves high native resolution (up to 1600px) with lossless PNG output.
 * 3. Cleans near-white screenshot backgrounds to pure transparency for seamless printing.
 */
export function processUploadedImage(
  file: File,
  options: { maxWidth?: number; maxHeight?: number; removeWhiteBg?: boolean } = {}
): Promise<string> {
  const { maxWidth = 1600, maxHeight = 900, removeWhiteBg = true } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const src = String(reader.result ?? '');
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        // Draw at native resolution first to inspect and auto-trim margins
        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = img.naturalWidth || img.width;
        srcCanvas.height = img.naturalHeight || img.height;
        const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
        if (!srcCtx) {
          resolve(src);
          return;
        }
        srcCtx.drawImage(img, 0, 0);

        let cropX = 0;
        let cropY = 0;
        let cropW = srcCanvas.width;
        let cropH = srcCanvas.height;

        try {
          const imageData = srcCtx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
          const data = imageData.data;
          let minX = srcCanvas.width;
          let minY = srcCanvas.height;
          let maxX = -1;
          let maxY = -1;

          for (let y = 0; y < srcCanvas.height; y++) {
            for (let x = 0; x < srcCanvas.width; x++) {
              const i = (y * srcCanvas.width + x) * 4;
              const r = data[i];
              const g = data[i + 1];
              const b = data[i + 2];
              const a = data[i + 3];

              const isBlank = a < 18 || (r > 244 && g > 244 && b > 244);
              if (!isBlank) {
                if (x < minX) minX = x;
                if (y < minY) minY = y;
                if (x > maxX) maxX = x;
                if (y > maxY) maxY = y;
              } else if (removeWhiteBg && r > 246 && g > 246 && b > 246) {
                // Clean pure/near-white background pixels to transparent
                data[i + 3] = 0;
              }
            }
          }

          if (removeWhiteBg) {
            srcCtx.putImageData(imageData, 0, 0);
          }

          if (maxX >= minX && maxY >= minY) {
            const pad = Math.max(2, Math.round(Math.min(srcCanvas.width, srcCanvas.height) * 0.015));
            cropX = Math.max(0, minX - pad);
            cropY = Math.max(0, minY - pad);
            const endX = Math.min(srcCanvas.width, maxX + pad + 1);
            const endY = Math.min(srcCanvas.height, maxY + pad + 1);
            cropW = Math.max(1, endX - cropX);
            cropH = Math.max(1, endY - cropY);
          }
        } catch {
          // If canvas pixel read fails, keep full uncropped image
        }

        const scale = Math.min(1, maxWidth / cropW, maxHeight / cropH);
        const targetW = Math.max(1, Math.round(cropW * scale));
        const targetH = Math.max(1, Math.round(cropH * scale));

        const outCanvas = document.createElement('canvas');
        outCanvas.width = targetW;
        outCanvas.height = targetH;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) {
          resolve(src);
          return;
        }
        outCtx.imageSmoothingEnabled = true;
        outCtx.imageSmoothingQuality = 'high';
        outCtx.drawImage(srcCanvas, cropX, cropY, cropW, cropH, 0, 0, targetW, targetH);

        resolve(outCanvas.toDataURL('image/png'));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Tailwind static class lookup tables for logo and signature sizing,
 * vertical offset, and print ink clarity (zero inline styles).
 */
export const LOGO_SIZE_CLASSES: readonly string[] = [
  'h-[34px] max-w-[140px]',
  'h-[40px] max-w-[160px]',
  'h-[46px] max-w-[180px]',
  'h-[52px] max-w-[205px]',
  'h-[58px] max-w-[230px]',
  'h-[66px] max-w-[255px]',
  'h-[74px] max-w-[280px]',
  'h-[84px] max-w-[305px]',
  'h-[94px] max-w-[330px]',
];

export const SIGNATURE_SIZE_CLASSES: readonly string[] = [
  'h-[28px] max-w-[110px]',
  'h-[34px] max-w-[130px]',
  'h-[40px] max-w-[150px]',
  'h-[46px] max-w-[170px]',
  'h-[54px] max-w-[190px]',
  'h-[62px] max-w-[210px]',
  'h-[70px] max-w-[230px]',
  'h-[80px] max-w-[250px]',
  'h-[90px] max-w-[270px]',
];

export const OFFSET_Y_CLASSES: Record<number, string> = {
  [-3]: '-translate-y-3',
  [-2]: '-translate-y-2',
  [-1]: '-translate-y-1',
  0: 'translate-y-0',
  1: 'translate-y-1',
  2: 'translate-y-2',
  3: 'translate-y-3',
};

export const LOGO_CLARITY_CLASSES: readonly string[] = [
  'contrast-100 saturate-100',
  'contrast-110 saturate-110',
  'contrast-125 saturate-125',
  'contrast-150 saturate-150',
];

export const SIGNATURE_DARKNESS_CLASSES: readonly string[] = [
  'contrast-100 brightness-100 saturate-100',
  'contrast-125 brightness-95 saturate-125',
  'contrast-150 brightness-90 saturate-150',
  'contrast-200 brightness-75 saturate-150',
  'contrast-200 brightness-50 saturate-200',
];

export function getLogoSizeClass(level: number): string {
  const idx = Math.max(0, Math.min(LOGO_SIZE_CLASSES.length - 1, Math.round(level)));
  return LOGO_SIZE_CLASSES[idx];
}

export function getSignatureSizeClass(level: number): string {
  const idx = Math.max(0, Math.min(SIGNATURE_SIZE_CLASSES.length - 1, Math.round(level)));
  return SIGNATURE_SIZE_CLASSES[idx];
}

export function getOffsetYClass(offset: number): string {
  const clamped = Math.max(-3, Math.min(3, Math.round(offset)));
  return OFFSET_Y_CLASSES[clamped] ?? 'translate-y-0';
}

export function getLogoClarityClass(level: number): string {
  const idx = Math.max(0, Math.min(LOGO_CLARITY_CLASSES.length - 1, Math.round(level)));
  return LOGO_CLARITY_CLASSES[idx];
}

export function getSignatureDarknessClass(level: number): string {
  const idx = Math.max(0, Math.min(SIGNATURE_DARKNESS_CLASSES.length - 1, Math.round(level)));
  return SIGNATURE_DARKNESS_CLASSES[idx];
}
