import type { BaseOverlay, PdfPageSize } from '../types';

export type PdfPageBox = {
  width: number;
  height: number;
};

export type PdfRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export function renderedOverlayToPdfRect(
  overlay: Pick<BaseOverlay, 'x' | 'y' | 'width' | 'height'>,
  renderedSize: PdfPageSize,
  pdfPage: PdfPageBox,
): PdfRect {
  const x = (overlay.x / renderedSize.width) * pdfPage.width;
  const y =
    pdfPage.height -
    ((overlay.y + overlay.height) / renderedSize.height) * pdfPage.height;
  const width = (overlay.width / renderedSize.width) * pdfPage.width;
  const height = (overlay.height / renderedSize.height) * pdfPage.height;

  return { x, y, width, height };
}

