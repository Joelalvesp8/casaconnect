
/**
 * Sistema de webhooks para notificações em tempo real
 */

import { prisma } from './db'

export interface WebhookPayload {
  event: string
  data: any
  timestamp: string
}

/**
 * Dispara webhooks para todos os endpoints ativos que estão inscritos no evento
 */
export async function triggerWebhook(event: string, data: any): Promise<void> {
  try {
    // Buscar endpoints ativos para este evento
    const endpoints = await prisma.webhookEndpoint.findMany({
      where: {
        isActive: true,
        events: {
          has: event
        }
      }
    })
    
    if (endpoints.length === 0) {
      console.log(`[WEBHOOK] Nenhum endpoint ativo para evento: ${event}`)
      return
    }
    
    console.log(`[WEBHOOK] Disparando webhooks para ${endpoints.length} endpoint(s)`)
    
    // Disparar webhooks em paralelo
    const promises = endpoints.map(endpoint => 
      sendWebhook(endpoint, event, data)
    )
    
    await Promise.allSettled(promises)
  } catch (error) {
    console.error('[WEBHOOK] Erro ao disparar webhooks:', error)
  }
}

/**
 * Envia uma requisição de webhook para um endpoint
 */
async function sendWebhook(
  endpoint: any,
  event: string,
  data: any
): Promise<void> {
  try {
    const payload: WebhookPayload = {
      event,
      data,
      timestamp: new Date().toISOString()
    }
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'MKTeasy-Webhook/1.0'
    }
    
    // Adicionar header de autenticação se configurado
    if (endpoint.authHeader) {
      headers['Authorization'] = endpoint.authHeader
    }
    
    console.log(`[WEBHOOK] Enviando para: ${endpoint.name} (${endpoint.url})`)
    
    const response = await fetch(endpoint.url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000) // Timeout de 10 segundos
    })
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }
    
    // Atualizar timestamp do último disparo
    await prisma.webhookEndpoint.update({
      where: { id: endpoint.id },
      data: { lastTriggeredAt: new Date() }
    })
    
    console.log(`[WEBHOOK] ✓ Enviado com sucesso para: ${endpoint.name}`)
  } catch (error) {
    console.error(`[WEBHOOK] ✗ Erro ao enviar para ${endpoint.name}:`, error)
  }
}

/**
 * Cria ou atualiza um endpoint de webhook
 */
export async function upsertWebhookEndpoint(data: {
  name: string
  url: string
  events: string[]
  authHeader?: string
}): Promise<any> {
  return await prisma.webhookEndpoint.upsert({
    where: { name: data.name },
    update: {
      url: data.url,
      events: data.events,
      authHeader: data.authHeader,
      updatedAt: new Date()
    },
    create: data
  })
}

/**
 * Lista todos os endpoints de webhook
 */
export async function listWebhookEndpoints(): Promise<any[]> {
  return await prisma.webhookEndpoint.findMany({
    orderBy: { createdAt: 'desc' }
  })
}

/**
 * Remove um endpoint de webhook
 */
export async function deleteWebhookEndpoint(id: string): Promise<void> {
  await prisma.webhookEndpoint.delete({
    where: { id }
  })
}
