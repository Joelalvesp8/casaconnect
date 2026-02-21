
/**
 * Utilitários para rastreamento de emails
 */

import { prisma } from './db'
import crypto from 'crypto'

/**
 * Gera um token único e seguro para rastreamento
 */
export function generateTrackingToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

/**
 * Cria um token de rastreamento para um envio de email
 */
export async function createTrackingToken(
  campaignId: string,
  contactId: string,
  recipientEmail: string,
  recipientName: string,
  dispatchId?: string
): Promise<string> {
  const token = generateTrackingToken()
  
  // Calcular data de expiração (1 ano a partir de agora)
  const expiresAt = new Date()
  expiresAt.setFullYear(expiresAt.getFullYear() + 1)
  
  await prisma.emailTrackingToken.create({
    data: {
      token,
      campaignId,
      contactId,
      dispatchId,
      recipientEmail,
      recipientName,
      expiresAt
    }
  })
  
  return token
}

/**
 * Registra uma abertura de email
 */
export async function recordEmailOpen(
  token: string,
  ipAddress?: string,
  userAgent?: string,
  referer?: string,
  acceptLanguage?: string
): Promise<boolean> {
  try {
    // Buscar token
    const trackingToken = await prisma.emailTrackingToken.findUnique({
      where: { token }
    })
    
    if (!trackingToken) {
      console.error('[EMAIL TRACKING] Token não encontrado:', token)
      return false
    }
    
    // Verificar se token expirou
    if (trackingToken.expiresAt && trackingToken.expiresAt < new Date()) {
      console.log('[EMAIL TRACKING] Token expirado:', token)
      return false
    }
    
    // Detectar se é proxy
    const { isProxy, proxyType } = detectProxy(userAgent, referer, ipAddress)
    
    // Registrar abertura
    await prisma.emailTrackingOpen.create({
      data: {
        tokenId: trackingToken.id,
        ipAddress: ipAddress?.substring(0, 100),
        userAgent: userAgent?.substring(0, 500),
        referer: referer?.substring(0, 500),
        acceptLanguage: acceptLanguage?.substring(0, 100),
        isProxy,
        proxyType
      }
    })
    
    console.log('[EMAIL TRACKING] Abertura registrada:', {
      token,
      recipient: trackingToken.recipientEmail,
      isProxy,
      proxyType
    })
    
    return true
  } catch (error) {
    console.error('[EMAIL TRACKING] Erro ao registrar abertura:', error)
    return false
  }
}

/**
 * Detecta se a requisição veio de um proxy de email
 */
function detectProxy(
  userAgent?: string,
  referer?: string,
  ipAddress?: string
): { isProxy: boolean; proxyType?: string } {
  if (!userAgent && !referer) {
    return { isProxy: false }
  }
  
  const ua = (userAgent || '').toLowerCase()
  const ref = (referer || '').toLowerCase()
  
  // Google proxy
  if (
    ua.includes('google') ||
    ref.includes('googleusercontent.com') ||
    ref.includes('google.com/url')
  ) {
    return { isProxy: true, proxyType: 'google' }
  }
  
  // Apple Mail Privacy Protection
  if (ua.includes('apple') || ua.includes('iphone') || ua.includes('ipad')) {
    return { isProxy: true, proxyType: 'apple' }
  }
  
  // Outlook/Microsoft
  if (
    ua.includes('outlook') ||
    ua.includes('microsoft') ||
    ref.includes('outlook.com')
  ) {
    return { isProxy: true, proxyType: 'microsoft' }
  }
  
  // Yahoo
  if (ua.includes('yahoo') || ref.includes('yahoo.com')) {
    return { isProxy: true, proxyType: 'yahoo' }
  }
  
  return { isProxy: false }
}

/**
 * Constrói URL do tracking pixel
 */
export function buildTrackingPixelUrl(token: string, baseUrl?: string): string {
  const base = baseUrl || process.env.NEXTAUTH_URL || 'http://localhost:3000'
  return `${base}/api/tracking/pixel?t=${token}`
}

/**
 * Busca estatísticas de abertura de uma campanha
 */
export async function getCampaignTrackingStats(campaignId: string) {
  const tokens = await prisma.emailTrackingToken.findMany({
    where: { campaignId },
    include: {
      opens: true
    }
  })
  
  const totalSent = tokens.length
  const totalOpened = tokens.filter(t => t.opens.length > 0).length
  const totalOpens = tokens.reduce((sum, t) => sum + t.opens.length, 0)
  const openRate = totalSent > 0 ? (totalOpened / totalSent) * 100 : 0
  
  // Aberturas por proxy
  const proxyOpens = tokens.reduce((sum, t) => {
    return sum + t.opens.filter(o => o.isProxy).length
  }, 0)
  
  return {
    totalSent,
    totalOpened,
    totalOpens,
    openRate: Math.round(openRate * 100) / 100,
    proxyOpens,
    realOpens: totalOpens - proxyOpens
  }
}
