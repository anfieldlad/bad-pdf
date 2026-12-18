import { describe, expect, it } from 'vitest';
import { renderedOverlayToPdfRect } from './pdfCoordinates';

describe('renderedOverlayToPdfRect', () => {
  it('converts rendered top-left coordinates to PDF bottom-left coordinates', () => {
    const rect = renderedOverlayToPdfRect(
      { x: 100, y: 150, width: 200, height: 50 },
      { width: 1000, height: 1500 },
      { width: 500, height: 750 },
    );

    expect(rect).toEqual({
      x: 50,
      y: 650,
      width: 100,
      height: 25,
    });
  });
});
