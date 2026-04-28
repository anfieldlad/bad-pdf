import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Rnd } from 'react-rnd';
import {
  Download,
  Edit3,
  FileText,
  MousePointer2,
  Signature,
  Trash2,
  Type,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.mjs?url';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { exportPdf } from './pdfExport';
import { SignatureDialog } from './SignatureDialog';
import type { Overlay, PdfFileState, PdfPageSize, TextOverlay, Tool } from './types';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

const ZOOM_STEP = 0.15;
const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2;

type ExistingTextItem = {
  id: string;
  pageIndex: number;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
};

type PdfTextContentItem = {
  str: string;
  transform: number[];
  width: number;
  height: number;
};

function createId() {
  return crypto.randomUUID();
}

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

function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageFrameRef = useRef<HTMLDivElement | null>(null);
  const [pdfFile, setPdfFile] = useState<PdfFileState | null>(null);
  const [pdfDocument, setPdfDocument] = useState<PDFDocumentProxy | null>(null);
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

  async function handleFile(file: File) {
    setError(null);

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a PDF file.');
      return;
    }

    setIsLoadingPdf(true);

    try {
      const data = await file.arrayBuffer();
      const document = await pdfjsLib.getDocument({ data: data.slice(0) }).promise;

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

  function handleFileInput(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (file) {
      void handleFile(file);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const file = event.dataTransfer.files[0];

    if (file) {
      void handleFile(file);
    }
  }

  const renderPage = useCallback(async () => {
    if (!pdfDocument || !canvasRef.current) {
      return;
    }

    const page = await pdfDocument.getPage(activePage + 1);
    const viewport = page.getViewport({ scale: 1.35 * zoom });
    const outputScale = Math.min(window.devicePixelRatio || 1, 3);
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) {
      return;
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

    const nextSize = { width: viewport.width, height: viewport.height };
    const textContent = await page.getTextContent();
    const nextTextItems: ExistingTextItem[] = [];

    textContent.items.forEach((rawItem, index) => {
      const item: unknown = rawItem;

      if (isPdfTextContentItem(item)) {
        const transform = pdfjsLib.Util.transform(viewport.transform, item.transform);
        const fontSize = Math.max(8, Math.hypot(transform[2], transform[3]));
        const width = Math.max(8, item.width * viewport.scale);
        const height = Math.max(fontSize, item.height * viewport.scale || fontSize);

        if (item.str.trim().length > 0 && width > 3) {
          nextTextItems.push({
            id: `${activePage}-${index}-${item.str}`,
            pageIndex: activePage,
            text: item.str,
            x: transform[4],
            y: transform[5] - height,
            width,
            height,
            fontSize,
          });
        }
      }
    });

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

    const overlay: TextOverlay = {
      id: createId(),
      type: 'text',
      source: 'added',
      pageIndex: activePage,
      x: Math.min(x, pageSize.width - 220),
      y: Math.min(y, pageSize.height - 64),
      width: 220,
      height: 48,
      text: 'New text',
      fontSize: 18,
      color: '#172026',
    };

    setOverlays((current) => [...current, overlay]);
    setSelectedOverlayId(overlay.id);
    setTool('select');
  }

  function createReplacementOverlay(item: ExistingTextItem, text: string) {
    const overlay: TextOverlay = {
      id: createId(),
      type: 'text',
      source: 'replacement',
      originalText: item.text,
      pageIndex: activePage,
      x: item.x,
      y: item.y,
      width: Math.max(item.width + 8, 60),
      height: Math.max(item.height + 4, 24),
      text,
      fontSize: Math.max(8, Math.round(item.fontSize)),
      color: '#172026',
    };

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

    const defaultWidth = Math.min(240, pageSize.width * 0.45);
    const defaultHeight = defaultWidth * 0.4;
    const overlay: Overlay = {
      id: createId(),
      type: 'signature',
      pageIndex: activePage,
      x: Math.max(0, Math.min(x, pageSize.width - defaultWidth)),
      y: Math.max(0, Math.min(y, pageSize.height - defaultHeight)),
      width: defaultWidth,
      height: defaultHeight,
      imageDataUrl,
    };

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
    setOverlays((current) =>
      current.map((overlay) =>
        overlay.id === id ? ({ ...overlay, ...patch } as Overlay) : overlay,
      ),
    );
  }

  function deleteSelectedOverlay() {
    if (!selectedOverlayId) {
      return;
    }

    setOverlays((current) => current.filter((overlay) => overlay.id !== selectedOverlayId));
    setSelectedOverlayId(null);
    setEditingTextId(null);
    setSelectedSourceText(null);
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
          const page = await pdfDocument.getPage(index + 1);
          const viewport = page.getViewport({ scale: 1.35 * zoom });
          sizes[index] = { width: viewport.width, height: viewport.height };
        }
      }

      await exportPdf(pdfFile.data, overlays, sizes, pdfFile.name);
    } catch {
      setError('The edited PDF could not be generated. Your edits are still here.');
    } finally {
      setIsExporting(false);
    }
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

  function renderUploadScreen() {
    return (
      <main className="upload-screen">
        <div className="brand-lockup">
          <FileText aria-hidden="true" size={32} />
          <span>Bad PDF</span>
        </div>

        <section
          className="upload-panel"
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
        >
          <div>
            <p className="eyebrow">Client-side PDF editor</p>
            <h1>Upload a PDF to add text and signatures.</h1>
            <p>
              Edit your document in the browser, place the details you need, then
              download the finished PDF.
            </p>
          </div>

          <div className="drop-zone">
            <Upload aria-hidden="true" size={28} />
            <strong>Drop a PDF here</strong>
            <span>or choose a file from your device</span>
            <button
              className="primary-button"
              type="button"
              disabled={isLoadingPdf}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload aria-hidden="true" size={16} />
              {isLoadingPdf ? 'Opening PDF...' : 'Upload PDF'}
            </button>
          </div>

          {error ? <p className="error-message">{error}</p> : null}

          <input
            ref={fileInputRef}
            className="sr-only"
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileInput}
          />
        </section>

        <p className="creator-credit upload-creator">
          Created by{' '}
          <a className="creator-link" href="https://badai.tech/" target="_blank" rel="noreferrer">
            BAD AI
          </a>
        </p>
      </main>
    );
  }

  if (!pdfDocument || !pdfFile) {
    return renderUploadScreen();
  }

  return (
    <main className="editor-shell">
      <header className="top-bar">
        <div className="file-meta">
          <div className="brand-icon">
            <FileText aria-hidden="true" size={19} />
          </div>
          <div>
            <strong>{pdfFile.name}</strong>
            <span>
              {pdfDocument.numPages} page{pdfDocument.numPages === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        <div className="top-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload aria-hidden="true" size={16} />
            Replace
          </button>
          <button
            className="primary-button"
            type="button"
            disabled={isExporting}
            onClick={() => void handleExport()}
          >
            <Download aria-hidden="true" size={16} />
            {isExporting ? 'Preparing...' : 'Download'}
          </button>
        </div>

        <input
          ref={fileInputRef}
          className="sr-only"
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileInput}
        />
      </header>

      <aside className="page-sidebar" aria-label="Pages">
        <div>
          <p className="panel-kicker">Pages</p>
          <div className="page-list">
            {Array.from({ length: pdfDocument.numPages }, (_, index) => (
              <button
                className={index === activePage ? 'page-chip active' : 'page-chip'}
                key={index}
                type="button"
                onClick={() => {
                  setActivePage(index);
                  setSelectedOverlayId(null);
                  setEditingTextId(null);
                  setSelectedSourceText(null);
                }}
              >
                <span>{index + 1}</span>
                Page {index + 1}
              </button>
            ))}
          </div>
        </div>

        <p className="creator-credit sidebar-creator">
          Created by{' '}
          <a className="creator-link" href="https://badai.tech/" target="_blank" rel="noreferrer">
            BAD AI
          </a>
        </p>
      </aside>

      <section className="workspace">
        <div className="tool-strip" aria-label="Editor tools">
          <button
            className={tool === 'select' ? 'tool-button active' : 'tool-button'}
            type="button"
            onClick={() => setTool('select')}
            title="Select"
          >
            <MousePointer2 aria-hidden="true" size={17} />
          </button>
          <button
            className={tool === 'text' ? 'tool-button active' : 'tool-button'}
            type="button"
            onClick={() => setTool('text')}
            title="Add text"
          >
            <Type aria-hidden="true" size={18} />
          </button>
          <button
            className={tool === 'editText' ? 'tool-button active' : 'tool-button'}
            type="button"
            onClick={() => setTool('editText')}
            title="Edit original text"
          >
            <Edit3 aria-hidden="true" size={17} />
          </button>
          <button
            className={tool === 'signature' ? 'tool-button active' : 'tool-button'}
            type="button"
            onClick={() => {
              if (pendingSignature) {
                setTool('signature');
              } else {
                setIsSignatureDialogOpen(true);
              }
            }}
            title="Add signature"
          >
            <Signature aria-hidden="true" size={18} />
          </button>
          <span className="tool-divider" />
          <button
            className="tool-button"
            type="button"
            onClick={() => setZoom((current) => Math.max(MIN_ZOOM, current - ZOOM_STEP))}
            title="Zoom out"
          >
            <ZoomOut aria-hidden="true" size={18} />
          </button>
          <span className="zoom-label">{Math.round(zoom * 100)}%</span>
          <button
            className="tool-button"
            type="button"
            onClick={() => setZoom((current) => Math.min(MAX_ZOOM, current + ZOOM_STEP))}
            title="Zoom in"
          >
            <ZoomIn aria-hidden="true" size={18} />
          </button>
        </div>

        {error ? <p className="editor-error">{error}</p> : null}

        <div className="canvas-scroller">
          <div
            ref={pageFrameRef}
            className={tool === 'select' ? 'page-frame' : 'page-frame placing'}
            style={pageSize ? { width: pageSize.width, height: pageSize.height } : undefined}
            onPointerDown={handlePagePointerDown}
          >
            <canvas ref={canvasRef} />

            {pageSize
              ? activePageTextItems.map((item) => (
                  <button
                    aria-label={`Edit original text: ${item.text}`}
                    className={
                      tool === 'editText'
                        ? 'source-text-hotspot active'
                        : 'source-text-hotspot'
                    }
                    key={item.id}
                    style={{
                      left: item.x,
                      top: item.y,
                      width: item.width,
                      height: item.height,
                    }}
                    tabIndex={tool === 'editText' ? 0 : -1}
                    title={tool === 'editText' ? `Edit: ${item.text}` : undefined}
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();

                      if (tool === 'editText') {
                        setSelectedSourceText(item);
                        setSelectedOverlayId(null);
                        setEditingTextId(null);
                      }
                    }}
                  />
                ))
              : null}

            {pageSize
              ? activePageOverlays.map((overlay) => (
                  <Rnd
                    bounds="parent"
                    className={
                      [
                        'overlay-box',
                        overlay.type === 'text' && overlay.source === 'replacement'
                          ? 'replacement-overlay-box'
                          : '',
                        overlay.id === selectedOverlayId ? 'selected' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')
                    }
                    key={overlay.id}
                    size={{ width: overlay.width, height: overlay.height }}
                    position={{ x: overlay.x, y: overlay.y }}
                    onMouseDown={(event: MouseEvent) => {
                      event.stopPropagation();
                      setSelectedOverlayId(overlay.id);
                      setSelectedSourceText(null);
                    }}
                    onDoubleClick={(event: MouseEvent) => {
                      event.stopPropagation();

                      if (overlay.type === 'text') {
                        setEditingTextId(overlay.id);
                      }
                    }}
                    disableDragging={editingTextId === overlay.id}
                    onDragStop={(_, data) =>
                      updateOverlay(overlay.id, { x: data.x, y: data.y })
                    }
                    onResizeStop={(_, __, ref, ___, position) =>
                      updateOverlay(overlay.id, {
                        width: ref.offsetWidth,
                        height: ref.offsetHeight,
                        x: position.x,
                        y: position.y,
                      })
                    }
                  >
                    {overlay.type === 'text' ? (
                      editingTextId === overlay.id ? (
                        <textarea
                          autoFocus
                          className="text-overlay text-overlay-input"
                          style={{ color: overlay.color, fontSize: overlay.fontSize }}
                          value={overlay.text}
                          onBlur={() => setEditingTextId(null)}
                          onChange={(event) =>
                            updateOverlay(overlay.id, { text: event.target.value })
                          }
                          onKeyDown={(event) => {
                            if (event.key === 'Escape') {
                              event.currentTarget.blur();
                            }
                          }}
                        />
                      ) : (
                        <button
                          className="text-overlay text-overlay-button"
                          style={{ color: overlay.color, fontSize: overlay.fontSize }}
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedOverlayId(overlay.id);
                            setSelectedSourceText(null);
                          }}
                        >
                          {overlay.text}
                        </button>
                      )
                    ) : (
                      <img
                        className="signature-overlay"
                        src={overlay.imageDataUrl}
                        alt="Placed signature"
                      />
                    )}
                  </Rnd>
                ))
              : null}
          </div>
        </div>
      </section>

      <aside className="properties-panel">
        <p className="panel-kicker">Properties</p>

        {!selectedOverlay && !selectedSourceText ? (
          <div className="empty-properties">
            <strong>{tool === 'select' ? 'No element selected' : 'Place element'}</strong>
            <span>
              {tool === 'text'
                ? 'Click the page to add text.'
                : tool === 'editText'
                  ? 'Click highlighted original text to replace it.'
                : tool === 'signature'
                  ? 'Click the page to place the signature.'
                  : 'Select text or a signature to edit it.'}
            </span>
          </div>
        ) : null}

        {selectedSourceText ? (
          <div className="property-stack">
            <div className="replacement-note">
              Selected original text: <strong>{selectedSourceText.text}</strong>
            </div>
            <label>
              Replacement text
              <input
                autoFocus
                defaultValue={selectedSourceText.text}
                onChange={(event) => {
                  createReplacementOverlay(selectedSourceText, event.target.value);
                }}
              />
            </label>
          </div>
        ) : null}

        {selectedOverlay?.type === 'text' ? (
          <div className="property-stack">
            {selectedOverlay.source === 'replacement' ? (
              <div className="replacement-note">
                Replacing original text: <strong>{selectedOverlay.originalText}</strong>
              </div>
            ) : null}
            <label>
              Text
              <input
                value={selectedOverlay.text}
                onChange={(event) =>
                  updateOverlay(selectedOverlay.id, { text: event.target.value })
                }
              />
            </label>
            <label>
              Size
              <input
                type="number"
                min="8"
                max="96"
                value={selectedOverlay.fontSize}
                onChange={(event) =>
                  updateOverlay(selectedOverlay.id, {
                    fontSize: Number(event.target.value),
                  })
                }
              />
            </label>
            <label>
              Color
              <input
                type="color"
                value={selectedOverlay.color}
                onChange={(event) =>
                  updateOverlay(selectedOverlay.id, { color: event.target.value })
                }
              />
            </label>
            <button className="danger-button" type="button" onClick={deleteSelectedOverlay}>
              <Trash2 aria-hidden="true" size={16} />
              Delete text
            </button>
          </div>
        ) : null}

        {selectedOverlay?.type === 'signature' ? (
          <div className="property-stack">
            <div className="signature-preview">
              <img src={selectedOverlay.imageDataUrl} alt="Selected signature" />
            </div>
            <button className="danger-button" type="button" onClick={deleteSelectedOverlay}>
              <Trash2 aria-hidden="true" size={16} />
              Delete signature
            </button>
          </div>
        ) : null}
      </aside>

      {isSignatureDialogOpen ? (
        <SignatureDialog
          onCancel={() => setIsSignatureDialogOpen(false)}
          onSave={(imageDataUrl) => {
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
          }}
        />
      ) : null}
    </main>
  );
}

export default App;
