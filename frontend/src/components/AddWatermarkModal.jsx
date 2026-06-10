import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import useWatermarkStore from '../store/useWatermarkStore'

const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
)

const PRESETS = [
  { label: 'CONFIDENTIAL', fill: '#CC0000', rotation: -30, opacity: 0.45, fontSize: 52 },
  { label: 'DRAFT',        fill: '#DD6600', rotation: -30, opacity: 0.45, fontSize: 52 },
  { label: 'INTERNAL USE', fill: '#006699', rotation: -30, opacity: 0.45, fontSize: 40 },
  { label: 'DO NOT COPY',  fill: '#880088', rotation: -30, opacity: 0.45, fontSize: 40 },
  { label: 'SAMPLE',       fill: '#447744', rotation: -30, opacity: 0.45, fontSize: 52 },
  { label: 'TOP SECRET',   fill: '#990000', rotation: -30, opacity: 0.5,  fontSize: 48 },
]

export default function AddWatermarkModal({ onClose }) {
  const { addWatermark } = useWatermarkStore()
  const [tab, setTab] = useState('text')

  // Text form
  const [text, setText]       = useState('CONFIDENTIAL')
  const [fontSize, setFontSize] = useState(48)
  const [fontStyle, setFontStyle] = useState('bold')
  const [fill, setFill]       = useState('#CC0000')
  const [rotation, setRotation] = useState(-30)
  const [opacity, setOpacity] = useState(0.45)

  // Image form
  const [imgSrc, setImgSrc]   = useState(null)
  const [imgName, setImgName] = useState('')
  const [imgOpacity, setImgOpacity] = useState(0.5)
  const [imgRotation, setImgRotation] = useState(0)

  const handleAddText = () => {
    addWatermark({ type: 'text', text, fontSize, fontStyle, fill, rotation, opacity, width: 320, height: 70, name: text })
    onClose()
  }

  const handlePreset = (preset) => {
    setText(preset.label)
    setFill(preset.fill)
    setRotation(preset.rotation)
    setOpacity(preset.opacity)
    setFontSize(preset.fontSize)
  }

  const handleImageFile = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => { setImgSrc(ev.target.result); setImgName(file.name) }
    reader.readAsDataURL(file)
  }

  const handleAddImage = () => {
    if (!imgSrc) return
    addWatermark({ type: 'image', src: imgSrc, opacity: imgOpacity, rotation: imgRotation, width: 200, height: 100, name: imgName || 'Image' })
    onClose()
  }

  return (
    <AnimatePresence>
      <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={e => { if (e.target === e.currentTarget) onClose() }}>
        <motion.div className="modal" initial={{ scale: 0.92, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, opacity: 0 }}>

          <div className="modal-header">
            <span className="modal-title">Add Watermark</span>
            <button className="btn btn-ghost btn-icon" onClick={onClose}><CloseIcon /></button>
          </div>

          <div className="modal-body">
            <div className="tab-row">
              <button className={`tab ${tab === 'text' ? 'active' : ''}`} onClick={() => setTab('text')}>Text</button>
              <button className={`tab ${tab === 'image' ? 'active' : ''}`} onClick={() => setTab('image')}>Image</button>
            </div>

            {tab === 'text' && (
              <>
                {/* Presets */}
                <div style={{ marginBottom: 16 }}>
                  <div className="prop-section-title" style={{ marginBottom: 8 }}>Quick Presets</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {PRESETS.map(p => (
                      <button key={p.label} className="btn btn-sm" style={{ fontWeight: 600, borderColor: p.fill, color: p.fill }}
                        onClick={() => handlePreset(p)}>{p.label}</button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="prop-field">
                    <label>Watermark Text</label>
                    <input type="text" value={text} onChange={e => setText(e.target.value)} placeholder="e.g. CONFIDENTIAL" />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div className="prop-field">
                      <label>Font Size</label>
                      <input type="number" value={fontSize} min={6} max={200} onChange={e => setFontSize(parseInt(e.target.value) || 36)} />
                    </div>
                    <div className="prop-field">
                      <label>Font Style</label>
                      <select value={fontStyle} onChange={e => setFontStyle(e.target.value)}>
                        <option value="normal">Normal</option>
                        <option value="bold">Bold</option>
                        <option value="italic">Italic</option>
                        <option value="bold italic">Bold Italic</option>
                      </select>
                    </div>
                  </div>

                  <div className="prop-field">
                    <label>Color</label>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <input type="color" value={fill} onChange={e => setFill(e.target.value)} style={{ width: 40, height: 32, padding: 2, flex: 'none' }} />
                      <input type="text" value={fill} onChange={e => setFill(e.target.value)} style={{ fontFamily: 'monospace' }} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div className="prop-field">
                      <label>Rotation (°)</label>
                      <input type="number" value={rotation} min={-180} max={180} onChange={e => setRotation(parseFloat(e.target.value) || 0)} />
                    </div>
                    <div className="prop-field">
                      <label>Opacity ({Math.round(opacity * 100)}%)</label>
                      <input type="range" min={0} max={1} step={0.01} value={opacity} onChange={e => setOpacity(parseFloat(e.target.value))} />
                    </div>
                  </div>

                  {/* Live preview */}
                  <div style={{
                    background: 'white',
                    height: 80,
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    marginTop: 4,
                  }}>
                    <span style={{
                      fontSize: Math.min(32, fontSize) + 'px',
                      fontWeight: fontStyle.includes('bold') ? 700 : 400,
                      fontStyle: fontStyle.includes('italic') ? 'italic' : 'normal',
                      color: fill,
                      opacity,
                      transform: `rotate(${rotation}deg)`,
                      whiteSpace: 'nowrap',
                    }}>{text || 'Preview'}</span>
                  </div>
                </div>
              </>
            )}

            {tab === 'image' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="prop-field">
                  <label>Image File (PNG / JPG)</label>
                  <div style={{
                    border: '2px dashed var(--border-light)',
                    borderRadius: 8,
                    padding: 20,
                    textAlign: 'center',
                    position: 'relative',
                    cursor: 'pointer',
                    background: imgSrc ? 'transparent' : 'var(--bg-surface)',
                    transition: 'border-color 0.2s',
                  }}>
                    {imgSrc
                      ? <img src={imgSrc} alt="preview" style={{ maxHeight: 80, maxWidth: '100%', borderRadius: 4 }} />
                      : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Click or drop image here</span>
                    }
                    <input type="file" accept="image/png,image/jpeg,image/gif,image/webp"
                      onChange={handleImageFile}
                      style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }} />
                  </div>
                  {imgName && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{imgName}</span>}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div className="prop-field">
                    <label>Rotation (°)</label>
                    <input type="number" value={imgRotation} min={-180} max={180} onChange={e => setImgRotation(parseFloat(e.target.value) || 0)} />
                  </div>
                  <div className="prop-field">
                    <label>Opacity ({Math.round(imgOpacity * 100)}%)</label>
                    <input type="range" min={0} max={1} step={0.01} value={imgOpacity} onChange={e => setImgOpacity(parseFloat(e.target.value))} />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button className="btn" onClick={onClose}>Cancel</button>
            {tab === 'text'
              ? <button className="btn btn-primary" onClick={handleAddText} disabled={!text.trim()}>Add Text Watermark</button>
              : <button className="btn btn-primary" onClick={handleAddImage} disabled={!imgSrc}>Add Image Watermark</button>
            }
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
