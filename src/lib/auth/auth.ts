// ========================================
// Authentication Library
// ========================================

import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { v4 as uuidv4 } from 'uuid'
import { Role } from '@prisma/client'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production'
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || 'refresh-secret-key-change-in-production'

// Token expiration times
const ACCESS_TOKEN_EXPIRES = '15m' // 15 minutes
const REFRESH_TOKEN_EXPIRES_DAYS = 7 // 7 days

// Encode secrets
const secretKey = new TextEncoder().encode(JWT_SECRET)
const refreshSecretKey = new TextEncoder().encode(REFRESH_TOKEN_SECRET)

export interface JWTPayload {
  userId: string
  email: string
  role: Role
  name: string
}

export interface TokenPair {
  accessToken: string
  refreshToken: string
  expiresAt: number
}

/**
 * Generate access token
 */
export async function generateAccessToken(payload: JWTPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_EXPIRES)
    .sign(secretKey)
}

/**
 * Generate refresh token
 */
export async function generateRefreshToken(userId: string): Promise<string> {
  const tokenId = uuidv4()
  
  const token = await new SignJWT({ userId, tokenId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${REFRESH_TOKEN_EXPIRES_DAYS}d`)
    .sign(refreshSecretKey)
  
  return token
}

/**
 * Verify access token
 */
export async function verifyAccessToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey)
    return payload as JWTPayload
  } catch (error) {
    return null
  }
}

/**
 * Verify refresh token
 */
export async function verifyRefreshToken(token: string): Promise<{ userId: string; tokenId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, refreshSecretKey)
    return payload as { userId: string; tokenId: string }
  } catch (error) {
    return null
  }
}

/**
 * Generate token pair and store session
 */
export async function generateTokenPair(user: { id: string; email: string; role: Role; name: string }): Promise<TokenPair> {
  const accessToken = await generateAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  })
  
  const refreshToken = await generateRefreshToken(user.id)
  
  // Calculate expiration time (15 minutes from now)
  const expiresAt = Date.now() + 15 * 60 * 1000
  
  // Store session in database
  await db.session.create({
    data: {
      userId: user.id,
      token: accessToken,
      refreshToken: refreshToken,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000),
    },
  })
  
  return { accessToken, refreshToken, expiresAt }
}

/**
 * Hash password
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

/**
 * Compare password
 */
export async function comparePassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword)
}

/**
 * Set auth cookies
 */
export async function setAuthCookies(tokens: TokenPair) {
  const cookieStore = await cookies()
  
  // Access token cookie (short-lived)
  cookieStore.set('accessToken', tokens.accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 15 * 60, // 15 minutes
    path: '/',
  })
  
  // Refresh token cookie (long-lived)
  cookieStore.set('refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60, // 7 days
    path: '/',
  })
}

/**
 * Clear auth cookies
 */
export async function clearAuthCookies() {
  const cookieStore = await cookies()
  cookieStore.delete('accessToken')
  cookieStore.delete('refreshToken')
}

/**
 * Get current user from cookies
 */
export async function getCurrentUser(): Promise<JWTPayload | null> {
  const cookieStore = await cookies()
  const accessToken = cookieStore.get('accessToken')?.value
  
  if (!accessToken) {
    return null
  }
  
  return verifyAccessToken(accessToken)
}

/**
 * Get current user with full data
 */
export async function getCurrentUserWithData() {
  const payload = await getCurrentUser()
  if (!payload) return null
  
  const user = await db.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      avatar: true,
      phone: true,
      createdAt: true,
      lastLoginAt: true,
    },
  })
  
  return user
}

/**
 * Authenticate user
 */
export async function authenticateUser(email: string, password: string) {
  // Find user
  const user = await db.user.findUnique({
    where: { email: email.toLowerCase() },
  })
  
  if (!user) {
    return { success: false, error: 'Credenciales inválidas' }
  }
  
  if (!user.isActive) {
    return { success: false, error: 'Usuario inactivo' }
  }
  
  // Compare password
  const isValid = await comparePassword(password, user.password)
  if (!isValid) {
    return { success: false, error: 'Credenciales inválidas' }
  }
  
  // Generate tokens
  const tokens = await generateTokenPair(user)
  
  // Update last login
  await db.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  })
  
  // Set cookies
  await setAuthCookies(tokens)
  
  return {
    success: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
    },
    ...tokens,
  }
}

/**
 * Logout user
 */
export async function logoutUser() {
  const cookieStore = await cookies()
  const refreshToken = cookieStore.get('refreshToken')?.value
  
  if (refreshToken) {
    // Delete session from database
    await db.session.deleteMany({
      where: { refreshToken },
    })
  }
  
  await clearAuthCookies()
  return { success: true }
}

/**
 * Refresh tokens
 */
export async function refreshTokens() {
  const cookieStore = await cookies()
  const refreshToken = cookieStore.get('refreshToken')?.value
  
  if (!refreshToken) {
    return { success: false, error: 'No refresh token' }
  }
  
  const payload = await verifyRefreshToken(refreshToken)
  if (!payload) {
    await clearAuthCookies()
    return { success: false, error: 'Invalid refresh token' }
  }
  
  // Check if session exists
  const session = await db.session.findFirst({
    where: { refreshToken, userId: payload.userId },
  })
  
  if (!session) {
    await clearAuthCookies()
    return { success: false, error: 'Session not found' }
  }
  
  // Get user
  const user = await db.user.findUnique({
    where: { id: payload.userId },
  })
  
  if (!user || !user.isActive) {
    await clearAuthCookies()
    return { success: false, error: 'User not found or inactive' }
  }
  
  // Delete old session
  await db.session.delete({ where: { id: session.id } })
  
  // Generate new tokens
  const tokens = await generateTokenPair(user)
  
  // Set cookies
  await setAuthCookies(tokens)
  
  return {
    success: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
    },
    ...tokens,
  }
}
