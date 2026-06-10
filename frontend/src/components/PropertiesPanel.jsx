import React from 'react'
import useWatermarkStore from '../store/useWatermarkStore'

const FONT_STYLES = ['normal', 'bold', 'italic', 'bold italic']
const PRESET_COLORS = ['#FF0000','#FF6600','#FFD700','#00AA44','#0066CC','#6600CC','#333333','#888888']

function NumInput({ label, value, onChange, min, max, step = 1, unit = '' }) {
  return (
    <div className="prop-field">
      <label>{label}</label>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <input
          type="number"
          value={Math.round(value * 10) / 10}
          min={min}
          max={max}
          step={step}
          onChange={e => onChange(parseFloat(e.target.value) || 0)}
          style={{ flex: 1 }}
        />
        {unit && <span style={{ fontSize: 10, color: 'var(--text-muted)', flexShrink: 0 }}>{unit}</span>}
      </div>
    </div>
  )
}

export default function PropertiesPanel() {
  const { watermarks, selectedIds, updateWatermark, bringForward, sendBackward, bringToFront, sendToBack, duplicateSelected, deleteWatermarks } = useWatermarkStore()

  const selected = watermarks.filter(w => selectedIds.includes(w.id))
  const wm = selected.length === 1 ? selected[0] : null

  if (selectedIds.length === 0) {
    return (
      <div className="panel-right">
        <div className="panel-header"><span>Properties</span></div>
        <div className="empty-state">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="3"/><path d="M19.07 4.93l-1.41 1.41M4.93 4.93l1.41 1.41M12 2v2m0 16v2m7.07-5.07l-1.41-1.41M4.93 19.07l1.41-1.41M20 12h2M2 12h2"/>
          </svg>
          <p>Select a watermark to<br/>edit its properties.</p>
        </div>
      </div>
    )
  }

  if (selectedIds.length > 1) {
    return (
      <div className="panel-right">
        <div className="panel-header"><span>Properties</span></div>
        <div className="panel-body">
          <div style={{ padding: '8px 2px', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
            {selectedIds.length} watermarks selected
          </div>
          <div className="prop-section">
            <div className="prop-section-title">Opacity</div>
            <input type="range" min={0} max={1} step={0.01}
              value={selected[0]?.opacity ?? 0.5}
              onChange={e => selectedIds.forEach(id => updateWatermark(id, { opacity: parseFloat(e.target.value) }))}
            />
            <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>
              {Math.round((selected[0]?.opacity ?? 0.5) * 100)}%
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button className="btn btn-sm" style={{ width: '100%' }} onClick={duplicateSelected}>Duplicate All</button>
            <button className="btn btn-sm btn-danger" style={{ width: '100%' }} onClick={() => deleteWatermarks(selectedIds)}>Delete All</button>
          </div>
        </div>
      </div>
    )
  }

  const update = (key, val) => updateWatermark(wm.id, { [key]: val })

  return (
    <div className="panel-right">
      <div className="panel-header"><span>Properties</span></div>
      <div className="panel-body">

        {/* Position & Size */}
        <div className="prop-section">
          <div className="prop-section-title">Position & Size</div>
          <div className="prop-row-2col">
            <NumInput label="X" value={wm.x} onChange={v => update('x', v)} />
            <NumInput label="Y" value={wm.y} onChange={v => update('y', v)} />
          </div>
          <div className="prop-row-2col">
            <NumInput label="W" value={wm.width} onChange={v => update('width', Math.max(10, v))} min={10} />
            <NumInput label="H" value={wm.height} onChange={v => update('height', Math.max(10, v))} min={10} />
          </div>
        </div>

        {/* Rotation */}
        <div className="prop-section">
          <div className="prop-section-title">Rotation</div>
          <div className="prop-row">
            <input type="range" min={-180} max={180} step={1}
              value={wm.rotation || 0}
              onChange={e => update('rotation', parseFloat(e.target.value))}
              style={{ flex: 1 }}
            />
            <input type="number" min={-180} max={180} step={1}
              value={Math.round(wm.rotation || 0)}
              onChange={e => update('rotation', parseFloat(e.target.value) || 0)}
              style={{ width: 56 }}
            />
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>°</span>
          </div>
          <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
            {[0, -45, -90, 45, 90].map(deg => (
              <button key={deg} className="btn btn-sm" style={{ flex: 1, padding: '3px 2px', fontSize: 10 }}
                onClick={() => update('rotation', deg)}>{deg}°</button>
            ))}
          </div>
        </div>

        {/* Opacity */}
        <div className="prop-section">
          <div className="prop-section-title">Opacity</div>
          <input type="range" min={0} max={1} step={0.01}
            value={wm.opacity ?? 0.5}
            onChange={e => update('opacity', parseFloat(e.target.value))}
          />
          <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>
            {Math.round((wm.opacity ?? 0.5) * 100)}%
          </div>
        </div>

        {/* Text-specific */}
        {wm.type === 'text' && (
          <div className="prop-section">
            <div className="prop-section-title">Text</div>

            <div className="prop-field" style={{ marginBottom: 8 }}>
              <label>Content</label>
              <input type="text" value={wm.text || ''} onChange={e => update('text', e.target.value)} />
            </div>

            <div className="prop-row-2col" style={{ marginBottom: 8 }}>
              <NumInput label="Size" value={wm.fontSize || 36} onChange={v => update('fontSize', Math.max(6, v))} min={6} max={200} />
              <div className="prop-field">
                <label>Style</label>
                <select value={wm.fontStyle || 'bold'} onChange={e => update('fontStyle', e.target.value)}>
                  {FONT_STYLES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="prop-field">
              <label>Color</label>
              <div className="color-row" style={{ marginBottom: 6 }}>
                <input type="color" value={wm.fill || '#FF0000'} onChange={e => update('fill', e.target.value)}
                  style={{ width: 36, flexShrink: 0, padding: 2 }} />
                <input type="text" value={wm.fill || '#FF0000'} onChange={e => update('fill', e.target.value)}
                  style={{ flex: 1, fontFamily: 'monospace' }} />
              </div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {PRESET_COLORS.map(c => (
                  <div key={c} className="color-swatch" style={{ background: c, width: 20, height: 20 }}
                    onClick={() => update('fill', c)} title={c} />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Layer order */}
        <div className="prop-section">
          <div className="prop-section-title">Layer Order</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
            <button className="btn btn-sm" onClick={() => bringToFront(wm.id)}>⬆ Front</button>
            <button className="btn btn-sm" onClick={() => sendToBack(wm.id)}>⬇ Back</button>
            <button className="btn btn-sm" onClick={() => bringForward(wm.id)}>↑ Forward</button>
            <button className="btn btn-sm" onClick={() => sendBackward(wm.id)}>↓ Backward</button>
          </div>
        </div>

        {/* Actions */}
        <div className="prop-section">
          <div className="prop-section-title">Actions</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button className="btn btn-sm" style={{ width: '100%' }} onClick={duplicateSelected}>Duplicate</button>
            <button className="btn btn-sm btn-danger" style={{ width: '100%' }} onClick={() => deleteWatermarks([wm.id])}>Delete</button>
          </div>
        </div>
      </div>
    </div>
  )
}
