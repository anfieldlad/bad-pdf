import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { ExistingTextItem, PdfPageSize } from '../types';
import { normalizeTextItems } from './pdfTextDetection';

export type RenderedPdfPage = {
  pageSize: PdfPageSize;
  textItems: ExistingTextItem[];
};

export async function renderPdfPage(
  document: PDFDocumentProxy,
  pageIndex: number,
  zoom: number,
  canvas: HTMLCanvasElement,
): Promise<RenderedPdfPage> {
  const page = await document.getPage(pageIndex + 1);
  const viewport = page.getViewport({ scale: 1.35 * zoom });
  const outputScale = Math.min(window.devicePixelRatio || 1, 3);
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Canvas rendering context is unavailable.');
  }

  canvas.width = Math.floor(viewport.width * outputScale);
  canvas.height = Math.floor(viewport.height * outputScale);
  canvas.style.width = `${viewport.width}px`;
  canvas.style.height = `${viewport.height}px`;
  context.clearRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvas,
    canvasContext: context,
    viewport,
    transform:
      outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0],
  }).promise;

  const textContent = await page.getTextContent();

  return {
    pageSize: { width: viewport.width, height: viewport.height },
    textItems: normalizeTextItems(textContent.items, viewport, pageIndex),
  };
}

export async function getRenderedPageSize(
  document: PDFDocumentProxy,
  pageIndex: number,
  zoom: number,
): Promise<PdfPageSize> {
  const page = await document.getPage(pageIndex + 1);
  const viewport = page.getViewport({ scale: 1.35 * zoom });

  return { width: viewport.width, height: viewport.height };
}
