'use client'

import { useState, useCallback } from 'react'
import { AppLayout } from "@/components/layout/app-layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { 
  Upload, 
  FileText, 
  Image, 
  Check, 
  X, 
  Loader2,
  AlertCircle,
  ScanLine
} from "lucide-react"
import { toast } from 'sonner'

interface ExtractedProduct {
  name: string
  quantity: number
  price: number
  total?: number
}

interface OCRResult {
  success: boolean
  confidence?: number
  data?: {
    supplier?: {
      name?: string
      nit?: string
    }
    invoiceNumber?: string
    invoiceDate?: string
    products?: ExtractedProduct[]
    total?: number
  }
  text?: string
  error?: string
}

export default function OCRPage() {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<OCRResult | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return
    
    // Validate file type
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf']
    if (!validTypes.includes(selectedFile.type)) {
      toast.error('Tipo de archivo no válido. Use PNG, JPG o PDF')
      return
    }
    
    // Validate file size (max 10MB)
    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error('El archivo es muy grande. Máximo 10MB')
      return
    }
    
    setFile(selectedFile)
    setResult(null)
    
    // Create preview for images
    if (selectedFile.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (e) => setPreview(e.target?.result as string)
      reader.readAsDataURL(selectedFile)
    } else {
      setPreview(null)
    }
  }, [])

  const handleProcess = async () => {
    if (!file) return
    
    setLoading(true)
    setResult(null)
    
    try {
      const formData = new FormData()
      formData.append('file', file)
      
      const response = await fetch('/api/ocr/process', {
        method: 'POST',
        body: formData,
      })
      
      const data = await response.json()
      setResult(data)
      
      if (data.success) {
        toast.success('Factura procesada correctamente')
      } else {
        toast.error(data.error || 'Error al procesar factura')
      }
    } catch (error) {
      console.error('OCR error:', error)
      toast.error('Error al conectar con el servicio OCR')
      setResult({
        success: false,
        error: 'Error de conexión con el servicio OCR',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleClear = () => {
    setFile(null)
    setPreview(null)
    setResult(null)
  }

  return (
    <AppLayout businessName="AgroInsumos" userName="Admin" userRole="admin">
      <div className="space-y-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Cargar Factura</h1>
            <p className="text-muted-foreground">
              Procesamiento OCR de facturas de proveedores
            </p>
          </div>
          <Button variant="outline" asChild>
            <a href="/purchases">Volver a Compras</a>
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Upload Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Subir Factura
              </CardTitle>
              <CardDescription>
                Sube una imagen o PDF de la factura para procesarla automáticamente
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* File Input */}
              <div className="space-y-2">
                <Label htmlFor="file">Seleccionar archivo</Label>
                <Input
                  id="file"
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  className="cursor-pointer"
                />
                <p className="text-xs text-muted-foreground">
                  Formatos soportados: PNG, JPG, PDF (máx. 10MB)
                </p>
              </div>

              {/* Preview */}
              {preview && (
                <div className="border rounded-lg p-2">
                  <img
                    src={preview}
                    alt="Vista previa de la factura"
                    className="max-h-64 mx-auto rounded"
                  />
                </div>
              )}

              {/* File Info */}
              {file && !preview && (
                <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                  <FileText className="h-8 w-8 text-muted-foreground" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
              )}

              {/* Actions */}
              {file && (
                <div className="flex gap-2">
                  <Button
                    onClick={handleProcess}
                    disabled={loading}
                    className="flex-1"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Procesando...
                      </>
                    ) : (
                      <>
                        <ScanLine className="h-4 w-4 mr-2" />
                        Procesar Factura
                      </>
                    )}
                  </Button>
                  <Button variant="outline" onClick={handleClear}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}

              {/* Info */}
              <div className="bg-muted/50 rounded-lg p-4 text-sm space-y-2">
                <p className="font-medium">El sistema extraerá:</p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1">
                  <li>Nombre del proveedor y NIT</li>
                  <li>Número de factura</li>
                  <li>Lista de productos</li>
                  <li>Cantidades y precios</li>
                  <li>Total de la factura</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Results Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Resultados
              </CardTitle>
              <CardDescription>
                Datos extraídos de la factura
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!result ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Image className="h-12 w-12 mx-auto mb-2 opacity-50" alt="" />
                  <p>Sube una factura para ver los resultados</p>
                </div>
              ) : !result.success ? (
                <div className="text-center py-12">
                  <AlertCircle className="h-12 w-12 mx-auto mb-2 text-destructive" />
                  <p className="text-destructive">{result.error}</p>
                </div>
              ) : (
                <ScrollArea className="h-[calc(100vh-26rem)]">
                  <div className="space-y-4">
                    {/* Confidence */}
                    <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <span className="text-sm">Precisión del OCR</span>
                      <Badge variant={result.confidence && result.confidence > 70 ? 'default' : 'secondary'}>
                        {result.confidence?.toFixed(0) || 0}%
                      </Badge>
                    </div>

                    {/* Supplier Info */}
                    {result.data?.supplier && (
                      <div className="space-y-2">
                        <h4 className="font-medium">Proveedor</h4>
                        <div className="bg-muted/50 rounded-lg p-3 space-y-1 text-sm">
                          {result.data.supplier.name && (
                            <p><span className="text-muted-foreground">Nombre:</span> {result.data.supplier.name}</p>
                          )}
                          {result.data.supplier.nit && (
                            <p><span className="text-muted-foreground">NIT:</span> {result.data.supplier.nit}</p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Invoice Info */}
                    <div className="space-y-2">
                      <h4 className="font-medium">Datos de Factura</h4>
                      <div className="bg-muted/50 rounded-lg p-3 space-y-1 text-sm">
                        {result.data?.invoiceNumber && (
                          <p><span className="text-muted-foreground">Número:</span> {result.data.invoiceNumber}</p>
                        )}
                        {result.data?.invoiceDate && (
                          <p><span className="text-muted-foreground">Fecha:</span> {result.data.invoiceDate}</p>
                        )}
                        {result.data?.total && (
                          <p className="font-bold">
                            <span className="text-muted-foreground font-normal">Total:</span>{' '}
                            ${result.data.total.toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Products */}
                    {result.data?.products && result.data.products.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="font-medium">Productos ({result.data.products.length})</h4>
                        <div className="space-y-2">
                          {result.data.products.map((product, index) => (
                            <div key={index} className="bg-muted/50 rounded-lg p-3 text-sm">
                              <p className="font-medium">{product.name}</p>
                              <div className="flex justify-between text-muted-foreground">
                                <span>Cant: {product.quantity}</span>
                                <span>${product.price.toLocaleString()}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2 pt-4">
                      <Button className="flex-1" disabled>
                        <Check className="h-4 w-4 mr-2" />
                        Crear Compra
                      </Button>
                      <Button variant="outline" className="flex-1" disabled>
                        Editar Datos
                      </Button>
                    </div>
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  )
}
