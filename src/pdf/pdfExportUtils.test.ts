import { describe, expect, it } from 'vitest';
import { editedPdfFilename, hexToRgb } from './pdfExportUtils';

describe('hexToRgb', () => {
  it('converts hex colors to normalized RGB channels', () => {
    expect(hexToRgb('#146c63')).toEqual({
      r: 20 / 255,
      g: 108 / 255,
      b: 99 / 255,
    });
  });
});

describe('editedPdfFilename', () => {
  it('adds edited suffix to PDF filenames', () => {
    expect(editedPdfFilename('contract.pdf')).toBe('contract-edited.pdf');
  });

  it('handles uppercase PDF extensions', () => {
    expect(editedPdfFilename('contract.PDF')).toBe('contract-edited.pdf');
  });

  it('keeps names without PDF extension intact', () => {
    expect(editedPdfFilename('contract')).toBe('contract-edited.pdf');
  });
});

