// ========================================
// Authentication Types
// ========================================

import { Role } from '@prisma/client'

export interface User {
  id: string
  email: string
  name: string
  role: Role
  isActive: boolean
  avatar?: string | null
  phone?: string | null
  createdAt: Date
  updatedAt: Date
  lastLoginAt?: Date | null
}

export interface UserSession {
  user: User
  accessToken: string
  refreshToken: string
  expiresAt: number
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface LoginResponse {
  success: boolean
  user?: Omit<User, 'password'>
  accessToken?: string
  refreshToken?: string
  error?: string
}

export interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
}

// Permission definitions by role
export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  ADMIN: [
    'dashboard.view',
    'pos.access',
    'sales.view',
    'sales.create',
    'sales.cancel',
    'inventory.view',
    'inventory.edit',
    'inventory.delete',
    'purchases.view',
    'purchases.create',
    'purchases.edit',
    'suppliers.manage',
    'reports.view',
    'reports.export',
    'settings.view',
    'settings.edit',
    'users.manage',
    'cash.open',
    'cash.close',
    'cash.adjust',
  ],
  SUPERVISOR: [
    'dashboard.view',
    'pos.access',
    'sales.view',
    'sales.create',
    'sales.cancel',
    'inventory.view',
    'inventory.edit',
    'purchases.view',
    'purchases.create',
    'suppliers.view',
    'reports.view',
    'reports.export',
    'cash.open',
    'cash.close',
  ],
  CAJERO: [
    'pos.access',
    'sales.view',
    'sales.create',
    'inventory.view',
    'cash.open',
    'cash.close',
  ],
  BODEGA: [
    'inventory.view',
    'inventory.edit',
    'purchases.view',
    'purchases.create',
    'suppliers.view',
  ],
}

export function hasPermission(role: Role, permission: string): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false
}

export function hasAnyPermission(role: Role, permissions: string[]): boolean {
  return permissions.some(p => hasPermission(role, p))
}

export function hasAllPermissions(role: Role, permissions: string[]): boolean {
  return permissions.every(p => hasPermission(role, p))
}
