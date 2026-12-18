# Refactoring Plan

## Executive Summary

The current app is a functional MVP, but it is not yet production-grade. The main issue is that `src/App.tsx` owns too many responsibilities: PDF loading, rendering, text detection, editor state, overlay editing, export orchestration, toolbar UI, layout UI, properties UI, and interaction behavior. `src/styles.css` has the same problem on the styling side.

The next refactor should preserve behavior while separating product areas into clear modules that humans can reason about, test, and modify safely.

## Current Structure Review

### What Is Working

- The app has a simple Vite + React + TypeScript setup.
- PDF rendering and export are already separated at a basic level.
- Types for overlays exist in `src/types.ts`.
- Build and lint pass.
- The MVP user flow is present:
  - Upload PDF.
  - Render PDF.
  - Add text.
  - Visually replace detected text.
  - Draw signature.
  - Move and resize overlays.
  - Download edited PDF.

### Main Maintainability Problems

- `src/App.tsx` is too large at more than 800 lines.
- UI components, PDF logic, editor state, and interaction logic are tightly coupled.
- PDF coordinate conversion is duplicated conceptually between rendering and export.
- Existing text replacement behavior is spread across detection, UI selection, overlay creation, and export.
- State is managed through many independent `useState` calls, making behavior harder to trace.
- CSS is global and monolithic, which has already caused repeated layout regressions in the right panel.
- There are no automated tests for high-risk behavior such as coordinate conversion, export placement, or text replacement.
- Dependencies use `"latest"`, which is risky for reproducible production builds.
- The app does not yet have error boundaries, user-facing export diagnostics, or browser compatibility guards.

## Target Architecture

Recommended structure:

```text
src/
  app/
    App.tsx
    AppLayout.tsx
  components/
    Attribution.tsx
    Button.tsx
    IconButton.tsx
    Field.tsx
  editor/
    EditorShell.tsx
    EditorToolbar.tsx
    PageSidebar.tsx
    PdfWorkspace.tsx
    PropertiesPanel.tsx
    overlays/
      OverlayLayer.tsx
      TextOverlayBox.tsx
      SignatureOverlayBox.tsx
      SourceTextHotspot.tsx
    signature/
      SignatureDialog.tsx
      useSignaturePad.ts
  pdf/
    pdfLoad.ts
    pdfRender.ts
    pdfTextDetection.ts
    pdfExport.ts
    pdfCoordinates.ts
  state/
    editorStore.ts
    editorActions.ts
    history.ts
  styles/
    base.css
    layout.css
    editor.css
    forms.css
  types/
    editor.ts
    pdf.ts
```

## Refactoring Phases

### Phase 1: Stabilize Dependencies And Project Hygiene

Goal: Make the project reproducible and safer to change.

Tasks:

- Replace `"latest"` dependencies with pinned semver versions from the current lockfile.
- Add `format` script with Prettier.
- Add `typecheck` script separate from `build`.
- Add `test` script, initially using Vitest.
- Add a `src/constants.ts` or scoped constants files for zoom, default overlay sizes, colors, and file constraints.
- Keep `.gitignore`, README, license, and planning docs updated.

Acceptance criteria:

- `npm install` produces predictable versions.
- `npm run typecheck`, `npm run lint`, and `npm run build` all pass.
- New contributors can understand basic commands from README.

### Phase 2: Extract PDF Domain Logic

Goal: Move PDF-specific behavior out of React components.

Tasks:

- Move PDF loading to `src/pdf/pdfLoad.ts`.
- Move page rendering to `src/pdf/pdfRender.ts`.
- Move text extraction and text item normalization to `src/pdf/pdfTextDetection.ts`.
- Move coordinate conversion helpers to `src/pdf/pdfCoordinates.ts`.
- Keep export in `src/pdf/pdfExport.ts`, but make it depend on shared coordinate helpers.
- Add unit tests for:
  - Rendered coordinate to PDF coordinate conversion.
  - PDF coordinate to rendered coordinate conversion.
  - Replacement rectangle sizing.
  - Filename generation.

Acceptance criteria:

- `App.tsx` no longer imports `pdfjs-dist` directly.
- Export and rendering share the same coordinate conversion model.
- Coordinate conversion tests pass.

### Phase 3: Extract Editor State

Goal: Replace many local `useState` calls with an explicit editor state model.

Tasks:

- Create `src/state/editorStore.ts` using Zustand, which is already installed.
- Store:
  - PDF file metadata.
  - Active page.
  - Page sizes.
  - Current tool.
  - Overlays.
  - Selected overlay.
  - Selected source text.
  - Editing text ID.
  - Loading/exporting/error state.
- Create typed editor actions:
  - `loadPdfSuccess`.
  - `setActivePage`.
  - `setTool`.
  - `addTextOverlay`.
  - `addSignatureOverlay`.
  - `createReplacementOverlay`.
  - `updateOverlay`.
  - `deleteOverlay`.
  - `clearSelection`.
- Add tests for reducer/action behavior if actions are pure enough.

Acceptance criteria:

- Component state becomes mostly view-only refs and local dialog state.
- Overlay mutations happen through named actions.
- It is easy to trace what happens when the user selects, edits, deletes, or exports.

### Phase 4: Split UI Components

Goal: Make UI readable and changeable without scrolling through one giant file.

Tasks:

- Extract upload screen:
  - `UploadScreen.tsx`
- Extract editor layout:
  - `EditorShell.tsx`
  - `TopBar.tsx`
  - `PageSidebar.tsx`
  - `EditorToolbar.tsx`
  - `PdfWorkspace.tsx`
  - `PropertiesPanel.tsx`
- Extract overlay rendering:
  - `OverlayLayer.tsx`
  - `TextOverlayBox.tsx`
  - `SignatureOverlayBox.tsx`
  - `SourceTextHotspot.tsx`
- Move `SignatureDialog.tsx` into `editor/signature/`.
- Extract common attribution component:
  - `Attribution.tsx`

Acceptance criteria:

- `App.tsx` becomes orchestration only, ideally under 120 lines.
- No component file should exceed roughly 250 lines unless there is a strong reason.
- Toolbar, sidebar, workspace, and properties panel can be modified independently.

### Phase 5: Refactor Styling

Goal: Stop global CSS from becoming a source of layout regressions.

Tasks:

- Split `src/styles.css` into scoped CSS files:
  - `base.css`
  - `layout.css`
  - `editor.css`
  - `forms.css`
  - `dialogs.css`
- Introduce design tokens:
  - spacing scale.
  - colors.
  - borders.
  - shadows.
  - panel widths.
- Standardize form controls through reusable classes or components.
- Remove ad hoc width hacks such as control-specific `calc(100% - 12px)` once panel layout is cleanly modeled.
- Prefer layout wrappers/gutters over per-control width patches.

Acceptance criteria:

- Right panel spacing is defined once by panel/content layout.
- Toolbar button sizing is consistent.
- CSS changes for one panel do not unexpectedly affect other surfaces.

### Phase 6: Improve Editing Model

Goal: Make text and signature editing predictable for users and developers.

Tasks:

- Introduce explicit editor modes:
  - `idle`.
  - `placingText`.
  - `selectingSourceText`.
  - `editingOverlayText`.
  - `placingSignature`.
- Replace implicit state combinations with a small state machine or derived selectors.
- Make source-text selection behavior explicit:
  - selecting original text does not create an overlay.
  - committing replacement creates exactly one overlay.
  - selecting the same source text again should edit the existing replacement, not create duplicates.
- Add undo/redo history around overlay mutations.
- Add keyboard behavior:
  - Escape clears selection/editing.
  - Delete removes selected overlay.
  - Cmd/Ctrl+Z undo.
  - Cmd/Ctrl+Shift+Z redo.

Acceptance criteria:

- No duplicate replacement overlays for the same source text unless the user explicitly adds another.
- Clicking outside consistently closes selection/editing.
- Undo/redo works for add, move, resize, edit, and delete.

### Phase 7: Export Reliability

Goal: Make downloaded PDFs match the editor preview more consistently.

Tasks:

- Use shared coordinate conversion helpers from Phase 2.
- Add export tests with known page sizes and overlay positions.
- Handle multiline text intentionally:
  - either constrain to single-line text,
  - or implement line wrapping consistently in preview and export.
- Preserve aspect ratio for signatures by default.
- Add guardrails for unsupported PDFs:
  - encrypted PDFs.
  - scanned image-only PDFs.
  - PDFs with no extractable text.
- Show user-facing export errors with actionable messages.

Acceptance criteria:

- Exported overlay positions match preview within a small tolerance.
- Replacement text covers the intended source text region.
- Signature export dimensions match preview.

### Phase 8: Production UX And Accessibility

Goal: Make the app feel dependable and accessible.

Tasks:

- Add accessible labels to icon-only toolbar buttons beyond `title`.
- Add focus styles for keyboard users.
- Add loading states for page rendering and text extraction.
- Add empty states for PDFs with no selectable text.
- Add non-blocking toast/status area for actions such as signature placed, text replaced, export complete.
- Add error boundary around the editor.
- Add responsive design QA for:
  - 1440px desktop.
  - 1280px laptop.
  - 1024px tablet landscape.
  - 768px tablet portrait.

Acceptance criteria:

- Keyboard-only users can operate major actions.
- Screen readers receive meaningful labels.
- Loading and error states do not leave the editor in an ambiguous state.

### Phase 9: Testing Strategy

Goal: Protect high-risk behavior from regressions.

Recommended test layers:

- Unit tests with Vitest:
  - coordinate conversion.
  - overlay actions.
  - filename generation.
  - color parsing.
- Component tests with React Testing Library:
  - toolbar mode changes.
  - properties panel behavior.
  - selection clearing.
  - signature dialog save flow.
- Browser tests with Playwright:
  - upload PDF.
  - add text.
  - replace detected text.
  - add signature.
  - download output.

Acceptance criteria:

- CI can run lint, typecheck, unit tests, and build.
- At least one browser test covers the main happy path.

## Recommended Priority Order

1. Pin dependencies and add `typecheck`/`test` scripts.
2. Extract PDF domain modules and coordinate helpers.
3. Extract editor store/actions.
4. Split `App.tsx` into components.
5. Split CSS and remove layout hacks.
6. Add tests around coordinate conversion and overlay state.
7. Improve text replacement duplicate handling and undo/redo.
8. Add accessibility and responsive QA.

## Suggested First PR

Scope:

- Pin dependency versions.
- Add `npm run typecheck`.
- Extract `pdfCoordinates.ts`.
- Move `hexToRgb`, filename generation, and coordinate conversion into tested utility functions.
- Add Vitest with initial unit tests.

Why this first:

- It lowers production risk immediately.
- It does not require redesigning the UI.
- It creates a safe base for later component and state refactors.

## Production Readiness Checklist

- [ ] Dependencies pinned.
- [ ] Typecheck script added.
- [ ] Unit test framework added.
- [ ] PDF coordinate helpers tested.
- [ ] Editor state extracted.
- [ ] `App.tsx` reduced to orchestration.
- [ ] CSS split into maintainable files.
- [ ] Undo/redo implemented.
- [ ] Source text replacement duplicate behavior fixed.
- [ ] Export preview parity tested.
- [ ] Accessibility pass completed.
- [ ] Playwright happy-path test added.
- [ ] CI workflow added.

