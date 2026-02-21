
/**
 * Endpoint de tracking pixel
 * Serve uma imagem transparente 1x1 e registra a abertura do email
 */

import { NextRequest, NextResponse } from 'next/server'
import { recordEmailOpen } from '@/lib/email-tracking'
import { triggerWebhook } from '@/lib/webhook'

export const dynamic = 'force-dynamic'

// Imagem transparente 1x1 em base64
const TRANSPARENT_GIF = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64'
)

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const token = searchParams.get('t')
  
  // Headers da requisição
  const ipAddress = 
    request.headers.get('x-forwarded-for')?.split(',')[0] ||
    request.headers.get('x-real-ip') ||
    'unknown'
  const userAgent = request.headers.get('user-agent') || undefined
  const referer = request.headers.get('referer') || undefined
  const acceptLanguage = request.headers.get('accept-language') || undefined
  
  // Log para debug
  console.log('[TRACKING PIXEL] Requisição recebida:', {
    token,
    ipAddress,
    userAgent: userAgent?.substring(0, 100),
    referer
  })
  
  // Registrar abertura se token válido
  if (token) {
    try {
      const success = await recordEmailOpen(
        token,
        ipAddress,
        userAgent,
        referer,
        acceptLanguage
      )
      
      if (success) {
        // Disparar webhooks em background (não esperar)
        triggerWebhook('email_open', {
          token,
          ipAddress,
          userAgent,
          timestamp: new Date().toISOString()
        }).catch(error => {
          console.error('[TRACKING PIXEL] Erro ao disparar webhook:', error)
        })
      }
    } catch (error) {
      console.error('[TRACKING PIXEL] Erro ao registrar abertura:', error)
    }
  }
  
  // Sempre retornar a imagem, mesmo se houver erro
  // Isso previne que o email fique quebrado
  return new NextResponse(TRANSPARENT_GIF, {
    status: 200,
    headers: {
      'Content-Type': 'image/gif',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    }
  })
}
