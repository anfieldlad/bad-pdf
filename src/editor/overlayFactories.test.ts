import { describe, expect, it, vi } from 'vitest';
import {
  createReplacementOverlay,
  createSignatureOverlay,
  createTextOverlay,
  deleteOverlay,
  updateOverlay,
} from './overlayFactories';
import type { Overlay } from '../types';

describe('overlay factories', () => {
  it('creates added text overlays with bounded defaults', () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue(
      '00000000-0000-4000-8000-000000000001',
    );

    expect(createTextOverlay(2, { width: 300, height: 200 }, 290, 190)).toMatchObject({
      id: '00000000-0000-4000-8000-000000000001',
      type: 'text',
      source: 'added',
      pageIndex: 2,
      x: 80,
      y: 136,
      width: 220,
      height: 48,
    });
  });

  it('creates replacement overlays from detected source text', () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue(
      '00000000-0000-4000-8000-000000000002',
    );

    const overlay = createReplacementOverlay(
      {
        id: 'source',
        pageIndex: 0,
        text: 'Original',
        x: 10,
        y: 20,
        width: 40,
        height: 12,
        fontSize: 11.4,
      },
      'Changed',
      0,
    );

    expect(overlay).toMatchObject({
      id: '00000000-0000-4000-8000-000000000002',
      type: 'text',
      source: 'replacement',
      originalText: 'Original',
      text: 'Changed',
      width: 60,
      height: 24,
      fontSize: 11,
    });
  });

  it('creates signatures with bounded default sizing', () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue(
      '00000000-0000-4000-8000-000000000003',
    );

    expect(
      createSignatureOverlay(0, { width: 400, height: 600 }, 390, 590, 'data:image/png;base64,x'),
    ).toMatchObject({
      id: '00000000-0000-4000-8000-000000000003',
      type: 'signature',
      pageIndex: 0,
      x: 220,
      y: 528,
      width: 180,
      height: 72,
    });
  });
});

describe('overlay mutations', () => {
  const overlays: Overlay[] = [
    {
      id: 'one',
      type: 'text',
      source: 'added',
      pageIndex: 0,
      x: 0,
      y: 0,
      width: 100,
      height: 20,
      text: 'One',
      fontSize: 12,
      color: '#000000',
    },
  ];

  it('updates overlays by id', () => {
    expect(updateOverlay(overlays, 'one', { x: 24 })[0].x).toBe(24);
  });

  it('deletes overlays by id', () => {
    expect(deleteOverlay(overlays, 'one')).toEqual([]);
  });
});
