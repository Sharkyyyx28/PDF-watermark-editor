import React, { useState, useRef } from 'react'
import useWatermarkStore from '../store/useWatermarkStore'

const EyeIcon   = ({ open }) => open
  ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
  : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>

const LockIcon  = ({ locked }) => locked
  ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
  : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 019.9-1"/></svg>

const TextIcon  = () => <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h7v2H4z"/></svg>
const ImgIcon   = () => <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
const TrashIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6m4-6v6"/><path d="M9 6V4h6v2"/></svg>

const DragHandle = () => (
  <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" style={{ color: 'var(--text-muted)', flexShrink: 0, cursor: 'grab' }}>
    <circle cx="3" cy="3" r="1.2"/><circle cx="7" cy="3" r="1.2"/>
    <circle cx="3" cy="7" r="1.2"/><circle cx="7" cy="7" r="1.2"/>
    <circle cx="3" cy="11" r="1.2"/><circle cx="7" cy="11" r="1.2"/>
  </svg>
)

function LayerItem({ wm, isSelected, index, onDragLayer }) {
  const { selectWatermark, toggleLock, toggleVisible, deleteWatermarks, renameLayer } = useWatermarkStore()
  const [editing, setEditing] = useState(false)
  const [draftName, setDraftName] = useState(wm.name)
  const dragRef = useRef()

  const handleRenameBlur = () => {
    setEditing(false)
    if (draftName.trim()) renameLayer(wm.id, draftName.trim())
    else setDraftName(wm.name)
  }

  // Drag-to-reorder
  const handleDragStart = (e) => {
    e.dataTransfer.setData('layerIndex', index)
  }
  const handleDragOver = (e) => e.preventDefault()
  const handleDrop = (e) => {
    const fromIdx = parseInt(e.dataTransfer.getData('layerIndex'))
    onDragLayer(fromIdx, index)
  }

  return (
    <div
      className={`layer-item ${isSelected ? 'selected' : ''} ${wm.locked ? 'locked' : ''}`}
      onClick={(e) => selectWatermark(wm.id, e.shiftKey)}
      draggable
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      ref={dragRef}
    >
      <DragHandle />

      <div className="layer-thumb">
        {wm.type === 'text' ? <TextIcon /> : <ImgIcon />}
      </div>

      <div className="layer-name">
        {editing ? (
          <input
            autoFocus
            value={draftName}
            onChange={e => setDraftName(e.target.value)}
            onBlur={handleRenameBlur}
            onKeyDown={e => { if (e.key === 'Enter') handleRenameBlur(); if (e.key === 'Escape') { setEditing(false); setDraftName(wm.name) } }}
            onClick={e => e.stopPropagation()}
            style={{ width: '100%' }}
          />
        ) : (
          <span onDoubleClick={e => { e.stopPropagation(); setEditing(true) }} style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {wm.name}
          </span>
        )}
      </div>

      <div className="layer-actions">
        <button className="layer-action-btn" onClick={e => { e.stopPropagation(); toggleVisible(wm.id) }}
          title={wm.visible ? 'Hide' : 'Show'} style={{ color: wm.visible ? 'var(--text-secondary)' : 'var(--text-muted)' }}>
          <EyeIcon open={wm.visible} />
        </button>
        <button className="layer-action-btn" onClick={e => { e.stopPropagation(); toggleLock(wm.id) }}
          title={wm.locked ? 'Unlock' : 'Lock'} style={{ color: wm.locked ? 'var(--accent)' : 'var(--text-secondary)' }}>
          <LockIcon locked={wm.locked} />
        </button>
        <button className="layer-action-btn danger" onClick={e => { e.stopPropagation(); deleteWatermarks([wm.id]) }}
          title="Delete">
          <TrashIcon />
        </button>
      </div>
    </div>
  )
}

export default function LayerPanel() {
  const { watermarks, selectedIds, reorderLayers } = useWatermarkStore()
  const sorted = [...watermarks].sort((a, b) => b.layerOrder - a.layerOrder) // top layer first

  if (watermarks.length === 0) {
    return (
      <div className="panel-left">
        <div className="panel-header">
          <span>Layers</span>
          <span className="badge">0</span>
        </div>
        <div className="empty-state">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 3H8L6 7h12l-2-4z"/>
          </svg>
          <p>No watermarks yet.<br/>Click "Add Watermark" to begin.</p>
        </div>
      </div>
    )
  }

  const handleDragLayer = (fromDisplayIdx, toDisplayIdx) => {
    // Display is reversed (top layer first), so invert indices for the store
    const total = sorted.length
    const fromStoreIdx = total - 1 - fromDisplayIdx
    const toStoreIdx   = total - 1 - toDisplayIdx
    const sortedByOrder = [...watermarks].sort((a, b) => a.layerOrder - b.layerOrder)
    const fromActualIdx = sortedByOrder.findIndex(w => w.id === sorted[fromDisplayIdx].id)
    const toActualIdx   = sortedByOrder.findIndex(w => w.id === sorted[toDisplayIdx].id)
    reorderLayers(fromActualIdx, toActualIdx)
  }

  return (
    <div className="panel-left">
      <div className="panel-header">
        <span>Layers</span>
        <span className="badge">{watermarks.length}</span>
      </div>
      <div className="panel-body" style={{ padding: '6px' }}>
        <div className="layer-list">
          {sorted.map((wm, i) => (
            <LayerItem
              key={wm.id}
              wm={wm}
              index={i}
              isSelected={selectedIds.includes(wm.id)}
              onDragLayer={handleDragLayer}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
