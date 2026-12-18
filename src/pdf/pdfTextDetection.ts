import type { PageViewport } from 'pdfjs-dist';
import type { ExistingTextItem } from '../types';
import { pdfjsLib } from './pdfJs';

type PdfTextContentItem = {
  str: string;
  transform: number[];
  width: number;
  height: number;
};

function isPdfTextContentItem(item: unknown): item is PdfTextContentItem {
  if (!item || typeof item !== 'object') {
    return false;
  }

  const candidate = item as Partial<PdfTextContentItem>;

  return (
    typeof candidate.str === 'string' &&
    Array.isArray(candidate.transform) &&
    typeof candidate.width === 'number' &&
    typeof candidate.height === 'number'
  );
}

export function normalizeTextItems(
  items: unknown[],
  viewport: PageViewport,
  pageIndex: number,
): ExistingTextItem[] {
  const textItems: ExistingTextItem[] = [];

  items.forEach((rawItem, index) => {
    if (!isPdfTextContentItem(rawItem)) {
      return;
    }

    const transform = pdfjsLib.Util.transform(viewport.transform, rawItem.transform);
    const fontSize = Math.max(8, Math.hypot(transform[2], transform[3]));
    const width = Math.max(8, rawItem.width * viewport.scale);
    const height = Math.max(fontSize, rawItem.height * viewport.scale || fontSize);

    if (rawItem.str.trim().length > 0 && width > 3) {
      textItems.push({
        id: `${pageIndex}-${index}-${rawItem.str}`,
        pageIndex,
        text: rawItem.str,
        x: transform[4],
        y: transform[5] - height,
        width,
        height,
        fontSize,
      });
    }
  });

  return textItems;
}

