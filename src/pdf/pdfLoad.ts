import type { PDFDocumentProxy } from 'pdfjs-dist';
import { pdfjsLib } from './pdfJs';

export type LoadedPdfDocument = PDFDocumentProxy;

export function loadPdfDocument(data: ArrayBuffer): Promise<LoadedPdfDocument> {
  return pdfjsLib.getDocument({ data: data.slice(0) }).promise;
}

