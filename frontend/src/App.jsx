import React, { useState, useEffect, useCallback, useRef } from 'react'
import axios from 'axios'
import Toolbar from './components/Toolbar.jsx'
import LayerPanel from './components/LayerPanel.jsx'
import PropertiesPanel from './components/PropertiesPanel.jsx'
import WatermarkCanvas from './components/WatermarkCanvas.jsx'
import ZoomControls from './components/ZoomControls.jsx'
import AddWatermarkModal from './components/AddWatermarkModal.jsx'
import useWatermarkStore, { useTemporalStore } from './store/useWatermarkStore.js'

function DropZone({ onFile }) {
  const [dragging, setDragging] = useState(false)

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const file = Array.from(e.dataTransfer.files).find(f => f.type === 'application/pdf')
    if (file) onFile(file)
  }

  return (
    <div className="drop-zone"
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <label className={`drop-zone-box ${dragging ? 'dragging' : ''}`} style={{ cursor: 'pointer', position: 'relative' }}>
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2"
          style={{ color: 'var(--accent)', marginBottom: 8 }}>
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="12" y1="18" x2="12" y2="12"/>
          <line x1="9" y1="15" x2="15" y2="15"/>
        </svg>
        <h3>Drop your PDF here</h3>
        <p>or click to browse files</p>
        <input type="file" accept=".pdf" style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
          onChange={e => { const f = e.target.files[0]; if (f) onFile(f); e.target.value = '' }} />
      </label>
      <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
        Supports PDF files up to 50 MB · Watermarks are applied to all pages
      </p>
    </div>
  )
}

function KeyboardShortcutsHelp({ onClose }) {
  const shortcuts = [
    ['Ctrl+Z', 'Undo'],
    ['Ctrl+Y / Ctrl+Shift+Z', 'Redo'],
    ['Ctrl+C', 'Copy selection'],
    ['Ctrl+V', 'Paste'],
    ['Ctrl+D', 'Duplicate selection'],
    ['Delete / Backspace', 'Remove selection'],
    ['Arrow keys', 'Move 1 px'],
    ['Shift + Arrows', 'Move 10 px'],
    ['Ctrl+A', 'Select all'],
    ['Escape', 'Deselect'],
    ['Scroll wheel', 'Zoom'],
    ['Shift+click', 'Multi-select'],
  ]
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ width: 360 }}>
        <div className="modal-header">
          <span className="modal-title">Keyboard Shortcuts</span>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ paddingBottom: 20 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {shortcuts.map(([key, action]) => (
                <tr key={key} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '7px 0', width: '55%' }}>
                    <kbd style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', borderRadius: 4, padding: '2px 6px', fontSize: 11, fontFamily: 'monospace' }}>{key}</kbd>
                  </td>
                  <td style={{ padding: '7px 0', fontSize: 12, color: 'var(--text-secondary)' }}>{action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const [showAddModal, setShowAddModal] = useState(false)
  const [showHelp, setShowHelp] = useState(false)

  const {
    pdfFile, setPdfFile, setPageSize,
    selectedIds, watermarks,
    clearSelection, selectAll,
    copySelected, paste, duplicateSelected, deleteWatermarks,
    updateWatermark, setZoom, zoom,
  } = useWatermarkStore()

  const { undo, redo } = useTemporalStore(s => s)

  // ── PDF drop on canvas area ───────────────────────────────────────────────
  const handlePdfFile = useCallback(async (file) => {
    setPdfFile(file)
    try {
      const form = new FormData()
      form.append('pdf', file)
      const res = await axios.post('/api/pdf-info', form)
      setPageSize({ width: res.data.width, height: res.data.height })
    } catch {
      setPageSize({ width: 595, height: 842 })
    }
  }, [setPdfFile, setPageSize])

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      const ctrl = e.ctrlKey || e.metaKey
      const key  = e.key

      if (ctrl && key === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return }
      if (ctrl && key === 'y') { e.preventDefault(); redo(); return }
      if (ctrl && key === 'c') { e.preventDefault(); copySelected(); return }
      if (ctrl && key === 'v') { e.preventDefault(); paste(); return }
      if (ctrl && key === 'd') { e.preventDefault(); duplicateSelected(); return }
      if (ctrl && key === 'a') { e.preventDefault(); selectAll(); return }

      if (key === 'Escape')    { clearSelection(); return }
      if ((key === 'Delete' || key === 'Backspace') && selectedIds.length > 0) {
        e.preventDefault()
        deleteWatermarks(selectedIds)
        return
      }

      // Arrow key nudge
      if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key) && selectedIds.length > 0) {
        e.preventDefault()
        const step = e.shiftKey ? 10 : 1
        const dx = key === 'ArrowLeft' ? -step : key === 'ArrowRight' ? step : 0
        const dy = key === 'ArrowUp'   ? -step : key === 'ArrowDown'  ? step : 0
        selectedIds.forEach(id => {
          const wm = watermarks.find(w => w.id === id)
          if (wm && !wm.locked) updateWatermark(id, { x: wm.x + dx, y: wm.y + dy })
        })
        return
      }
    }

    // Zoom with Ctrl +/-
    const onKeyZoom = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '=')) { e.preventDefault(); setZoom(zoom * 1.1) }
      if ((e.ctrlKey || e.metaKey) && e.key === '-') { e.preventDefault(); setZoom(zoom / 1.1) }
      if ((e.ctrlKey || e.metaKey) && e.key === '0') { e.preventDefault(); setZoom(1) }
    }

    window.addEventListener('keydown', onKey)
    window.addEventListener('keydown', onKeyZoom)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keydown', onKeyZoom)
    }
  }, [selectedIds, watermarks, zoom, undo, redo, copySelected, paste, duplicateSelected, selectAll, clearSelection, deleteWatermarks, updateWatermark, setZoom])

  return (
    <div className="app-layout">
      <Toolbar onAddWatermark={() => setShowAddModal(true)} />

      <div className="app-main">
        <LayerPanel />

        <div className="canvas-area"
          onDragOver={e => e.preventDefault()}
          onDrop={e => {
            e.preventDefault()
            const file = Array.from(e.dataTransfer.files).find(f => f.type === 'application/pdf')
            if (file) handlePdfFile(file)
          }}
        >
          {!pdfFile ? (
            <DropZone onFile={handlePdfFile} />
          ) : (
            <WatermarkCanvas />
          )}

          <ZoomControls />

          {/* Help button */}
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => setShowHelp(true)}
            style={{ position: 'absolute', bottom: 16, left: 16, opacity: 0.6 }}
            title="Keyboard shortcuts"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </button>

          {/* Context toolbar when items selected */}
          {selectedIds.length > 0 && (
            <div className="context-toolbar">
              <span style={{ fontSize: 11, color: 'var(--text-secondary)', padding: '0 4px' }}>
                {selectedIds.length} selected
              </span>
              <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
              <button className="btn btn-ghost btn-icon btn-sm" onClick={copySelected} title="Copy (Ctrl+C)">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
              </button>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={duplicateSelected} title="Duplicate (Ctrl+D)">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16H3a2 2 0 01-2-2V3a2 2 0 012-2h11a2 2 0 012 2v1"/></svg>
              </button>
              <button className="btn btn-ghost btn-icon btn-sm" style={{ color: 'var(--danger)' }}
                onClick={() => deleteWatermarks(selectedIds)} title="Delete">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6m4-6v6"/></svg>
              </button>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={clearSelection} title="Deselect (Esc)">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          )}
        </div>

        <PropertiesPanel />
      </div>

      {showAddModal && <AddWatermarkModal onClose={() => setShowAddModal(false)} />}
      {showHelp && <KeyboardShortcutsHelp onClose={() => setShowHelp(false)} />}
    </div>
  )
}
