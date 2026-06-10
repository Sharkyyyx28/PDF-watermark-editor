import React, { useRef } from 'react'
import useWatermarkStore from '../store/useWatermarkStore'

const ZOOM_PRESETS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4, 5]

export default function ZoomControls() {
  const { zoom, setZoom, fitPage, pageSize, draggingCoords } = useWatermarkStore()
  const containerRef = useRef()

  const handleFit = () => {
    const el = containerRef.current?.closest('.canvas-area')
    if (el) fitPage(el.offsetWidth, el.offsetHeight)
  }

  return (
    <>
      {/* Live drag coordinates */}
      {draggingCoords && (
        <div className="coords-display" style={{ bottom: 60 }}>
          <span>X: <span>{draggingCoords.x}</span> px</span>
          <span>Y: <span>{draggingCoords.y}</span> px</span>
        </div>
      )}

      <div className="zoom-controls" ref={containerRef}>
        <button className="btn btn-ghost btn-icon" onClick={() => setZoom(zoom / 1.15)} title="Zoom Out"
          style={{ border: 'none', background: 'transparent' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/>
          </svg>
        </button>

        <select className="zoom-label" value={Math.round(zoom * 100)}
          onChange={e => setZoom(parseInt(e.target.value) / 100)}
          style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 0, textAlign: 'center', width: 54 }}>
          {ZOOM_PRESETS.map(z => (
            <option key={z} value={Math.round(z * 100)}>{Math.round(z * 100)}%</option>
          ))}
          {!ZOOM_PRESETS.includes(Math.round(zoom * 100) / 100) && (
            <option value={Math.round(zoom * 100)}>{Math.round(zoom * 100)}%</option>
          )}
        </select>

        <button className="btn btn-ghost btn-icon" onClick={() => setZoom(zoom * 1.15)} title="Zoom In"
          style={{ border: 'none', background: 'transparent' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            <line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/>
          </svg>
        </button>

        <div style={{ width: 1, height: 16, background: 'var(--border)', margin: '0 2px' }} />

        <button className="btn btn-ghost btn-icon" onClick={handleFit} title="Fit Page"
          style={{ border: 'none', background: 'transparent' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/>
          </svg>
        </button>

        <button className="btn btn-ghost btn-icon" onClick={() => setZoom(1)} title="100%"
          style={{ border: 'none', background: 'transparent', fontSize: 10, color: 'var(--text-secondary)', width: 'auto', padding: '0 4px' }}>
          1:1
        </button>
      </div>
    </>
  )
}
