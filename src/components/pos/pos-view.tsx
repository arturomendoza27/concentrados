'use client'

import { useState, useEffect, useCallback } from 'react'
import { usePOSStore, POSProduct } from '@/stores/pos-store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  CreditCard, 
  Banknote, 
  Smartphone,
  ShoppingCart,
  Package,
  Scale,
  X,
  Check,
  RefreshCw,
  Grid3X3,
  List
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils/format'
import { PaymentMethod, BulkUnitType } from '@prisma/client'
import { NumericKeypad } from './numeric-keypad'
import { PaymentModal } from './payment-modal'
import { BulkSaleModal } from './bulk-sale-modal'
import { toast } from 'sonner'

interface ProductWithCategory extends POSProduct {
  category?: { id: string; name: string; color?: string } | null
}

interface Category {
  id: string
  name: string
  color?: string | null
}

interface POSViewProps {
  onSaleComplete?: (saleId: string) => void
}

export function POSView({ onSaleComplete }: POSViewProps) {
  const [products, setProducts] = useState<ProductWithCategory[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [selectedProductForBulk, setSelectedProductForBulk] = useState<ProductWithCategory | null>(null)
  
  const {
    cart,
    selectedCategory,
    searchQuery,
    setSelectedCategory,
    setSearchQuery,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartTotal,
  } = usePOSStore()

  // Fetch products and categories
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsRes, categoriesRes] = await Promise.all([
          fetch('/api/products?all=true'),
          fetch('/api/categories?withProducts=true'),
        ])
        
        const productsData = await productsRes.json()
        const categoriesData = await categoriesRes.json()
        
        if (productsData.success) setProducts(productsData.data)
        if (categoriesData.success) setCategories(categoriesData.data)
      } catch (error) {
        console.error('Error fetching data:', error)
        toast.error('Error al cargar productos')
      } finally {
        setLoading(false)
      }
    }
    
    fetchData()
  }, [])

  // Filter products
  const filteredProducts = products.filter(p => {
    const matchesSearch = !searchQuery || 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.sku && p.sku.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.barcode && p.barcode.includes(searchQuery))
    
    const matchesCategory = !selectedCategory || p.categoryId === selectedCategory
    
    return matchesSearch && matchesCategory && p.currentStock > 0
  })

  // Handle add to cart
  const handleAddToCart = useCallback((product: ProductWithCategory) => {
    if (product.allowBulk) {
      setSelectedProductForBulk(product)
      setShowBulkModal(true)
    } else {
      addToCart(product, 1, false)
      toast.success(`${product.name} agregado`)
    }
  }, [addToCart])

  // Handle barcode scan (simulated with keyboard input)
  useEffect(() => {
    let barcodeBuffer = ''
    let barcodeTimeout: NodeJS.Timeout

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && barcodeBuffer.length > 3) {
        const product = products.find(p => p.barcode === barcodeBuffer)
        if (product) {
          handleAddToCart(product)
        }
        barcodeBuffer = ''
        clearTimeout(barcodeTimeout)
        return
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        barcodeBuffer += e.key
        clearTimeout(barcodeTimeout)
        barcodeTimeout = setTimeout(() => {
          barcodeBuffer = ''
        }, 100)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      clearTimeout(barcodeTimeout)
    }
  }, [products, handleAddToCart])

  const { subtotal, discount, total, itemCount } = getCartTotal()

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col lg:flex-row gap-4 p-4 bg-muted/30">
      {/* Products Section */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Search and Categories */}
        <div className="space-y-3 mb-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Buscar producto o escanear código..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12 text-lg touch-manipulation"
              autoComplete="off"
              inputMode="search"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-2 top-1/2 -translate-y-1/2"
                onClick={() => setSearchQuery('')}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* Category Chips */}
          <ScrollArea className="w-full">
            <div className="flex gap-2 pb-2">
              <Button
                variant={selectedCategory === null ? 'default' : 'outline'}
                size="sm"
                className="h-10 rounded-full touch-manipulation"
                onClick={() => setSelectedCategory(null)}
              >
                Todos
              </Button>
              {categories.map((cat) => (
                <Button
                  key={cat.id}
                  variant={selectedCategory === cat.id ? 'default' : 'outline'}
                  size="sm"
                  className="h-10 rounded-full touch-manipulation whitespace-nowrap"
                  style={selectedCategory === cat.id && cat.color ? { backgroundColor: cat.color, borderColor: cat.color } : {}}
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  {cat.name}
                </Button>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Products Grid/List */}
        <Card className="flex-1 min-h-0">
          <CardHeader className="py-3 px-4 flex-row items-center justify-between space-y-0">
            <CardTitle className="text-lg">
              Productos ({filteredProducts.length})
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="icon"
                className="h-8 w-8"
                onClick={() => setViewMode('grid')}
              >
                <Grid3X3 className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="icon"
                className="h-8 w-8"
                onClick={() => setViewMode('list')}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[calc(100vh-20rem)]">
              {loading ? (
                <div className="p-4 text-center text-muted-foreground">
                  Cargando productos...
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No se encontraron productos</p>
                </div>
              ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 gap-3 p-3">
                  {filteredProducts.map((product) => (
                    <button
                      key={product.id}
                      className="touch-manipulation text-left"
                      onClick={() => handleAddToCart(product)}
                    >
                      <Card className="overflow-hidden hover:border-primary/50 transition-colors h-full">
                        <CardContent className="p-3">
                          <div className="flex flex-col h-full">
                            <div className="flex-1 min-h-0">
                              <p className="font-medium text-sm line-clamp-2 mb-1">
                                {product.name}
                              </p>
                              {product.allowBulk && (
                                <Badge variant="secondary" className="text-xs mb-1">
                                  <Scale className="h-3 w-3 mr-1" />
                                  Granel
                                </Badge>
                              )}
                            </div>
                            <div className="mt-auto pt-2">
                              <p className="font-bold text-primary text-lg">
                                {formatCurrency(product.salePrice)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Stock: {product.currentStock}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="divide-y">
                  {filteredProducts.map((product) => (
                    <button
                      key={product.id}
                      className="w-full touch-manipulation text-left"
                      onClick={() => handleAddToCart(product)}
                    >
                      <div className="flex items-center justify-between p-3 hover:bg-muted/50">
                        <div className="flex-1 min-w-0 mr-3">
                          <p className="font-medium truncate">{product.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            {product.allowBulk && (
                              <Badge variant="secondary" className="text-xs">
                                Granel
                              </Badge>
                            )}
                            <span className="text-xs text-muted-foreground">
                              Stock: {product.currentStock}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-primary">
                            {formatCurrency(product.salePrice)}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Cart Section */}
      <Card className="w-full lg:w-96 flex flex-col">
        <CardHeader className="py-3 px-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Carrito
            </CardTitle>
            {cart.length > 0 && (
              <Button variant="ghost" size="sm" onClick={clearCart}>
                <Trash2 className="h-4 w-4 mr-1" />
                Limpiar
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col p-0">
          {/* Cart Items */}
          <ScrollArea className="flex-1 px-4">
            {cart.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                <ShoppingCart className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>Carrito vacío</p>
                <p className="text-sm">Toca un producto para agregar</p>
              </div>
            ) : (
              <div className="space-y-2 pb-2">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-2 p-2 bg-muted/50 rounded-lg"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm line-clamp-2">
                        {item.product.name}
                      </p>
                      {item.isBulk && item.bulkWeight && (
                        <p className="text-xs text-muted-foreground">
                          {item.bulkWeight} {item.bulkUnit?.toLowerCase()}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-1">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7 touch-manipulation"
                          onClick={() => {
                            if (item.quantity > 1) {
                              updateQuantity(item.id, item.quantity - 1)
                            } else {
                              removeFromCart(item.id)
                            }
                          }}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-8 text-center font-medium">
                          {item.quantity}
                        </span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7 touch-manipulation"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          disabled={item.quantity >= item.product.currentStock}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                        <span className="text-xs text-muted-foreground">
                          × {formatCurrency(item.unitPrice)}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">
                        {formatCurrency(item.subtotal)}
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-destructive"
                        onClick={() => removeFromCart(item.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          {/* Totals */}
          <div className="border-t p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm text-destructive">
                <span>Descuento</span>
                <span>-{formatCurrency(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-xl font-bold">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
            <div className="text-xs text-muted-foreground text-right">
              {itemCount} {itemCount === 1 ? 'producto' : 'productos'}
            </div>
          </div>

          {/* Payment Button */}
          <div className="p-4 pt-0">
            <Button
              size="lg"
              className="w-full h-14 text-lg font-bold touch-manipulation"
              disabled={cart.length === 0}
              onClick={() => setShowPaymentModal(true)}
            >
              <CreditCard className="h-5 w-5 mr-2" />
              Cobrar {formatCurrency(total)}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Payment Modal */}
      <PaymentModal
        open={showPaymentModal}
        onOpenChange={setShowPaymentModal}
        onComplete={(saleId) => {
          setShowPaymentModal(false)
          clearCart()
          onSaleComplete?.(saleId)
          toast.success('Venta completada')
        }}
      />

      {/* Bulk Sale Modal */}
      {selectedProductForBulk && (
        <BulkSaleModal
          open={showBulkModal}
          onOpenChange={setShowBulkModal}
          product={selectedProductForBulk}
          onConfirm={(quantity, weight, unit, price) => {
            addToCart(selectedProductForBulk, quantity, true, weight)
            setShowBulkModal(false)
            setSelectedProductForBulk(null)
            toast.success(`${selectedProductForBulk.name} agregado`)
          }}
        />
      )}
    </div>
  )
}
