import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/auth'

const OCR_SERVICE_URL = 'http://localhost:3002'

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ success: false, error: 'No autorizado' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    
    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No se proporcionó archivo' },
        { status: 400 }
      )
    }

    // Create OCR record
    const ocrInvoice = await db.ocrInvoice.create({
      data: {
        fileName: file.name,
        filePath: `/uploads/${Date.now()}-${file.name}`,
        fileType: file.type,
        fileSize: file.size,
        status: 'PROCESANDO',
        userId: user.userId,
      },
    })

    try {
      // Send to OCR service
      const ocrFormData = new FormData()
      ocrFormData.append('file', file)

      const ocrResponse = await fetch(`${OCR_SERVICE_URL}/process`, {
        method: 'POST',
        body: ocrFormData,
      })

      const ocrResult = await ocrResponse.json()

      if (!ocrResult.success) {
        await db.ocrInvoice.update({
          where: { id: ocrInvoice.id },
          data: {
            status: 'ERROR',
            errorMessage: ocrResult.error || 'Error en el procesamiento OCR',
          },
        })
        
        return NextResponse.json({
          success: false,
          error: 'Error en el procesamiento OCR',
          ocrId: ocrInvoice.id,
        })
      }

      // Update OCR record with results
      const updatedOcr = await db.ocrInvoice.update({
        where: { id: ocrInvoice.id },
        data: {
          status: ocrResult.confidence > 70 ? 'COMPLETADO' : 'REQUIERE_REVISION',
          processedAt: new Date(),
          extractedData: JSON.stringify(ocrResult.data),
          rawText: ocrResult.text,
          confidence: ocrResult.confidence,
          supplierName: ocrResult.data?.supplier?.name,
          supplierNIT: ocrResult.data?.supplier?.nit,
          invoiceNumber: ocrResult.data?.invoiceNumber,
          invoiceDate: ocrResult.data?.invoiceDate,
        },
      })

      return NextResponse.json({
        success: true,
        data: {
          ocrId: ocrInvoice.id,
          confidence: ocrResult.confidence,
          extractedData: ocrResult.data,
          rawText: ocrResult.text,
          status: updatedOcr.status,
        },
      })
    } catch (ocrError) {
      console.error('OCR service error:', ocrError)
      
      // Try fallback to simple text extraction
      if (file.type === 'application/pdf') {
        // For PDF, we'll mark as needing manual review
        await db.ocrInvoice.update({
          where: { id: ocrInvoice.id },
          data: {
            status: 'REQUIERE_REVISION',
            errorMessage: 'Servicio OCR no disponible. Ingrese datos manualmente.',
          },
        })
        
        return NextResponse.json({
          success: true,
          data: {
            ocrId: ocrInvoice.id,
            status: 'REQUIERE_REVISION',
            message: 'El archivo se recibió pero requiere revisión manual',
          },
        })
      }
      
      throw ocrError
    }
  } catch (error) {
    console.error('OCR processing error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al procesar factura' },
      { status: 500 }
    )
  }
}

// Get OCR results
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const ocrId = searchParams.get('ocrId')
    
    if (ocrId) {
      const ocrInvoice = await db.ocrInvoice.findUnique({
        where: { id: ocrId },
      })
      
      if (!ocrInvoice) {
        return NextResponse.json(
          { success: false, error: 'Factura OCR no encontrada' },
          { status: 404 }
        )
      }
      
      return NextResponse.json({
        success: true,
        data: {
          ...ocrInvoice,
          extractedData: ocrInvoice.extractedData ? JSON.parse(ocrInvoice.extractedData) : null,
        },
      })
    }
    
    // List all OCR invoices
    const ocrInvoices = await db.ocrInvoice.findMany({
      take: 20,
      orderBy: { createdAt: 'desc' },
    })
    
    return NextResponse.json({
      success: true,
      data: ocrInvoices.map(ocr => ({
        ...ocr,
        extractedData: ocr.extractedData ? JSON.parse(ocr.extractedData) : null,
      })),
    })
  } catch (error) {
    console.error('Get OCR error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al obtener facturas OCR' },
      { status: 500 }
    )
  }
}
