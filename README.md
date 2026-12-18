# Bad PDF

Bad PDF is a browser-based PDF editor for adding signatures, adding text, visually replacing existing PDF text, and downloading the edited document.

Created by [BAD AI](https://badai.tech/).

## Features

- Upload a local PDF.
- Render PDF pages in the browser.
- Add new text overlays.
- Select detected PDF text and visually replace it.
- Draw and place a signature.
- Move, resize, and delete added elements.
- Download the edited PDF.
- Client-side editing for the current MVP.

## Tech Stack

- React
- TypeScript
- Vite
- `pdfjs-dist` for PDF rendering and text detection
- `pdf-lib` for PDF export
- `react-rnd` for draggable and resizable overlays
- Lucide React icons

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Run lint checks:

```bash
npm run lint
```

Run TypeScript checks:

```bash
npm run typecheck
```

Run unit tests:

```bash
npm test
```

## Current Editing Model

The app supports practical browser-based PDF editing:

- New text and signatures are added as PDF overlays.
- Existing PDF text replacement is visual replacement: the app detects selectable text, covers the original text area, and writes replacement text in the exported PDF.

It does not directly rewrite arbitrary low-level PDF text streams. Native PDF text mutation is complex because PDFs often store text as compressed drawing commands, embedded font glyphs, and positioned fragments.

## Project Planning

Planning documents are included:

- [REQUIREMENTS.md](./REQUIREMENTS.md)
- [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)
- [AGENTS.md](./AGENTS.md)

## License

This project is licensed under the MIT License. See [LICENSE](./LICENSE).
