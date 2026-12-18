export type Tool = 'select' | 'text' | 'editText' | 'signature';

export type PdfFileState = {
  file: File;
  data: ArrayBuffer;
  name: string;
};

export type PdfPageSize = {
  width: number;
  height: number;
};

export type ExistingTextItem = {
  id: string;
  pageIndex: number;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
};

export type BaseOverlay = {
  id: string;
  pageIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type TextOverlay = BaseOverlay & {
  type: 'text';
  source: 'added' | 'replacement';
  originalText?: string;
  text: string;
  fontSize: number;
  color: string;
};

export type SignatureOverlay = BaseOverlay & {
  type: 'signature';
  imageDataUrl: string;
};

export type Overlay = TextOverlay | SignatureOverlay;
