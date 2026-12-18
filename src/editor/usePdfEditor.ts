import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadPdfDocument, type LoadedPdfDocument } from '../pdf/pdfLoad';
import { getRenderedPageSize, renderPdfPage } from '../pdf/pdfRender';
import { exportPdf } from '../pdfExport';
import {
  createReplacementOverlay as buildReplacementOverlay,
  createSignatureOverlay as buildSignatureOverlay,
  createTextOverlay as buildTextOverlay,
  deleteOverlay as removeOverlay,
  updateOverlay as patchOverlay,
} from './overlayFactories';
import type {
  ExistingTextItem,
  Overlay,
  PdfFileState,
  PdfPageSize,
  Tool,
} from '../types';

const ZOOM_STEP = 0.15;
const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2;

export function usePdfEditor() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageFrameRef = useRef<HTMLDivElement | null>(null);
  const [pdfFile, setPdfFile] = useState<PdfFileState | null>(null);
  const [pdfDocument, setPdfDocument] = useState<LoadedPdfDocument | null>(null);
  const [activePage, setActivePage] = useState(0);
  const [pageSize, setPageSize] = useState<PdfPageSize | null>(null);
  const [pageSizes, setPageSizes] = useState<Record<number, PdfPageSize>>({});
  const [existingTextItems, setExistingTextItems] = useState<ExistingTextItem[]>([]);
  const [zoom, setZoom] = useState(1);
  const [tool, setTool] = useState<Tool>('select');
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isSignatureDialogOpen, setIsSignatureDialogOpen] = useState(false);
  const [pendingSignature, setPendingSignature] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [selectedSourceText, setSelectedSourceText] = useState<ExistingTextItem | null>(null);

  const activePageOverlays = useMemo(
    () => overlays.filter((overlay) => overlay.pageIndex === activePage),
    [activePage, overlays],
  );

  const activePageTextItems = useMemo(
    () => existingTextItems.filter((item) => item.pageIndex === activePage),
    [activePage, existingTextItems],
  );

  const selectedOverlay = useMemo(
    () => overlays.find((overlay) => overlay.id === selectedOverlayId) ?? null,
    [overlays, selectedOverlayId],
  );

  function clearSelection() {
    setSelectedOverlayId(null);
    setEditingTextId(null);
    setSelectedSourceText(null);
  }

  async function handleFile(file: File) {
    setError(null);

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a PDF file.');
      return;
    }

    setIsLoadingPdf(true);

    try {
      const data = await file.arrayBuffer();
      const document = await loadPdfDocument(data);

      setPdfFile({ file, data, name: file.name });
      setPdfDocument(document);
      setActivePage(0);
      setOverlays([]);
      setSelectedOverlayId(null);
      setTool('select');
      setZoom(1);
      setPageSizes({});
      setExistingTextItems([]);
      setSelectedSourceText(null);
    } catch {
      setError('This PDF could not be opened. Try a different file.');
    } finally {
      setIsLoadingPdf(false);
    }
  }

  const renderPage = useCallback(async () => {
    if (!pdfDocument || !canvasRef.current) {
      return;
    }

    const { pageSize: nextSize, textItems: nextTextItems } = await renderPdfPage(
      pdfDocument,
      activePage,
      zoom,
      canvasRef.current,
    );

    setPageSize(nextSize);
    setPageSizes((current) => ({ ...current, [activePage]: nextSize }));
    setExistingTextItems((current) => [
      ...current.filter((item) => item.pageIndex !== activePage),
      ...nextTextItems,
    ]);
  }, [activePage, pdfDocument, zoom]);

  useEffect(() => {
    void renderPage();
  }, [renderPage]);

  function addTextOverlay(x: number, y: number) {
    if (!pageSize) {
      return;
    }

    const overlay = buildTextOverlay(activePage, pageSize, x, y);

    setOverlays((current) => [...current, overlay]);
    setSelectedOverlayId(overlay.id);
    setTool('select');
  }

  function createReplacementOverlay(item: ExistingTextItem, text: string) {
    const overlay = buildReplacementOverlay(item, text, activePage);

    setOverlays((current) => [...current, overlay]);
    setSelectedOverlayId(overlay.id);
    setEditingTextId(overlay.id);
    setSelectedSourceText(null);
    setTool('select');
  }

  function addSignatureOverlay(x: number, y: number, imageDataUrl: string) {
    if (!pageSize) {
      return;
    }

    const overlay = buildSignatureOverlay(activePage, pageSize, x, y, imageDataUrl);

    setOverlays((current) => [...current, overlay]);
    setSelectedOverlayId(overlay.id);
    setPendingSignature(null);
    setTool('select');
  }

  function handlePagePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!pageFrameRef.current) {
      return;
    }

    const clickedBlankPage =
      event.target === pageFrameRef.current || event.target === canvasRef.current;

    if (!pageSize || !clickedBlankPage) {
      return;
    }

    const rect = pageFrameRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (tool === 'text') {
      setSelectedSourceText(null);
      addTextOverlay(x, y);
      return;
    }

    if (tool === 'signature' && pendingSignature) {
      setSelectedSourceText(null);
      addSignatureOverlay(x, y, pendingSignature);
      return;
    }

    setSelectedOverlayId(null);
    setSelectedSourceText(null);
  }

  function updateOverlay(id: string, patch: Partial<Overlay>) {
    setOverlays((current) => patchOverlay(current, id, patch));
  }

  function deleteSelectedOverlay() {
    if (!selectedOverlayId) {
      return;
    }

    setOverlays((current) => removeOverlay(current, selectedOverlayId));
    clearSelection();
  }

  async function handleExport() {
    if (!pdfFile || !pdfDocument) {
      return;
    }

    setIsExporting(true);
    setError(null);

    try {
      const sizes = { ...pageSizes };

      for (let index = 0; index < pdfDocument.numPages; index += 1) {
        if (!sizes[index]) {
          sizes[index] = await getRenderedPageSize(pdfDocument, index, zoom);
        }
      }

      await exportPdf(pdfFile.data, overlays, sizes, pdfFile.name);
    } catch {
      setError('The edited PDF could not be generated. Your edits are still here.');
    } finally {
      setIsExporting(false);
    }
  }

  function selectPage(pageIndex: number) {
    setActivePage(pageIndex);
    clearSelection();
  }

  function selectOverlay(overlayId: string) {
    setSelectedOverlayId(overlayId);
    setSelectedSourceText(null);
  }

  function selectSourceText(item: ExistingTextItem) {
    setSelectedSourceText(item);
    setSelectedOverlayId(null);
    setEditingTextId(null);
  }

  function handleSignatureToolSelected() {
    if (pendingSignature) {
      setTool('signature');
    } else {
      setIsSignatureDialogOpen(true);
    }
  }

  function placeDrawnSignature(imageDataUrl: string) {
    if (pageSize) {
      addSignatureOverlay(
        (pageSize.width - Math.min(240, pageSize.width * 0.45)) / 2,
        pageSize.height * 0.68,
        imageDataUrl,
      );
    } else {
      setPendingSignature(imageDataUrl);
      setTool('signature');
    }

    setIsSignatureDialogOpen(false);
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Delete' || event.key === 'Backspace') {
        const target = event.target as HTMLElement | null;

        if (
          target?.tagName === 'INPUT' ||
          target?.tagName === 'TEXTAREA' ||
          target?.isContentEditable
        ) {
          return;
        }

        deleteSelectedOverlay();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  return {
    activePage,
    activePageOverlays,
    activePageTextItems,
    canvasRef,
    clearSelection,
    createReplacementOverlay,
    deleteSelectedOverlay,
    editingTextId,
    error,
    handleExport,
    handleFile,
    handlePagePointerDown,
    handleSignatureToolSelected,
    isExporting,
    isLoadingPdf,
    isSignatureDialogOpen,
    pageFrameRef,
    pageSize,
    pdfDocument,
    pdfFile,
    placeDrawnSignature,
    selectOverlay,
    selectPage,
    selectSourceText,
    selectedOverlay,
    selectedOverlayId,
    selectedSourceText,
    setEditingTextId,
    setIsSignatureDialogOpen,
    setTool,
    setZoom,
    tool,
    updateOverlay,
    zoom,
  };
}

export { MAX_ZOOM, MIN_ZOOM, ZOOM_STEP };

