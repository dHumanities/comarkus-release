# COMARKUS: Contextual Annotation in X-MARKUS

COMARKUS is a browser-based annotation workspace for classical Chinese historical
texts. It loads MARKUS documents and event data from a local directory, supports
entity markup and structured event construction, and exports annotated HTML and
JSON without an application backend.

## Features

- Open a local workspace with the browser File System Access API
- Parse MARKUS HTML documents with passages, metadata, comments, and markup spans
- Add, remove, and edit entity markup
- Display entity types and stored IDs in the document view
- Build and edit structured events with drag-and-drop
- Manage workspace tag types and document metadata
- Search linked dictionaries
- Export MARKUS HTML and versioned event JSON
- Keep event relations in Pinia and strip transient UI state before persistence

## Requirements

- Node.js 20 or newer
- npm 10 or newer
- A Chromium browser with File System Access API support

## Setup

```bash
npm install
npm run dev
```

The development server runs on `http://localhost:3000`.

## Commands

```bash
npm run dev         # Start the Vite development server
npm run type-check  # Run vue-tsc without emitting
npm run lint        # Run ESLint and apply formatting fixes
npm run build       # Run type checking and create the production bundle
npm run preview     # Preview the production bundle locally
npm audit --omit=dev
```


## License

This project is licensed under the [GNU Affero General Public License v3.0](https://github.com/dHumanities/markus#).
