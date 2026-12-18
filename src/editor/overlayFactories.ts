import type {
  ExistingTextItem,
  Overlay,
  PdfPageSize,
  SignatureOverlay,
  TextOverlay,
} from '../types';

export function createId() {
  return crypto.randomUUID();
}

export function createTextOverlay(
  pageIndex: number,
  pageSize: PdfPageSize,
  x: number,
  y: number,
): TextOverlay {
  return {
    id: createId(),
    type: 'text',
    source: 'added',
    pageIndex,
    x: Math.min(x, pageSize.width - 220),
    y: Math.min(y, pageSize.height - 64),
    width: 220,
    height: 48,
    text: 'New text',
    fontSize: 18,
    color: '#172026',
  };
}

export function createReplacementOverlay(
  item: ExistingTextItem,
  text: string,
  pageIndex: number,
): TextOverlay {
  return {
    id: createId(),
    type: 'text',
    source: 'replacement',
    originalText: item.text,
    pageIndex,
    x: item.x,
    y: item.y,
    width: Math.max(item.width + 8, 60),
    height: Math.max(item.height + 4, 24),
    text,
    fontSize: Math.max(8, Math.round(item.fontSize)),
    color: '#172026',
  };
}

export function createSignatureOverlay(
  pageIndex: number,
  pageSize: PdfPageSize,
  x: number,
  y: number,
  imageDataUrl: string,
): SignatureOverlay {
  const defaultWidth = Math.min(240, pageSize.width * 0.45);
  const defaultHeight = defaultWidth * 0.4;

  return {
    id: createId(),
    type: 'signature',
    pageIndex,
    x: Math.max(0, Math.min(x, pageSize.width - defaultWidth)),
    y: Math.max(0, Math.min(y, pageSize.height - defaultHeight)),
    width: defaultWidth,
    height: defaultHeight,
    imageDataUrl,
  };
}

export function updateOverlay(
  overlays: Overlay[],
  id: string,
  patch: Partial<Overlay>,
): Overlay[] {
  return overlays.map((overlay) =>
    overlay.id === id ? ({ ...overlay, ...patch } as Overlay) : overlay,
  );
}

export function deleteOverlay(overlays: Overlay[], id: string): Overlay[] {
  return overlays.filter((overlay) => overlay.id !== id);
}

