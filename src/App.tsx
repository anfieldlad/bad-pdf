import { EditorToolbar } from './editor/EditorToolbar';
import { OverlayLayer } from './editor/OverlayLayer';
import { PageSidebar } from './editor/PageSidebar';
import { PropertiesPanel } from './editor/PropertiesPanel';
import { TopBar } from './editor/TopBar';
import { UploadScreen } from './editor/UploadScreen';
import { MAX_ZOOM, MIN_ZOOM, usePdfEditor, ZOOM_STEP } from './editor/usePdfEditor';
import { SignatureDialog } from './SignatureDialog';

function App() {
  const {
    activePage,
    activePageOverlays,
    activePageTextItems,
    canvasRef,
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
  } = usePdfEditor();

  if (!pdfDocument || !pdfFile) {
    return (
      <UploadScreen
        error={error}
        isLoadingPdf={isLoadingPdf}
        onFileSelected={(file) => void handleFile(file)}
      />
    );
  }

  return (
    <main className="editor-shell">
      <TopBar
        fileName={pdfFile.name}
        pageCount={pdfDocument.numPages}
        isExporting={isExporting}
        onExport={() => void handleExport()}
        onFileSelected={(file) => void handleFile(file)}
      />

      <PageSidebar
        activePage={activePage}
        pageCount={pdfDocument.numPages}
        onPageSelected={selectPage}
      />

      <section className="workspace">
        <EditorToolbar
          tool={tool}
          zoom={zoom}
          onToolSelected={setTool}
          onSignatureSelected={handleSignatureToolSelected}
          onZoomOut={() => setZoom((current) => Math.max(MIN_ZOOM, current - ZOOM_STEP))}
          onZoomIn={() => setZoom((current) => Math.min(MAX_ZOOM, current + ZOOM_STEP))}
        />

        {error ? <p className="editor-error">{error}</p> : null}

        <div className="canvas-scroller">
          <div
            ref={pageFrameRef}
            className={tool === 'select' ? 'page-frame' : 'page-frame placing'}
            style={pageSize ? { width: pageSize.width, height: pageSize.height } : undefined}
            onPointerDown={handlePagePointerDown}
          >
            <canvas ref={canvasRef} />

            {pageSize ? (
              <OverlayLayer
                activePageOverlays={activePageOverlays}
                activePageTextItems={activePageTextItems}
                editingTextId={editingTextId}
                selectedOverlayId={selectedOverlayId}
                tool={tool}
                onEditText={setEditingTextId}
                onSelectOverlay={selectOverlay}
                onSelectSourceText={selectSourceText}
                onUpdateOverlay={updateOverlay}
              />
            ) : null}
          </div>
        </div>
      </section>

      <PropertiesPanel
        selectedOverlay={selectedOverlay}
        selectedSourceText={selectedSourceText}
        tool={tool}
        onCreateReplacement={createReplacementOverlay}
        onDeleteSelected={deleteSelectedOverlay}
        onUpdateOverlay={updateOverlay}
      />

      {isSignatureDialogOpen ? (
        <SignatureDialog
          onCancel={() => setIsSignatureDialogOpen(false)}
          onSave={placeDrawnSignature}
        />
      ) : null}
    </main>
  );
}

export default App;
