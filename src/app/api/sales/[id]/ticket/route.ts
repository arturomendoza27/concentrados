import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { formatCurrency, formatDate } from '@/lib/utils/format'

interface TicketProduct {
  name: string
  quantity: number
  unitPrice: number
  subtotal: number
  isBulk?: boolean
  bulkWeight?: number | null
  bulkUnit?: string | null
}

interface TicketData {
  businessName: string
  businessNIT?: string | null
  businessAddress?: string | null
  businessPhone?: string | null
  ticketHeader?: string | null
  ticketFooter?: string | null
  ticketWidth: number
  invoiceNumber: string
  saleDate: Date
  products: TicketProduct[]
  subtotal: number
  tax: number
  discount: number
  total: number
  paymentMethod: string
  cashReceived?: number | null
  change?: number | null
  customerName?: string | null
}

// Generate HTML ticket for display/print
function generateHTML(data: TicketData): string {
  const width = data.ticketWidth === 58 ? '58mm' : '80mm'
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Ticket ${data.invoiceNumber}</title>
  <style>
    @page {
      size: ${width} auto;
      margin: 0;
    }
    body {
      font-family: 'Courier New', monospace;
      font-size: 12px;
      width: ${width};
      margin: 0 auto;
      padding: 5px;
      background: white;
    }
    .center { text-align: center; }
    .right { text-align: right; }
    .bold { font-weight: bold; }
    .large { font-size: 16px; font-weight: bold; }
    .separator { 
      border-top: 1px dashed #000; 
      margin: 5px 0;
      padding-top: 5px;
    }
    .header { margin-bottom: 10px; }
    .product { 
      display: flex; 
      justify-content: space-between;
      margin: 3px 0;
    }
    .product-name { flex: 1; }
    .product-qty { width: 50px; text-align: right; }
    .product-price { width: 70px; text-align: right; }
    .product-total { width: 70px; text-align: right; }
    .totals { margin-top: 10px; }
    .total-line { 
      display: flex; 
      justify-content: space-between;
      margin: 2px 0;
    }
    .grand-total {
      font-size: 14px;
      font-weight: bold;
      border-top: 2px solid #000;
      padding-top: 5px;
      margin-top: 5px;
    }
    .footer { 
      margin-top: 15px; 
      text-align: center;
      font-size: 10px;
    }
    @media print {
      body { width: ${width}; }
    }
  </style>
</head>
<body>
  <div class="header center">
    <div class="large">${data.businessName}</div>
    ${data.businessNIT ? `<div>NIT: ${data.businessNIT}</div>` : ''}
    ${data.businessAddress ? `<div>${data.businessAddress}</div>` : ''}
    ${data.businessPhone ? `<div>Tel: ${data.businessPhone}</div>` : ''}
  </div>
  
  ${data.ticketHeader ? `<div class="center">${data.ticketHeader}</div>` : ''}
  
  <div class="separator"></div>
  
  <div>
    <div>Factura: ${data.invoiceNumber}</div>
    <div>Fecha: ${formatDate(data.saleDate, 'datetime')}</div>
    ${data.customerName ? `<div>Cliente: ${data.customerName}</div>` : ''}
  </div>
  
  <div class="separator"></div>
  
  <div class="product bold">
    <span class="product-name">PRODUCTO</span>
    <span class="product-qty">CANT</span>
    <span class="product-price">PRECIO</span>
    <span class="product-total">TOTAL</span>
  </div>
  
  ${data.products.map(p => `
    <div class="product">
      <span class="product-name">${p.name.substring(0, 15)}</span>
      <span class="product-qty">${p.quantity}</span>
      <span class="product-price">${formatCurrency(p.unitPrice)}</span>
      <span class="product-total">${formatCurrency(p.subtotal)}</span>
    </div>
    ${p.isBulk && p.bulkWeight ? `<div class="product"><span class="product-name" style="font-size: 10px;">(${p.bulkWeight} ${p.bulkUnit || 'kg'})</span></div>` : ''}
  `).join('')}
  
  <div class="separator"></div>
  
  <div class="totals">
    <div class="total-line">
      <span>Subtotal:</span>
      <span>${formatCurrency(data.subtotal)}</span>
    </div>
    ${data.tax > 0 ? `
    <div class="total-line">
      <span>Impuesto:</span>
      <span>${formatCurrency(data.tax)}</span>
    </div>
    ` : ''}
    ${data.discount > 0 ? `
    <div class="total-line">
      <span>Descuento:</span>
      <span>-${formatCurrency(data.discount)}</span>
    </div>
    ` : ''}
    <div class="total-line grand-total">
      <span>TOTAL:</span>
      <span>${formatCurrency(data.total)}</span>
    </div>
  </div>
  
  <div class="separator"></div>
  
  <div>
    <div>Pago: ${data.paymentMethod}</div>
    ${data.cashReceived ? `
    <div>Recibido: ${formatCurrency(data.cashReceived)}</div>
    ${data.change && data.change > 0 ? `<div>Cambio: ${formatCurrency(data.change)}</div>` : ''}
    ` : ''}
  </div>
  
  ${data.ticketFooter ? `
  <div class="footer">
    ${data.ticketFooter}
  </div>
  ` : ''}
  
  <script>
    window.onload = function() { window.print(); }
  </script>
</body>
</html>
  `
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    // Get sale data
    const sale = await db.sale.findUnique({
      where: { id },
      include: {
        details: {
          include: {
            product: { select: { name: true } },
          },
        },
      },
    })
    
    if (!sale) {
      return NextResponse.json(
        { success: false, error: 'Venta no encontrada' },
        { status: 404 }
      )
    }
    
    // Get business config
    const businessConfig = await db.businessConfig.findFirst()
    
    const ticketData: TicketData = {
      businessName: businessConfig?.name || 'Mi Negocio',
      businessNIT: businessConfig?.nit || null,
      businessAddress: businessConfig?.address || null,
      businessPhone: businessConfig?.phone || null,
      ticketHeader: businessConfig?.ticketHeader || null,
      ticketFooter: businessConfig?.ticketFooter || '¡Gracias por su compra!',
      ticketWidth: businessConfig?.ticketWidth || 58,
      invoiceNumber: sale.invoiceNumber,
      saleDate: sale.saleDate,
      products: sale.details.map(d => ({
        name: d.product?.name || 'Desconocido',
        quantity: d.quantity,
        unitPrice: d.unitPrice,
        subtotal: d.subtotal,
        isBulk: d.isBulk,
        bulkWeight: d.bulkWeight,
        bulkUnit: d.bulkUnit,
      })),
      subtotal: sale.subtotal,
      tax: sale.tax,
      discount: sale.discount,
      total: sale.total,
      paymentMethod: sale.paymentMethod,
      cashReceived: sale.cashReceived,
      change: sale.change,
      customerName: sale.customerName,
    }
    
    // Return HTML
    const html = generateHTML(ticketData)
    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
      },
    })
  } catch (error) {
    console.error('Ticket generation error:', error)
    return NextResponse.json(
      { success: false, error: 'Error al generar ticket' },
      { status: 500 }
    )
  }
}
