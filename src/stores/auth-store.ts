// ========================================
// Auth Store (Zustand)
// ========================================

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { Role } from '@prisma/client'

export interface User {
  id: string
  email: string
  name: string
  role: Role
  avatar?: string | null
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  
  // Actions
  setUser: (user: User | null) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  login: (email: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
  checkAuth: () => Promise<void>
  clearError: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: true,
      error: null,

      setUser: (user) => set({ user, isAuthenticated: !!user }),
      setLoading: (isLoading) => set({ isLoading }),
      setError: (error) => set({ error }),

      login: async (email, password) => {
        set({ isLoading: true, error: null })
        
        try {
          const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
          })
          
          const data = await response.json()
          
          if (!response.ok || !data.success) {
            set({ error: data.error || 'Error al iniciar sesión', isLoading: false })
            return false
          }
          
          set({
            user: data.user,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          })
          
          return true
        } catch (error) {
          set({ error: 'Error de conexión', isLoading: false })
          return false
        }
      },

      logout: async () => {
        try {
          await fetch('/api/auth/logout', { method: 'POST' })
        } catch (error) {
          console.error('Error during logout:', error)
        } finally {
          set({ user: null, isAuthenticated: false, error: null })
        }
      },

      checkAuth: async () => {
        set({ isLoading: true })
        
        try {
          const response = await fetch('/api/auth/me')
          
          if (response.ok) {
            const data = await response.json()
            
            if (data.success && data.user) {
              set({
                user: data.user,
                isAuthenticated: true,
                isLoading: false,
              })
              return
            }
          }
          
          set({
            user: null,
            isAuthenticated: false,
            isLoading: false,
          })
        } catch (error) {
          set({
            user: null,
            isAuthenticated: false,
            isLoading: false,
          })
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)

// Hook for role-based access control
export function usePermissions() {
  const user = useAuthStore((state) => state.user)
  
  const hasPermission = (permission: string): boolean => {
    if (!user) return false
    
    const rolePermissions: Record<Role, string[]> = {
      ADMIN: ['*'], // Admin has all permissions
      SUPERVISOR: [
        'dashboard.view', 'pos.access', 'sales.view', 'sales.create',
        'sales.cancel', 'inventory.view', 'inventory.edit', 'purchases.view',
        'purchases.create', 'suppliers.view', 'reports.view', 'reports.export',
        'cash.open', 'cash.close', 'ocr.use',
      ],
      CAJERO: [
        'pos.access', 'sales.view', 'sales.create', 'inventory.view',
        'cash.open', 'cash.close',
      ],
      BODEGA: [
        'inventory.view', 'inventory.edit', 'purchases.view', 'purchases.create',
        'suppliers.view',
      ],
    }
    
    const permissions = rolePermissions[user.role] || []
    return permissions.includes('*') || permissions.includes(permission)
  }
  
  const hasRole = (...roles: Role[]): boolean => {
    if (!user) return false
    return roles.includes(user.role)
  }
  
  return { hasPermission, hasRole, user }
}
