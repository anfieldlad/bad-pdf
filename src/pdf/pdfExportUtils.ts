export type RgbColor = {
  r: number;
  g: number;
  b: number;
};

export function hexToRgb(hex: string): RgbColor {
  const normalized = hex.replace('#', '');
  const value = Number.parseInt(normalized, 16);

  return {
    r: ((value >> 16) & 255) / 255,
    g: ((value >> 8) & 255) / 255,
    b: (value & 255) / 255,
  };
}

export function editedPdfFilename(sourceName: string): string {
  const baseName = sourceName.replace(/\.pdf$/i, '');
  return `${baseName}-edited.pdf`;
}

