# AGENTS.md

## Project Context

This project is a web-based PDF editor. The product and implementation plan are defined in [REQUIREMENTS.md](./REQUIREMENTS.md).

Before making product, UX, architecture, or implementation decisions, read `REQUIREMENTS.md` and keep changes aligned with the documented MVP scope.

## Current Product Scope

The first release should focus on:

- Uploading a PDF.
- Rendering PDF pages in the browser.
- Adding text overlays.
- Adding signatures.
- Moving, resizing, editing, and deleting added elements.
- Downloading the edited PDF.

Avoid expanding scope unless the user explicitly asks for it.

## Technical Direction

Prefer the planned stack unless there is a strong reason to change it:

- React
- TypeScript
- Vite
- Tailwind CSS
- `pdfjs-dist` for PDF rendering
- `pdf-lib` for PDF export
- Lightweight editor state management such as `zustand`

Version 1 should remain client-side where practical.

## UX Direction

The app should feel like a focused document tool, not a marketing site.

Prioritize:

- Clear upload flow.
- Document-first editor layout.
- Good page navigation.
- Obvious active tool state.
- Accurate placement of text and signatures.
- Clear download flow.
- Informative loading and error states.

Desktop is the primary target for Version 1, with tablet support considered for drawing signatures.

## Implementation Notes

- Treat text edits as overlays in Version 1, not true native PDF text replacement.
- Preserve original PDF page sizes and page order during export.
- Store overlay positions in a way that can be accurately converted from rendered page coordinates to PDF coordinates.
- Keep edits scoped to the requested milestone or feature.
- Add tests or focused verification when changing coordinate conversion, PDF export, or editor state behavior.

