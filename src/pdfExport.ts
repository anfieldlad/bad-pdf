import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import type { Overlay, PdfPageSize } from './types';

function hexToRgb(hex: string) {
  const normalized = hex.replace('#', '');
  const value = Number.parseInt(normalized, 16);

  return {
    r: ((value >> 16) & 255) / 255,
    g: ((value >> 8) & 255) / 255,
    b: (value & 255) / 255,
  };
}

function downloadBytes(bytes: Uint8Array, filename: string) {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function exportPdf(
  source: ArrayBuffer,
  overlays: Overlay[],
  pageSizes: Record<number, PdfPageSize>,
  sourceName: string,
) {
  const pdf = await PDFDocument.load(source.slice(0));
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const pages = pdf.getPages();

  for (const overlay of overlays) {
    const page = pages[overlay.pageIndex];
    const renderedSize = pageSizes[overlay.pageIndex];

    if (!page || !renderedSize) {
      continue;
    }

    const { width: pdfWidth, height: pdfHeight } = page.getSize();
    const x = (overlay.x / renderedSize.width) * pdfWidth;
    const y =
      pdfHeight -
      ((overlay.y + overlay.height) / renderedSize.height) * pdfHeight;
    const width = (overlay.width / renderedSize.width) * pdfWidth;
    const height = (overlay.height / renderedSize.height) * pdfHeight;

    if (overlay.type === 'text') {
      const textRgb = hexToRgb(overlay.color);
      const fontSize = Math.max(
        6,
        (overlay.fontSize / renderedSize.height) * pdfHeight,
      );

      if (overlay.source === 'replacement') {
        page.drawRectangle({
          x: Math.max(0, x - 1),
          y: Math.max(0, y - 1),
          width: width + 2,
          height: height + 2,
          color: rgb(1, 1, 1),
        });
      }

      page.drawText(overlay.text || 'Text', {
        x,
        y: y + Math.max(0, height - fontSize) / 2,
        size: fontSize,
        font,
        color: rgb(textRgb.r, textRgb.g, textRgb.b),
        maxWidth: width,
      });
    }

    if (overlay.type === 'signature') {
      const signatureImage = await pdf.embedPng(overlay.imageDataUrl);
      page.drawImage(signatureImage, {
        x,
        y,
        width,
        height,
      });
    }
  }

  const output = await pdf.save();
  const baseName = sourceName.replace(/\.pdf$/i, '');
  downloadBytes(output, `${baseName}-edited.pdf`);
}
