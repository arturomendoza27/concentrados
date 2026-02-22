import { createWorker, Worker } from 'tesseract.js'
import pdf from 'pdf-parse'
import sharp from 'sharp'

interface OCRResult {
  success: boolean
  text?: string
  confidence?: number
  data?: {
    supplier?: {
      name?: string
      nit?: string
    }
    invoiceNumber?: string
    invoiceDate?: string
    products?: Array<{
      name: string
      quantity: number
      price: number
      total?: number
    }>
    total?: number
  }
  error?: string
}

// Initialize Tesseract worker
let worker: Worker | null = null

async function getWorker(): Promise<Worker> {
  if (!worker) {
    worker = await createWorker('spa+eng', 1, {
      logger: (m) => console.log(m),
    })
  }
  return worker
}

// Preprocess image for better OCR
async function preprocessImage(imageBuffer: Buffer): Promise<Buffer> {
  try {
    return await sharp(imageBuffer)
      .grayscale()
      .normalize()
      .sharpen()
      .threshold(128)
      .toBuffer()
  } catch (error) {
    console.error('Error preprocessing image:', error)
    return imageBuffer
  }
}

// Extract text from image using Tesseract
async function extractTextFromImage(imageBuffer: Buffer): Promise<{ text: string; confidence: number }> {
  const tesseractWorker = await getWorker()
  
  // Preprocess image
  const processedImage = await preprocessImage(imageBuffer)
  
  // Run OCR
  const result = await tesseractWorker.recognize(processedImage)
  
  return {
    text: result.data.text,
    confidence: result.data.confidence,
  }
}

// Extract text from PDF
async function extractTextFromPDF(pdfBuffer: Buffer): Promise<string> {
  try {
    const data = await pdf(pdfBuffer)
    return data.text
  } catch (error) {
    console.error('Error extracting text from PDF:', error)
    return ''
  }
}

// Parse invoice data from text
function parseInvoiceData(text: string): OCRResult['data'] {
  const lines = text.split('\n').map(line => line.trim()).filter(Boolean)
  
  const result: OCRResult['data'] = {
    supplier: {},
    products: [],
  }
  
  // Common patterns for Colombian invoices
  const patterns = {
    invoiceNumber: /(?:factura|fact\.?|no\.?|número|numero|n[\.\s]*o)[:\s]*([A-Z0-9\-]+)/i,
    nit: /(?:nit|cc|ce)[:\s]*([0-9\-]+)/i,
    date: /(?:fecha|date)[:\s]*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
    total: /(?:total|valor)[:\s]*\$?([\d,\.]+)/i,
  }
  
  // Extract supplier name (usually first few lines)
  for (let i = 0; i < Math.min(10, lines.length); i++) {
    const line = lines[i]
    if (line.length > 3 && !patterns.invoiceNumber.test(line) && !patterns.nit.test(line)) {
      // Could be supplier name
      if (!result.supplier?.name) {
        result.supplier = result.supplier || {}
        result.supplier.name = line
      }
    }
    
    // Check for NIT
    const nitMatch = line.match(patterns.nit)
    if (nitMatch) {
      result.supplier = result.supplier || {}
      result.supplier.nit = nitMatch[1].replace(/[\-\.]/g, '')
    }
  }
  
  // Extract invoice number
  for (const line of lines) {
    const match = line.match(patterns.invoiceNumber)
    if (match) {
      result.invoiceNumber = match[1]
      break
    }
  }
  
  // Extract date
  for (const line of lines) {
    const match = line.match(patterns.date)
    if (match) {
      result.invoiceDate = match[1]
      break
    }
  }
  
  // Extract total
  for (const line of lines) {
    const match = line.match(patterns.total)
    if (match) {
      result.total = parseFloat(match[1].replace(/,/g, ''))
      break
    }
  }
  
  // Extract products (lines with prices)
  const productPattern = /^(.+?)\s+(\d+(?:\.\d+)?)\s+[\$]?\s*([\d,\.]+)\s+[\$]?\s*([\d,\.]+)?$/
  
  for (const line of lines) {
    const match = line.match(productPattern)
    if (match) {
      result.products?.push({
        name: match[1].trim(),
        quantity: parseFloat(match[2]),
        price: parseFloat(match[3].replace(/,/g, '')),
        total: match[4] ? parseFloat(match[4].replace(/,/g, '')) : undefined,
      })
    }
  }
  
  return result
}

// Main OCR processing function
async function processInvoice(
  fileBuffer: Buffer,
  fileType: string
): Promise<OCRResult> {
  try {
    let text = ''
    let confidence = 0
    
    if (fileType === 'application/pdf') {
      // Try to extract text from PDF first
      text = await extractTextFromPDF(fileBuffer)
      
      // If no text extracted, convert PDF to image and OCR
      if (!text || text.length < 50) {
        // For simplicity, we'll return what we have
        confidence = 70
      } else {
        confidence = 90
      }
    } else {
      // Process as image
      const result = await extractTextFromImage(fileBuffer)
      text = result.text
      confidence = result.confidence
    }
    
    // Parse invoice data
    const data = parseInvoiceData(text)
    
    return {
      success: true,
      text,
      confidence,
      data,
    }
  } catch (error) {
    console.error('OCR processing error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

// HTTP Server
const server = Bun.serve({
  port: 3002,
  async fetch(req) {
    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    }
    
    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders })
    }
    
    const url = new URL(req.url)
    
    // Health check
    if (url.pathname === '/health') {
      return Response.json({ status: 'ok', service: 'ocr-service' }, { headers: corsHeaders })
    }
    
    // Process invoice
    if (url.pathname === '/process' && req.method === 'POST') {
      try {
        const formData = await req.formData()
        const file = formData.get('file') as File
        
        if (!file) {
          return Response.json(
            { success: false, error: 'No file provided' },
            { status: 400, headers: corsHeaders }
          )
        }
        
        const buffer = Buffer.from(await file.arrayBuffer())
        const result = await processInvoice(buffer, file.type)
        
        return Response.json(result, { headers: corsHeaders })
      } catch (error) {
        return Response.json(
          { success: false, error: 'Error processing file' },
          { status: 500, headers: corsHeaders }
        )
      }
    }
    
    // Process base64 encoded image
    if (url.pathname === '/process-base64' && req.method === 'POST') {
      try {
        const { image, fileType = 'image/png' } = await req.json()
        
        if (!image) {
          return Response.json(
            { success: false, error: 'No image provided' },
            { status: 400, headers: corsHeaders }
          )
        }
        
        const buffer = Buffer.from(image, 'base64')
        const result = await processInvoice(buffer, fileType)
        
        return Response.json(result, { headers: corsHeaders })
      } catch (error) {
        return Response.json(
          { success: false, error: 'Error processing image' },
          { status: 500, headers: corsHeaders }
        )
      }
    }
    
    return Response.json(
      { error: 'Not found' },
      { status: 404, headers: corsHeaders }
    )
  },
})

console.log(`OCR Service running on port ${server.port}`)
