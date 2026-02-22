// ========================================
// POS Store (Zustand) - Touch-optimized
// ========================================

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { BulkUnitType, PaymentMethod } from '@prisma/client'

export interface POSProduct {
  id: string
  name: string
  sku?: string | null
  barcode?: string | null
  salePrice: number
  costPrice: number
  currentStock: number
  unit: string
  allowBulk: boolean
  bulkUnit?: BulkUnitType | null
  unitWeight?: number | null
  categoryId?: string | null
  category?: { name: string } | null
}

export interface POSCartItem {
  id: string
  product: POSProduct
  quantity: number
  unitPrice: number
  discount: number
  subtotal: number
  isBulk: boolean
  bulkUnit?: BulkUnitType
  bulkWeight?: number
}

interface POSState {
  cart: POSCartItem[]
  selectedCategory: string | null
  searchQuery: string
  paymentMethod: PaymentMethod
  cashReceived: number
  discount: number
  customerName: string
  customerPhone: string
  notes: string
  isProcessing: boolean
  
  // Actions
  addToCart: (product: POSProduct, quantity?: number, isBulk?: boolean, bulkWeight?: number) => void
  removeFromCart: (itemId: string) => void
  updateQuantity: (itemId: string, quantity: number) => void
  updatePrice: (itemId: string, price: number) => void
  updateDiscount: (itemId: string, discount: number) => void
  clearCart: () => void
  setSelectedCategory: (categoryId: string | null) => void
  setSearchQuery: (query: string) => void
  setPaymentMethod: (method: PaymentMethod) => void
  setCashReceived: (amount: number) => void
  setDiscount: (discount: number) => void
  setCustomerName: (name: string) => void
  setCustomerPhone: (phone: string) => void
  setNotes: (notes: string) => void
  setIsProcessing: (processing: boolean) => void
  getCartTotal: () => { subtotal: number; discount: number; total: number; itemCount: number }
  getChange: () => number
}

export const usePOSStore = create<POSState>()(
  persist(
    (set, get) => ({
      cart: [],
      selectedCategory: null,
      searchQuery: '',
      paymentMethod: 'EFECTIVO',
      cashReceived: 0,
      discount: 0,
      customerName: '',
      customerPhone: '',
      notes: '',
      isProcessing: false,

      addToCart: (product, quantity = 1, isBulk = false, bulkWeight) => {
        const cart = get().cart
        const existingIndex = cart.findIndex(
          item => item.product.id === product.id && item.isBulk === isBulk
        )

        if (existingIndex >= 0 && !isBulk) {
          // Update quantity for existing non-bulk item
          const newCart = [...cart]
          const existing = newCart[existingIndex]
          const newQty = existing.quantity + quantity
          newCart[existingIndex] = {
            ...existing,
            quantity: newQty,
            subtotal: newQty * existing.unitPrice - existing.discount,
          }
          set({ cart: newCart })
        } else {
          // Add new item
          const newItem: POSCartItem = {
            id: `${product.id}-${Date.now()}`,
            product,
            quantity,
            unitPrice: product.salePrice,
            discount: 0,
            subtotal: quantity * product.salePrice,
            isBulk,
            bulkWeight,
          }
          set({ cart: [...cart, newItem] })
        }
      },

      removeFromCart: (itemId) => {
        set(state => ({
          cart: state.cart.filter(item => item.id !== itemId),
        }))
      },

      updateQuantity: (itemId, quantity) => {
        set(state => ({
          cart: state.cart.map(item =>
            item.id === itemId
              ? { ...item, quantity, subtotal: quantity * item.unitPrice - item.discount }
              : item
          ),
        }))
      },

      updatePrice: (itemId, price) => {
        set(state => ({
          cart: state.cart.map(item =>
            item.id === itemId
              ? { ...item, unitPrice: price, subtotal: item.quantity * price - item.discount }
              : item
          ),
        }))
      },

      updateDiscount: (itemId, discount) => {
        set(state => ({
          cart: state.cart.map(item =>
            item.id === itemId
              ? { ...item, discount, subtotal: item.quantity * item.unitPrice - discount }
              : item
          ),
        }))
      },

      clearCart: () => {
        set({
          cart: [],
          cashReceived: 0,
          discount: 0,
          customerName: '',
          customerPhone: '',
          notes: '',
          paymentMethod: 'EFECTIVO',
        })
      },

      setSelectedCategory: (categoryId) => set({ selectedCategory: categoryId }),
      setSearchQuery: (query) => set({ searchQuery: query }),
      setPaymentMethod: (method) => set({ paymentMethod: method }),
      setCashReceived: (amount) => set({ cashReceived: amount }),
      setDiscount: (discount) => set({ discount }),
      setCustomerName: (name) => set({ customerName: name }),
      setCustomerPhone: (phone) => set({ customerPhone: phone }),
      setNotes: (notes) => set({ notes: notes }),
      setIsProcessing: (processing) => set({ isProcessing: processing }),

      getCartTotal: () => {
        const cart = get().cart
        const discount = get().discount
        
        let subtotal = 0
        let itemCount = 0
        
        for (const item of cart) {
          subtotal += item.subtotal
          itemCount += item.quantity
        }
        
        return {
          subtotal: Math.round(subtotal * 100) / 100,
          discount,
          total: Math.round((subtotal - discount) * 100) / 100,
          itemCount,
        }
      },

      getChange: () => {
        const { total } = get().getCartTotal()
        const cashReceived = get().cashReceived
        if (cashReceived <= total) return 0
        return Math.round((cashReceived - total) * 100) / 100
      },
    }),
    {
      name: 'pos-storage',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        cart: state.cart,
        paymentMethod: state.paymentMethod,
        customerName: state.customerName,
      }),
    }
  )
)
