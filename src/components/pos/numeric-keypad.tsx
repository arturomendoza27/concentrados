'use client'

import { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { 
  Grid3X3, 
  Delete, 
  Check, 
  X,
  MoreHorizontal
} from 'lucide-react'

interface NumericKeypadProps {
  value: number
  onChange: (value: number) => void
  onConfirm?: () => void
  onCancel?: () => void
  decimalPlaces?: number
  allowNegative?: boolean
  showConfirmButton?: boolean
  confirmLabel?: string
  title?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function NumericKeypad({
  value,
  onChange,
  onConfirm,
  onCancel,
  decimalPlaces = 2,
  allowNegative = false,
  showConfirmButton = false,
  confirmLabel = 'Confirmar',
  title,
  open: controlledOpen,
  onOpenChange,
}: NumericKeypadProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const [inputValue, setInputValue] = useState(value.toString())
  const [hasDecimal, setHasDecimal] = useState(value.toString().includes('.'))
  
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setIsOpen = onOpenChange || setInternalOpen

  const handleKeyPress = useCallback((key: string) => {
    let newValue = inputValue
    
    if (key === '.') {
      if (!hasDecimal) {
        newValue = inputValue + '.'
        setHasDecimal(true)
      }
    } else if (key === 'backspace') {
      newValue = inputValue.slice(0, -1)
      if (!newValue.includes('.')) {
        setHasDecimal(false)
      }
    } else if (key === 'clear') {
      newValue = '0'
      setHasDecimal(false)
    } else {
      // Number key
      if (inputValue === '0' && key !== '.') {
        newValue = key
      } else {
        // Check decimal places
        const parts = inputValue.split('.')
        if (parts.length === 2 && parts[1].length >= decimalPlaces) {
          return // Max decimal places reached
        }
        newValue = inputValue + key
      }
    }
    
    setInputValue(newValue)
    const numValue = parseFloat(newValue) || 0
    onChange(numValue)
  }, [inputValue, hasDecimal, decimalPlaces, onChange])

  const handleConfirm = useCallback(() => {
    const numValue = parseFloat(inputValue) || 0
    onChange(numValue)
    onConfirm?.()
    setIsOpen(false)
  }, [inputValue, onChange, onConfirm, setIsOpen])

  const handleCancel = useCallback(() => {
    setInputValue(value.toString())
    onCancel?.()
    setIsOpen(false)
  }, [value, onCancel, setIsOpen])

  const formatDisplay = (val: string) => {
    if (!val || val === '.') return '0'
    return val
  }

  const keys = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['.', '0', 'backspace'],
  ]

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-xs p-0 gap-0">
        {title && (
          <DialogHeader className="p-4 pb-0">
            <DialogTitle className="text-center">{title}</DialogTitle>
          </DialogHeader>
        )}
        
        <div className="p-4">
          {/* Display */}
          <div className="bg-muted rounded-lg p-4 mb-4 text-center">
            <span className="text-4xl font-mono font-bold">
              {formatDisplay(inputValue)}
            </span>
          </div>

          {/* Numeric Keys */}
          <div className="grid grid-cols-3 gap-2">
            {keys.flat().map((key) => (
              <Button
                key={key}
                variant="outline"
                size="lg"
                className={`h-16 text-2xl font-bold touch-manipulation ${
                  key === 'backspace' ? 'text-destructive' : ''
                }`}
                onClick={() => handleKeyPress(key)}
              >
                {key === 'backspace' ? (
                  <Delete className="h-6 w-6" />
                ) : (
                  key
                )}
              </Button>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 mt-4">
            <Button
              variant="outline"
              size="lg"
              className="h-14 text-lg touch-manipulation"
              onClick={handleCancel}
            >
              <X className="h-5 w-5 mr-2" />
              Cancelar
            </Button>
            <Button
              size="lg"
              className="h-14 text-lg touch-manipulation"
              onClick={handleConfirm}
            >
              <Check className="h-5 w-5 mr-2" />
              {confirmLabel}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Inline numeric keypad for embedded use
interface InlineKeypadProps {
  value: number
  onChange: (value: number) => void
  decimalPlaces?: number
  compact?: boolean
}

export function InlineKeypad({ 
  value, 
  onChange, 
  decimalPlaces = 2,
  compact = false 
}: InlineKeypadProps) {
  const [inputValue, setInputValue] = useState(value.toString())
  const [hasDecimal, setHasDecimal] = useState(value.toString().includes('.'))

  const handleKeyPress = (key: string) => {
    let newValue = inputValue
    
    if (key === '.') {
      if (!hasDecimal) {
        newValue = inputValue + '.'
        setHasDecimal(true)
      }
    } else if (key === 'backspace') {
      newValue = inputValue.slice(0, -1) || '0'
      if (!newValue.includes('.')) {
        setHasDecimal(false)
      }
    } else if (key === 'clear') {
      newValue = '0'
      setHasDecimal(false)
    } else {
      if (inputValue === '0') {
        newValue = key
      } else {
        const parts = inputValue.split('.')
        if (parts.length === 2 && parts[1].length >= decimalPlaces) {
          return
        }
        newValue = inputValue + key
      }
    }
    
    setInputValue(newValue)
    onChange(parseFloat(newValue) || 0)
  }

  const keys = compact 
    ? [
        ['1', '2', '3'],
        ['4', '5', '6'],
        ['7', '8', '9'],
        ['.', '0', 'backspace'],
      ]
    : [
        ['7', '8', '9'],
        ['4', '5', '6'],
        ['1', '2', '3'],
        ['.', '0', 'backspace'],
      ]

  const buttonSize = compact ? 'h-12 text-xl' : 'h-14 text-2xl'

  return (
    <div className="space-y-2">
      {/* Display */}
      <div className="bg-muted rounded-lg p-3 text-center">
        <span className="text-2xl font-mono font-bold">
          {inputValue || '0'}
        </span>
      </div>

      {/* Keys */}
      <div className="grid grid-cols-3 gap-1.5">
        {keys.flat().map((key) => (
          <Button
            key={key}
            variant={key === 'backspace' ? 'destructive' : 'outline'}
            size="lg"
            className={`${buttonSize} touch-manipulation`}
            onClick={() => handleKeyPress(key)}
          >
            {key === 'backspace' ? <Delete className="h-5 w-5" /> : key}
          </Button>
        ))}
      </div>
    </div>
  )
}
