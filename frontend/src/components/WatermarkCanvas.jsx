import React, { useRef, useEffect, useState, useCallback } from 'react'
import { Stage, Layer, Rect, Text, Image as KonvaImage, Transformer, Line, Group } from 'react-konva'
import useWatermarkStore from '../store/useWatermarkStore'

const SNAP_THRESHOLD = 6   // pixels in PDF space

// ─── Snap guide helpers ──────────────────────────────────────────────────────
function getSnapGuides(movingWm, allWatermarks, pageSize, zoom) {
  const { x, y, width, height } = movingWm
  const threshold = SNAP_THRESHOLD / zoom

  const edgesX = [x, x + width / 2, x + width]
  const edgesY = [y, y + height / 2, y + height]

  const targetsX = [0, pageSize.width / 2, pageSize.width,
    ...allWatermarks.filter(w => w.id !== movingWm.id).flatMap(o => [o.x, o.x + o.width / 2, o.x + o.width])
  ]
  const targetsY = [0, pageSize.height / 2, pageSize.height,
    ...allWatermarks.filter(w => w.id !== movingWm.id).flatMap(o => [o.y, o.y + o.height / 2, o.y + o.height])
  ]

  const guides = []
  let snapX = x
  let snapY = y
  let snappedX = false
  let snappedY = false

  for (const edge of edgesX) {
    for (const target of targetsX) {
      if (Math.abs(edge - target) < threshold) {
        snapX = x + (target - edge)
        guides.push({ type: 'v', pos: target })
        snappedX = true
        break
      }
    }
    if (snappedX) break
  }

  for (const edge of edgesY) {
    for (const target of targetsY) {
      if (Math.abs(edge - target) < threshold) {
        snapY = y + (target - edge)
        guides.push({ type: 'h', pos: target })
        snappedY = true
        break
      }
    }
    if (snappedY) break
  }

  return { snapX, snapY, guides }
}

// ─── Grid lines ─────────────────────────────────────────────────────────────
function GridLines({ pageSize, gridSize }) {
  const lines = []
  for (let x = gridSize; x < pageSize.width; x += gridSize) {
    lines.push(<Line key={`gv${x}`} points={[x, 0, x, pageSize.height]}
      stroke="rgba(255,255,255,0.05)" strokeWidth={0.5} listening={false} />)
  }
  for (let y = gridSize; y < pageSize.height; y += gridSize) {
    lines.push(<Line key={`gh${y}`} points={[0, y, pageSize.width, y]}
      stroke="rgba(255,255,255,0.05)" strokeWidth={0.5} listening={false} />)
  }
  return <>{lines}</>
}

// ─── Single watermark shape ──────────────────────────────────────────────────
function WatermarkShape({ wm, isSelected, imgEl, onSelect, onUpdate, onDragStart, onDragMove, onDragEnd, pageSize, snapToGrid, gridSize }) {
  const shapeRef = useRef()

  const handleDragBound = useCallback((pos) => {
    let nx = pos.x
    let ny = pos.y
    if (snapToGrid) {
      nx = Math.round(nx / gridSize) * gridSize
      ny = Math.round(ny / gridSize) * gridSize
    }
    nx = Math.max(0, Math.min(pageSize.width - wm.width, nx))
    ny = Math.max(0, Math.min(pageSize.height - wm.height, ny))
    return { x: nx, y: ny }
  }, [snapToGrid, gridSize, pageSize, wm.width, wm.height])

  const handleTransformEnd = useCallback(() => {
    const node = shapeRef.current
    if (!node) return
    const sx = node.scaleX()
    const sy = node.scaleY()
    node.scaleX(1)
    node.scaleY(1)
    onUpdate(wm.id, {
      x: node.x(),
      y: node.y(),
      width: Math.max(20, node.width() * sx),
      height: Math.max(10, node.height() * sy),
      rotation: node.rotation(),
    })
  }, [wm.id, onUpdate])

  const commonProps = {
    id: wm.id,
    ref: shapeRef,
    x: wm.x,
    y: wm.y,
    width: wm.width,
    height: wm.height,
    rotation: wm.rotation || 0,
    opacity: wm.opacity ?? 0.5,
    draggable: !wm.locked,
    onClick: (e) => { e.cancelBubble = true; onSelect(wm.id, e.evt.shiftKey) },
    onTap: (e) => { e.cancelBubble = true; onSelect(wm.id, false) },
    dragBoundFunc: handleDragBound,
    onDragStart: () => onDragStart(wm.id),
    onDragMove: (e) => onDragMove(e, wm),
    onDragEnd: (e) => {
      onUpdate(wm.id, { x: e.target.x(), y: e.target.y() })
      onDragEnd()
    },
    onTransformEnd: handleTransformEnd,
  }

  if (wm.type === 'image' && imgEl) {
    return <KonvaImage {...commonProps} image={imgEl} />
  }

  if (wm.type === 'text') {
    return (
      <Text
        {...commonProps}
        text={wm.text || 'WATERMARK'}
        fontSize={wm.fontSize || 36}
        fontStyle={wm.fontStyle || 'bold'}
        fill={wm.fill || '#FF0000'}
        align="center"
        verticalAlign="middle"
        wrap="none"
        ellipsis={false}
      />
    )
  }

  // Fallback rect (image not yet loaded)
  return (
    <Rect {...commonProps}
      fill="rgba(124,106,240,0.2)"
      stroke="rgba(124,106,240,0.5)"
      strokeWidth={1}
      dash={[6, 3]}
    />
  )
}

// ─── Main Canvas ─────────────────────────────────────────────────────────────
export default function WatermarkCanvas() {
  const stageRef   = useRef()
  const trRef      = useRef()
  const containerRef = useRef()

  const {
    watermarks, selectedIds, zoom, snapToGrid, gridSize, showGuides, pageSize, pdfFile,
    updateWatermark, selectWatermark, clearSelection, setZoom, fitPage, setDraggingCoords,
  } = useWatermarkStore()

  const [containerSize, setContainerSize] = useState({ width: 900, height: 700 })
  const [guides, setGuides] = useState([])
  const [pdfBgImg, setPdfBgImg] = useState(null)
  const [imageElements, setImageElements] = useState({})

  // ── Container resize observer ────────────────────────────────────────────
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect
      setContainerSize({ width, height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // ── Load PDF as background image via pdf.js ──────────────────────────────
  useEffect(() => {
    if (!pdfFile) { setPdfBgImg(null); return }
    let cancelled = false
    ;(async () => {
      try {
        const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist')
        GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/build/pdf.worker.min.js',
          import.meta.url
        ).href
        const arrayBuf = await pdfFile.arrayBuffer()
        const pdf = await getDocument({ data: arrayBuf }).promise
        const pg = await pdf.getPage(1)
        const vp = pg.getViewport({ scale: 2 })
        const canvas = document.createElement('canvas')
        canvas.width = vp.width
        canvas.height = vp.height
        await pg.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise
        if (!cancelled) {
          const img = new window.Image()
          img.src = canvas.toDataURL()
          img.onload = () => setPdfBgImg(img)
        }
      } catch (e) {
        console.warn('PDF render error:', e)
      }
    })()
    return () => { cancelled = true }
  }, [pdfFile])

  // ── Load image watermark elements ────────────────────────────────────────
  useEffect(() => {
    watermarks.forEach(wm => {
      if (wm.type === 'image' && wm.src && !imageElements[wm.id]) {
        const img = new window.Image()
        img.src = wm.src
        img.onload = () => setImageElements(prev => ({ ...prev, [wm.id]: img }))
      }
    })
  }, [watermarks])

  // ── Update Transformer nodes ──────────────────────────────────────────────
  useEffect(() => {
    const tr = trRef.current
    if (!tr) return
    const stage = tr.getStage()
    if (!stage) return
    const nodes = selectedIds
      .map(id => stage.findOne('#' + id))
      .filter(n => n && !n.getAttr('listening') !== false)
    tr.nodes(nodes)
    tr.getLayer()?.batchDraw()
  }, [selectedIds, watermarks])

  // ── Fit page on first load / container resize ─────────────────────────────
  useEffect(() => {
    if (containerSize.width > 100) {
      fitPage(containerSize.width, containerSize.height)
    }
  }, [containerSize, pageSize])

  // ── Stage offset so page is centered ─────────────────────────────────────
  const stageX = Math.max(40, (containerSize.width  - pageSize.width  * zoom) / 2)
  const stageY = Math.max(40, (containerSize.height - pageSize.height * zoom) / 2)

  // ── Drag callbacks ───────────────────────────────────────────────────────
  const handleDragStart = useCallback((id) => {
    // noop – selection already done via onClick
  }, [])

  const handleDragMove = useCallback((e, wm) => {
    if (!showGuides) return
    const node = e.target
    const curWm = { ...wm, x: node.x(), y: node.y() }
    const { snapX, snapY, guides: newGuides } = getSnapGuides(curWm, watermarks, pageSize, zoom)
    setGuides(newGuides)
    if (snapX !== curWm.x) node.x(snapX)
    if (snapY !== curWm.y) node.y(snapY)
    setDraggingCoords({ x: Math.round(node.x()), y: Math.round(node.y()) })
  }, [watermarks, pageSize, zoom, showGuides, setDraggingCoords])

  const handleDragEnd = useCallback(() => {
    setGuides([])
    setDraggingCoords(null)
  }, [setDraggingCoords])

  // ── Wheel zoom ───────────────────────────────────────────────────────────
  const handleWheel = useCallback((e) => {
    e.evt.preventDefault()
    const scaleBy = 1.06
    const dir = e.evt.deltaY > 0 ? -1 : 1
    setZoom(zoom * (dir > 0 ? scaleBy : 1 / scaleBy))
  }, [zoom, setZoom])

  const sortedWatermarks = [...watermarks].sort((a, b) => a.layerOrder - b.layerOrder)

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Stage
        ref={stageRef}
        width={containerSize.width}
        height={containerSize.height}
        scaleX={zoom}
        scaleY={zoom}
        x={stageX}
        y={stageY}
        onWheel={handleWheel}
        onClick={(e) => { if (e.target === e.target.getStage()) clearSelection() }}
      >
        <Layer>
          {/* Page shadow */}
          <Rect x={4/zoom} y={4/zoom} width={pageSize.width} height={pageSize.height}
            fill="rgba(0,0,0,0.35)" listening={false} />

          {/* Page background */}
          <Rect x={0} y={0} width={pageSize.width} height={pageSize.height}
            fill="white" listening={false} />

          {/* PDF background image */}
          {pdfBgImg && (
            <KonvaImage x={0} y={0} width={pageSize.width} height={pageSize.height}
              image={pdfBgImg} listening={false} />
          )}

          {/* Grid */}
          {snapToGrid && <GridLines pageSize={pageSize} gridSize={gridSize} />}

          {/* Watermarks */}
          {sortedWatermarks.filter(w => w.visible).map(wm => (
            <WatermarkShape
              key={wm.id}
              wm={wm}
              isSelected={selectedIds.includes(wm.id)}
              imgEl={imageElements[wm.id]}
              onSelect={selectWatermark}
              onUpdate={updateWatermark}
              onDragStart={handleDragStart}
              onDragMove={handleDragMove}
              onDragEnd={handleDragEnd}
              pageSize={pageSize}
              snapToGrid={snapToGrid}
              gridSize={gridSize}
            />
          ))}

          {/* Snap guides */}
          {showGuides && guides.map((g, i) =>
            g.type === 'v'
              ? <Line key={i} points={[g.pos, -20/zoom, g.pos, pageSize.height + 20/zoom]}
                  stroke="#00d4ff" strokeWidth={1/zoom} dash={[4/zoom, 3/zoom]} listening={false} />
              : <Line key={i} points={[-20/zoom, g.pos, pageSize.width + 20/zoom, g.pos]}
                  stroke="#00d4ff" strokeWidth={1/zoom} dash={[4/zoom, 3/zoom]} listening={false} />
          )}

          {/* Transformer */}
          <Transformer
            ref={trRef}
            rotateEnabled
            keepRatio={false}
            enabledAnchors={[
              'top-left','top-center','top-right',
              'middle-left','middle-right',
              'bottom-left','bottom-center','bottom-right',
            ]}
            anchorSize={8}
            anchorStroke="#7c6af0"
            anchorFill="#fff"
            anchorCornerRadius={2}
            borderStroke="#7c6af0"
            borderStrokeWidth={1.5}
            rotateAnchorOffset={20}
            rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
            rotationSnapTolerance={5}
            boundBoxFunc={(oldBox, newBox) => {
              if (newBox.width < 20 || newBox.height < 10) return oldBox
              return newBox
            }}
          />
        </Layer>
      </Stage>
    </div>
  )
}
