// ========================================
// Permission Middleware Utilities
// ========================================

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from './auth'
import { Role } from '@prisma/client'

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
    'ocr.use',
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
    'ocr.use',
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

/**
 * Check if a role has a specific permission
 */
export function hasPermission(role: Role, permission: string): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false
}

/**
 * Check if a role has any of the specified permissions
 */
export function hasAnyPermission(role: Role, permissions: string[]): boolean {
  return permissions.some(p => hasPermission(role, p))
}

/**
 * Check if a role has all of the specified permissions
 */
export function hasAllPermissions(role: Role, permissions: string[]): boolean {
  return permissions.every(p => hasPermission(role, p))
}

/**
 * Get all permissions for a role
 */
export function getRolePermissions(role: Role): string[] {
  return ROLE_PERMISSIONS[role] ?? []
}

/**
 * API middleware to check authentication
 */
export async function withAuth(
  request: NextRequest,
  handler: (userId: string, role: Role) => Promise<NextResponse>
): Promise<NextResponse> {
  const user = await getCurrentUser()
  
  if (!user) {
    return NextResponse.json(
      { success: false, error: 'No autorizado' },
      { status: 401 }
    )
  }
  
  return handler(user.userId, user.role)
}

/**
 * API middleware to check specific permission
 */
export async function withPermission(
  request: NextRequest,
  permission: string,
  handler: (userId: string, role: Role) => Promise<NextResponse>
): Promise<NextResponse> {
  const user = await getCurrentUser()
  
  if (!user) {
    return NextResponse.json(
      { success: false, error: 'No autorizado' },
      { status: 401 }
    )
  }
  
  if (!hasPermission(user.role, permission)) {
    return NextResponse.json(
      { success: false, error: 'Permisos insuficientes' },
      { status: 403 }
    )
  }
  
  return handler(user.userId, user.role)
}

/**
 * API middleware to check role
 */
export async function withRole(
  request: NextRequest,
  allowedRoles: Role[],
  handler: (userId: string, role: Role) => Promise<NextResponse>
): Promise<NextResponse> {
  const user = await getCurrentUser()
  
  if (!user) {
    return NextResponse.json(
      { success: false, error: 'No autorizado' },
      { status: 401 }
    )
  }
  
  if (!allowedRoles.includes(user.role)) {
    return NextResponse.json(
      { success: false, error: 'Permisos insuficientes' },
      { status: 403 }
    )
  }
  
  return handler(user.userId, user.role)
}

/**
 * Require admin role
 */
export async function requireAdmin(
  request: NextRequest,
  handler: (userId: string) => Promise<NextResponse>
): Promise<NextResponse> {
  return withRole(request, ['ADMIN'], async (userId) => handler(userId))
}
