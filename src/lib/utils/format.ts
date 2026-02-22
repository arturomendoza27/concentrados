// ========================================
// Formatting Utilities
// ========================================

/**
 * Format a number as currency
 */
export function formatCurrency(
  amount: number,
  currency: string = 'COP',
  locale: string = 'es-CO'
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Format a number with thousands separator
 */
export function formatNumber(
  value: number,
  decimals: number = 0,
  locale: string = 'es-CO'
): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

/**
 * Format a date
 */
export function formatDate(
  date: Date | string,
  format: 'short' | 'long' | 'datetime' | 'time' | 'relative' = 'short',
  locale: string = 'es-CO'
): string {
  const d = typeof date === 'string' ? new Date(date) : date
  
  if (format === 'relative') {
    return formatRelativeTime(d)
  }
  
  const options: Intl.DateTimeFormatOptions = {}
  
  switch (format) {
    case 'short':
      options.day = '2-digit'
      options.month = '2-digit'
      options.year = 'numeric'
      break
    case 'long':
      options.day = '2-digit'
      options.month = 'long'
      options.year = 'numeric'
      break
    case 'datetime':
      options.day = '2-digit'
      options.month = '2-digit'
      options.year = 'numeric'
      options.hour = '2-digit'
      options.minute = '2-digit'
      break
    case 'time':
      options.hour = '2-digit'
      options.minute = '2-digit'
      break
  }
  
  return new Intl.DateTimeFormat(locale, options).format(d)
}

/**
 * Format relative time (e.g., "hace 5 minutos")
 */
export function formatRelativeTime(date: Date, locale: string = 'es'): string {
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  
  if (seconds < 60) {
    return 'hace un momento'
  } else if (minutes < 60) {
    return `hace ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`
  } else if (hours < 24) {
    return `hace ${hours} ${hours === 1 ? 'hora' : 'horas'}`
  } else if (days < 7) {
    return `hace ${days} ${days === 1 ? 'día' : 'días'}`
  } else {
    return formatDate(date, 'short')
  }
}

/**
 * Format weight with unit
 */
export function formatWeight(
  weight: number,
  unit: string = 'kg',
  decimals: number = 2
): string {
  const formatted = formatNumber(weight, decimals)
  return `${formatted} ${unit}`
}

/**
 * Format percentage
 */
export function formatPercentage(
  value: number,
  decimals: number = 1
): string {
  return `${formatNumber(value, decimals)}%`
}

/**
 * Format phone number
 */
export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.length === 10) {
    return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6)}`
  }
  if (cleaned.length === 7) {
    return `${cleaned.slice(0, 3)} ${cleaned.slice(3)}`
  }
  return phone
}

/**
 * Truncate text with ellipsis
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength - 3) + '...'
}

/**
 * Generate invoice number
 */
export function generateInvoiceNumber(prefix: string = 'V'): string {
  const timestamp = Date.now().toString().slice(-8)
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
  return `${prefix}-${timestamp}${random}`
}

/**
 * Format file size
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}
