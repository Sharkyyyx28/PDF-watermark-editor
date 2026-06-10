# WatermarkPro — Professional PDF Watermarking Tool

A full-stack, real-time web application to add, customize, and overlay text or image watermarks onto PDF files. Built using React, Konva (for interactive canvas editor), and Express/pdf-lib (for backend PDF generation).

---

## Features

- **Interactive Canvas Editor**: Drag, resize, rotate, and place text or image watermarks directly on the PDF.
- **Undo & Redo (Zundo)**: Keep track of edits and revert or redo actions seamlessly.
- **Layer Panel**: List all watermarks, toggle visibility, lock layers to prevent accidental edits, and drag-and-drop to reorder layers.
- **Properties Panel**: Precision control over X/Y positions, dimensions, rotation angle, opacity, font size, styles, colors, and presets.
- **Align & Distribute**: Automatically align selected watermarks (left, center, right, top, middle, bottom) and distribute them horizontally/vertically.
- **Snap to Grid & Smart Guides**: Easily align elements using a toggleable alignment grid and dynamic smart snap guides.
- **Keyboard Shortcuts**: Native power-user shortcuts for quick edits (Undo, Redo, Copy, Paste, Duplicate, Delete, Arrow-nudge, etc.).
- **PDF Generation**: High-performance backend embedding using `pdf-lib` to render text and image watermarks onto all pages of the output PDF.

---

## Tech Stack

### Frontend
- **React 18** (UI components)
- **React-Konva** & **Konva** (HTML5 Canvas interaction)
- **Zustand** & **Zundo** (State management with temporal/undo-redo history)
- **Axios** (API requests)
- **Vite** (Build tool and local dev server)

### Backend
- **Node.js** & **Express**
- **pdf-lib** (PDF page loading, info extraction, and drawing text/images)
- **Multer** (Multipart/form-data handling for uploads)
- **Cors** (Cross-origin resource sharing)

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + Z` | Undo |
| `Ctrl + Y` / `Ctrl + Shift + Z` | Redo |
| `Ctrl + C` | Copy Selection |
| `Ctrl + V` | Paste Clipboard |
| `Ctrl + D` | Duplicate Selection |
| `Delete` / `Backspace` | Delete Selection |
| `Arrow keys` | Move selection by 1 px |
| `Shift + Arrow keys` | Move selection by 10 px |
| `Ctrl + A` | Select All |
| `Escape` | Deselect All |
| `Scroll Wheel` | Zoom Canvas |
| `Shift + Click` | Multi-select elements |

---

## Project Setup

Ensure you have [Node.js](https://nodejs.org/) installed on your machine.

### 1. Backend Setup

1. Open your terminal and navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies (if not already installed):
   ```bash
   npm install
   ```
3. Start the backend server in development mode:
   ```bash
   npm run dev
   ```
   The backend server will run on `http://localhost:5000`.

### 2. Frontend Setup

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies (if not already installed):
   ```bash
   npm install
   ```
3. Start the frontend development server:
   ```bash
   npm run dev
   ```
   The application will be available at `http://localhost:3000`.

---

## License

This project is open-source and available under the [MIT License](LICENSE).
