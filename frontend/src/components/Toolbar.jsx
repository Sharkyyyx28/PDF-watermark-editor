import React, { useRef } from 'react'
import axios from 'axios'
import useWatermarkStore, { useTemporalStore } from '../store/useWatermarkStore'

const Logo = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="2"/>
    <path d="M7 17L12 7l5 10M9.5 13h5"/>
  </svg>
)

const AlignLeft        = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="15" y2="6"/><line x1="3" y1="18" x2="18" y2="18"/><line x1="3" y1="3" x2="3" y2="21"/></svg>
const AlignCenter      = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="6" y1="6" x2="18" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/><line x1="12" y1="3" x2="12" y2="21"/></svg>
const AlignRight       = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="9" y1="6" x2="21" y2="6"/><line x1="6" y1="18" x2="21" y2="18"/><line x1="21" y1="3" x2="21" y2="21"/></svg>
const AlignTop         = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="3" x2="12" y2="21"/><line x1="6" y1="7" x2="6" y2="15"/><line x1="18" y1="7" x2="18" y2="15"/><line x1="3" y1="3" x2="21" y2="3"/></svg>
const AlignMiddle      = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="6" y1="5" x2="6" y2="19"/><line x1="18" y1="5" x2="18" y2="19"/></svg>
const AlignBottom      = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="3" x2="12" y2="21"/><line x1="6" y1="9" x2="6" y2="17"/><line x1="18" y1="9" x2="18" y2="17"/><line x1="3" y1="21" x2="21" y2="21"/></svg>
const DistributeH      = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="3" x2="3" y2="21"/><line x1="21" y1="3" x2="21" y2="21"/><rect x="8" y="7" width="8" height="10" rx="1"/></svg>
const DistributeV      = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="3" x2="21" y2="3"/><line x1="3" y1="21" x2="21" y2="21"/><rect x="7" y="8" width="10" height="8" rx="1"/></svg>
const UndoIcon         = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 00-4-4H4"/></svg>
const RedoIcon         = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 14 20 9 15 4"/><path d="M4 20v-7a4 4 0 014-4h12"/></svg>
const DownloadIcon     = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
const UploadIcon       = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
const PlusIcon         = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
const GridIcon         = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
const GuideIcon        = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M2 12h20" strokeDasharray="4 2"/></svg>

export default function Toolbar({ onAddWatermark }) {
  const fileInputRef = useRef()

  const {
    watermarks, selectedIds, snapToGrid, showGuides,
    alignWatermarks, distributeWatermarks,
    setPdfFile, setPageSize, pdfFile,
    setSnapToGrid, setShowGuides,
    copySelected, paste, duplicateSelected, deleteWatermarks,
  } = useWatermarkStore()

  const { undo, redo, pastStates, futureStates } = useTemporalStore(s => s)

  const hasSelection = selectedIds.length > 0
  const hasMulti = selectedIds.length >= 2
  const hasTriple = selectedIds.length >= 3

  const handlePdfUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setPdfFile(file)
    try {
      const form = new FormData()
      form.append('pdf', file)
      const res = await axios.post('/api/pdf-info', form)
      setPageSize({ width: res.data.width, height: res.data.height })
    } catch {
      // Default A4 if backend not available
      setPageSize({ width: 595, height: 842 })
    }
    e.target.value = ''
  }

  const handleDownload = async () => {
    if (!pdfFile) { alert('Please upload a PDF first.'); return }
    if (watermarks.length === 0) { alert('Add at least one watermark first.'); return }
    try {
      const form = new FormData()
      form.append('pdf', pdfFile)
      form.append('watermarks', JSON.stringify(watermarks))
      const res = await axios.post('/api/generate-pdf', form, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = 'watermarked.pdf'
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      alert('Failed to generate PDF. Make sure the backend is running.')
    }
  }

  return (
    <div className="toolbar">
      <div className="toolbar-brand">
        <Logo />
        WatermarkPro
      </div>

      <div className="toolbar-divider" />

      {/* PDF upload */}
      <div className="toolbar-group">
        <label className="btn file-upload-btn" style={{ position: 'relative' }}>
          <UploadIcon />
          {pdfFile ? pdfFile.name.substring(0, 16) + (pdfFile.name.length > 16 ? '…' : '') : 'Open PDF'}
          <input type="file" accept=".pdf" onChange={handlePdfUpload}
            style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
        </label>
      </div>

      <div className="toolbar-divider" />

      {/* Add watermark */}
      <div className="toolbar-group">
        <button className="btn btn-primary" onClick={onAddWatermark}>
          <PlusIcon />Add Watermark
        </button>
      </div>

      <div className="toolbar-divider" />

      {/* Undo / Redo */}
      <div className="toolbar-group">
        <button className="btn btn-ghost btn-icon" onClick={() => undo()} disabled={!pastStates?.length} data-tip="Undo (Ctrl+Z)"><UndoIcon /></button>
        <button className="btn btn-ghost btn-icon" onClick={() => redo()} disabled={!futureStates?.length} data-tip="Redo (Ctrl+Y)"><RedoIcon /></button>
      </div>

      <div className="toolbar-divider" />

      {/* Alignment tools */}
      <div className="toolbar-group" style={{ opacity: hasSelection ? 1 : 0.35, pointerEvents: hasSelection ? 'all' : 'none' }}>
        <button className="btn btn-ghost btn-icon" onClick={() => alignWatermarks('left')}   data-tip="Align Left"><AlignLeft /></button>
        <button className="btn btn-ghost btn-icon" onClick={() => alignWatermarks('center')} data-tip="Align Center H"><AlignCenter /></button>
        <button className="btn btn-ghost btn-icon" onClick={() => alignWatermarks('right')}  data-tip="Align Right"><AlignRight /></button>
        <button className="btn btn-ghost btn-icon" onClick={() => alignWatermarks('top')}    data-tip="Align Top"><AlignTop /></button>
        <button className="btn btn-ghost btn-icon" onClick={() => alignWatermarks('middle')} data-tip="Align Middle V"><AlignMiddle /></button>
        <button className="btn btn-ghost btn-icon" onClick={() => alignWatermarks('bottom')} data-tip="Align Bottom"><AlignBottom /></button>
      </div>

      <div className="toolbar-divider" />

      {/* Distribute */}
      <div className="toolbar-group" style={{ opacity: hasTriple ? 1 : 0.35, pointerEvents: hasTriple ? 'all' : 'none' }}>
        <button className="btn btn-ghost btn-icon" onClick={() => distributeWatermarks('horizontal')} data-tip="Distribute H"><DistributeH /></button>
        <button className="btn btn-ghost btn-icon" onClick={() => distributeWatermarks('vertical')}   data-tip="Distribute V"><DistributeV /></button>
      </div>

      <div className="toolbar-divider" />

      {/* Snapping toggles */}
      <div className="toolbar-group">
        <button className={`btn btn-ghost btn-icon ${snapToGrid ? 'active' : ''}`}
          onClick={() => setSnapToGrid(!snapToGrid)} data-tip="Snap to Grid">
          <GridIcon />
        </button>
        <button className={`btn btn-ghost btn-icon ${showGuides ? 'active' : ''}`}
          onClick={() => setShowGuides(!showGuides)} data-tip="Smart Guides">
          <GuideIcon />
        </button>
      </div>

      <div className="toolbar-spacer" />

      {/* Download */}
      <button className="btn btn-primary" onClick={handleDownload}>
        <DownloadIcon />Export PDF
      </button>
    </div>
  )
}
