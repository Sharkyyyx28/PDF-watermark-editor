import { create, useStore } from 'zustand'
import { temporal } from 'zundo'
import { v4 as uuidv4 } from 'uuid'

const DEFAULT_TEXT_WM = {
  type: 'text',
  text: 'CONFIDENTIAL',
  fontSize: 48,
  fill: '#FF0000',
  fontStyle: 'bold',
  opacity: 0.45,
  width: 280,
  height: 60,
  rotation: -30,
  visible: true,
  locked: false,
}

const DEFAULT_IMAGE_WM = {
  type: 'image',
  src: null,
  opacity: 0.5,
  width: 200,
  height: 100,
  rotation: 0,
  visible: true,
  locked: false,
}

function clampToPage(x, y, width, height, pageSize) {
  return {
    x: Math.max(0, Math.min(pageSize.width - width, x)),
    y: Math.max(0, Math.min(pageSize.height - height, y)),
  }
}

const store = (set, get) => ({
  // ─── State ───────────────────────────────────────────
  watermarks: [],
  selectedIds: [],
  zoom: 1,
  snapToGrid: false,
  gridSize: 20,
  showGuides: true,
  pageSize: { width: 595, height: 842 },
  pdfFile: null,
  clipboard: null,
  draggingCoords: null, // { x, y } live during drag

  // ─── Watermark CRUD ───────────────────────────────────
  addWatermark: (overrides = {}) => {
    const isImage = overrides.type === 'image'
    const base = isImage ? DEFAULT_IMAGE_WM : DEFAULT_TEXT_WM
    const { pageSize, watermarks } = get()
    const id = uuidv4()
    const newWm = {
      ...base,
      ...overrides,
      id,
      name: overrides.name || (isImage ? `Image Layer ${watermarks.length + 1}` : `Text Layer ${watermarks.length + 1}`),
      x: overrides.x ?? (pageSize.width / 2 - (base.width ?? 200) / 2),
      y: overrides.y ?? (pageSize.height / 2 - (base.height ?? 60) / 2),
      layerOrder: watermarks.length,
    }
    set(state => ({ watermarks: [...state.watermarks, newWm] }))
    return id
  },

  updateWatermark: (id, updates) => {
    set(state => ({
      watermarks: state.watermarks.map(w => w.id === id ? { ...w, ...updates } : w),
    }))
  },

  deleteWatermarks: (ids) => {
    set(state => ({
      watermarks: state.watermarks.filter(w => !ids.includes(w.id)),
      selectedIds: state.selectedIds.filter(id => !ids.includes(id)),
    }))
  },

  duplicateSelected: () => {
    const { watermarks, selectedIds } = get()
    const dupes = selectedIds.map(id => {
      const wm = watermarks.find(w => w.id === id)
      if (!wm) return null
      return { ...wm, id: uuidv4(), x: wm.x + 20, y: wm.y + 20, name: wm.name + ' copy', layerOrder: watermarks.length }
    }).filter(Boolean)
    if (dupes.length === 0) return
    set(state => ({
      watermarks: [...state.watermarks, ...dupes],
      selectedIds: dupes.map(d => d.id),
    }))
  },

  // ─── Selection ───────────────────────────────────────
  selectWatermark: (id, multi = false) => {
    set(state => {
      if (!id) return { selectedIds: [] }
      if (multi) {
        const already = state.selectedIds.includes(id)
        return { selectedIds: already ? state.selectedIds.filter(s => s !== id) : [...state.selectedIds, id] }
      }
      return { selectedIds: [id] }
    })
  },

  clearSelection: () => set({ selectedIds: [] }),

  selectAll: () => {
    const { watermarks } = get()
    set({ selectedIds: watermarks.map(w => w.id) })
  },

  // ─── Layer order ─────────────────────────────────────
  bringForward: (id) => {
    set(state => {
      const wms = [...state.watermarks].sort((a, b) => a.layerOrder - b.layerOrder)
      const idx = wms.findIndex(w => w.id === id)
      if (idx >= wms.length - 1) return {}
      const temp = wms[idx].layerOrder
      wms[idx] = { ...wms[idx], layerOrder: wms[idx + 1].layerOrder }
      wms[idx + 1] = { ...wms[idx + 1], layerOrder: temp }
      return { watermarks: wms }
    })
  },

  sendBackward: (id) => {
    set(state => {
      const wms = [...state.watermarks].sort((a, b) => a.layerOrder - b.layerOrder)
      const idx = wms.findIndex(w => w.id === id)
      if (idx <= 0) return {}
      const temp = wms[idx].layerOrder
      wms[idx] = { ...wms[idx], layerOrder: wms[idx - 1].layerOrder }
      wms[idx - 1] = { ...wms[idx - 1], layerOrder: temp }
      return { watermarks: wms }
    })
  },

  bringToFront: (id) => {
    set(state => {
      const max = Math.max(...state.watermarks.map(w => w.layerOrder))
      return { watermarks: state.watermarks.map(w => w.id === id ? { ...w, layerOrder: max + 1 } : w) }
    })
  },

  sendToBack: (id) => {
    set(state => {
      const min = Math.min(...state.watermarks.map(w => w.layerOrder))
      return { watermarks: state.watermarks.map(w => w.id === id ? { ...w, layerOrder: min - 1 } : w) }
    })
  },

  reorderLayers: (fromIndex, toIndex) => {
    set(state => {
      const sorted = [...state.watermarks].sort((a, b) => a.layerOrder - b.layerOrder)
      const [moved] = sorted.splice(fromIndex, 1)
      sorted.splice(toIndex, 0, moved)
      const reordered = sorted.map((w, i) => ({ ...w, layerOrder: i }))
      return { watermarks: reordered }
    })
  },

  // ─── Layer properties ────────────────────────────────
  toggleLock: (id) => {
    set(state => ({
      watermarks: state.watermarks.map(w => w.id === id ? { ...w, locked: !w.locked } : w),
    }))
  },

  toggleVisible: (id) => {
    set(state => ({
      watermarks: state.watermarks.map(w => w.id === id ? { ...w, visible: !w.visible } : w),
    }))
  },

  renameLayer: (id, name) => {
    set(state => ({
      watermarks: state.watermarks.map(w => w.id === id ? { ...w, name } : w),
    }))
  },

  // ─── Alignment ───────────────────────────────────────
  alignWatermarks: (alignment) => {
    const { watermarks, selectedIds, pageSize } = get()
    if (selectedIds.length === 0) return
    const sel = watermarks.filter(w => selectedIds.includes(w.id))

    set(state => ({
      watermarks: state.watermarks.map(w => {
        if (!selectedIds.includes(w.id)) return w
        switch (alignment) {
          case 'left':   return { ...w, x: 0 }
          case 'center': return { ...w, x: (pageSize.width - w.width) / 2 }
          case 'right':  return { ...w, x: pageSize.width - w.width }
          case 'top':    return { ...w, y: 0 }
          case 'middle': return { ...w, y: (pageSize.height - w.height) / 2 }
          case 'bottom': return { ...w, y: pageSize.height - w.height }
          default:       return w
        }
      }),
    }))
  },

  distributeWatermarks: (direction) => {
    const { watermarks, selectedIds } = get()
    if (selectedIds.length < 3) return
    const sel = [...watermarks.filter(w => selectedIds.includes(w.id))]

    if (direction === 'horizontal') {
      sel.sort((a, b) => a.x - b.x)
      const totalSpace = sel[sel.length - 1].x - sel[0].x
      const gap = totalSpace / (sel.length - 1)
      set(state => ({
        watermarks: state.watermarks.map(w => {
          const i = sel.findIndex(s => s.id === w.id)
          if (i < 0) return w
          return { ...w, x: sel[0].x + gap * i }
        }),
      }))
    } else {
      sel.sort((a, b) => a.y - b.y)
      const totalSpace = sel[sel.length - 1].y - sel[0].y
      const gap = totalSpace / (sel.length - 1)
      set(state => ({
        watermarks: state.watermarks.map(w => {
          const i = sel.findIndex(s => s.id === w.id)
          if (i < 0) return w
          return { ...w, y: sel[0].y + gap * i }
        }),
      }))
    }
  },

  // ─── Clipboard ───────────────────────────────────────
  copySelected: () => {
    const { watermarks, selectedIds } = get()
    const items = watermarks.filter(w => selectedIds.includes(w.id))
    set({ clipboard: items })
  },

  paste: () => {
    const { clipboard, watermarks } = get()
    if (!clipboard || clipboard.length === 0) return
    const pasted = clipboard.map((wm, i) => ({
      ...wm,
      id: uuidv4(),
      x: wm.x + 20,
      y: wm.y + 20,
      name: wm.name + ' copy',
      layerOrder: watermarks.length + i,
    }))
    set(state => ({
      watermarks: [...state.watermarks, ...pasted],
      selectedIds: pasted.map(p => p.id),
    }))
  },

  // ─── Viewport ────────────────────────────────────────
  setZoom: (zoom) => set({ zoom: Math.min(5, Math.max(0.1, zoom)) }),

  fitPage: (containerWidth, containerHeight) => {
    const { pageSize } = get()
    const scaleX = (containerWidth - 80) / pageSize.width
    const scaleY = (containerHeight - 80) / pageSize.height
    set({ zoom: Math.min(scaleX, scaleY) })
  },

  setSnapToGrid: (snap) => set({ snapToGrid: snap }),
  setGridSize: (size) => set({ gridSize: size }),
  setShowGuides: (v) => set({ showGuides: v }),

  setDraggingCoords: (coords) => set({ draggingCoords: coords }),

  // ─── PDF ─────────────────────────────────────────────
  setPdfFile: (file) => set({ pdfFile: file }),
  setPageSize: (size) => set({ pageSize: size }),
})

const useWatermarkStore = create(
  temporal(store, {
    partialize: (state) => ({ watermarks: state.watermarks }),
  })
)

export const useTemporalStore = (selector) => useStore(useWatermarkStore.temporal, selector)
export default useWatermarkStore
