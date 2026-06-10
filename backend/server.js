const express = require('express')
const cors = require('cors')
const multer = require('multer')
const { PDFDocument, rgb, StandardFonts, degrees } = require('pdf-lib')

const app = express()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } })

app.use(cors())
app.use(express.json({ limit: '10mb' }))

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!result) return { r: 0, g: 0, b: 0 }
  return {
    r: parseInt(result[1], 16) / 255,
    g: parseInt(result[2], 16) / 255,
    b: parseInt(result[3], 16) / 255,
  }
}

// Get PDF page info
app.post('/api/pdf-info', upload.single('pdf'), async (req, res) => {
  try {
    const pdfDoc = await PDFDocument.load(req.file.buffer)
    const page = pdfDoc.getPage(0)
    const { width, height } = page.getSize()
    res.json({ width, height, pageCount: pdfDoc.getPageCount() })
  } catch (err) {
    res.status(400).json({ error: 'Invalid PDF file' })
  }
})

// Generate PDF with watermarks applied
app.post('/api/generate-pdf', upload.single('pdf'), async (req, res) => {
  try {
    const watermarks = JSON.parse(req.body.watermarks)
    const pdfDoc = await PDFDocument.load(req.file.buffer)
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
    const pages = pdfDoc.getPages()

    for (const page of pages) {
      const { width: pageW, height: pageH } = page.getSize()

      for (const wm of watermarks) {
        if (!wm.visible) continue

        // PDF coordinate system: origin bottom-left, y increases upward
        // Our canvas: origin top-left, y increases downward
        // Conversion: pdfY = pageH - canvasY - wmHeight
        const pdfX = wm.x
        const pdfY = pageH - wm.y - wm.height

        if (wm.type === 'text') {
          const color = hexToRgb(wm.fill || '#FF0000')
          const fontSize = wm.fontSize || 36
          page.drawText(wm.text || 'WATERMARK', {
            x: pdfX,
            y: pdfY,
            size: fontSize,
            font,
            color: rgb(color.r, color.g, color.b),
            opacity: wm.opacity ?? 0.5,
            rotate: degrees(-(wm.rotation || 0)),
          })
        } else if (wm.type === 'image' && wm.src) {
          try {
            // wm.src is a data URL
            const dataUrl = wm.src
            const base64 = dataUrl.split(',')[1]
            const imageBytes = Buffer.from(base64, 'base64')
            let embeddedImage
            if (dataUrl.includes('png')) {
              embeddedImage = await pdfDoc.embedPng(imageBytes)
            } else {
              embeddedImage = await pdfDoc.embedJpg(imageBytes)
            }
            page.drawImage(embeddedImage, {
              x: pdfX,
              y: pdfY,
              width: wm.width,
              height: wm.height,
              opacity: wm.opacity ?? 0.5,
              rotate: degrees(-(wm.rotation || 0)),
            })
          } catch (imgErr) {
            console.warn('Could not embed image watermark:', imgErr.message)
          }
        }
      }
    }

    const pdfBytes = await pdfDoc.save()
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', 'attachment; filename="watermarked.pdf"')
    res.send(Buffer.from(pdfBytes))
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to generate PDF: ' + err.message })
  }
})

const PORT = process.env.PORT || 5000
app.listen(PORT, () => console.log(`Watermark backend running on http://localhost:${PORT}`))
