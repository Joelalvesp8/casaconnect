
/**
 * Sistema de envio de emails com suporte a tracking
 */

import { generateEmailHTML, replaceVariables } from './email-template'
import { createTrackingToken, buildTrackingPixelUrl } from './email-tracking'
import { triggerWebhook } from './webhook'

export interface EmailSendOptions {
  to: string
  toName: string
  subject: string
  bodyText: string
  imageUrl?: string
  senderName?: string
  campaignId: string
  contactId: string
  contact: {
    name: string
    email?: string
    phone?: string
    metadata?: Record<string, any>
  }
  sector?: {
    name: string
    phone: string
    token: string
  } | null
}

/**
 * Envia um email com tracking
 */
export async function sendEmail(options: EmailSendOptions): Promise<{
  success: boolean
  messageId?: string
  error?: string
}> {
  try {
    // Criar token de tracking
    const trackingToken = await createTrackingToken(
      options.campaignId,
      options.contactId,
      options.to,
      options.toName
    )
    
    // Construir URL do tracking pixel
    const trackingPixelUrl = buildTrackingPixelUrl(trackingToken)
    
    // Substituir variáveis
    const variables = replaceVariables(options.bodyText, options.contact)
    const processedSubject = replaceTemplate(options.subject, variables)
    const processedBody = replaceTemplate(options.bodyText, variables)
    
    // Gerar HTML
    const htmlContent = generateEmailHTML({
      subject: processedSubject,
      bodyText: processedBody,
      imageUrl: options.imageUrl,
      senderName: options.senderName,
      trackingPixelUrl,
      variables
    })
    
    // Enviar email via webhook
    const result = await sendEmailViaWebhook({
      to: options.to,
      toName: options.toName,
      subject: processedSubject,
      html: htmlContent,
      senderName: options.senderName,
      campaignId: options.campaignId,
      sector: options.sector
    })
    
    // Disparar webhook de notificação
    if (result.success) {
      triggerWebhook('email_sent', {
        campaignId: options.campaignId,
        contactId: options.contactId,
        recipientEmail: options.to,
        trackingToken,
        timestamp: new Date().toISOString()
      }).catch(error => {
        console.error('[EMAIL SENDER] Erro ao disparar webhook:', error)
      })
    }
    
    return result
  } catch (error) {
    console.error('[EMAIL SENDER] Erro ao enviar email:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido'
    }
  }
}

/**
 * Substitui variáveis em um template
 */
function replaceTemplate(text: string, variables: Record<string, string>): string {
  let result = text
  
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'gi')
    result = result.replace(regex, value)
  })
  
  return result
}

/**
 * Envia email via webhook
 */
async function sendEmailViaWebhook(data: {
  to: string
  toName: string
  subject: string
  html: string
  senderName?: string
  campaignId: string
  sector?: {
    name: string
    phone: string
    token: string
  } | null
}): Promise<{
  success: boolean
  messageId?: string
  error?: string
}> {
  try {
    // URL do webhook (mesmo da 3JM Solutions)
    const webhookUrl = 'https://autowebhook.3jmdsolutions.com/webhook/Rede_casa_mkt'
    
    // Payload no formato esperado
    const payload: any = {
      titulo_campanha: data.campaignId,
      tipo_campanha: 'email',
      contato: data.to,
      mensagem_wp: data.html, // Envia HTML aqui
      media: '' // Vazio para email
    }
    
    // Adicionar dados do setor se disponível
    if (data.sector) {
      payload.setor_nome = data.sector.name
      payload.setor_telefone = data.sector.phone
      payload.setor_token = data.sector.token
    }
    
    console.log('[EMAIL SENDER] Enviando email via webhook:', {
      to: data.to,
      subject: data.subject,
      webhookUrl
    })
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30000) // Timeout de 30 segundos
    })
    
    const responseText = await response.text()
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${responseText}`)
    }
    
    let responseData
    try {
      responseData = JSON.parse(responseText)
    } catch {
      throw new Error('Resposta inválida do webhook')
    }
    
    const success = responseData.status === "true" || responseData.status === true
    
    if (!success) {
      throw new Error('Webhook retornou status false')
    }
    
    console.log('[EMAIL SENDER] ✓ Email enviado com sucesso:', data.to)
    
    return {
      success: true,
      messageId: responseData.messageId || data.to
    }
  } catch (error) {
    console.error('[EMAIL SENDER] Erro ao enviar via webhook:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido'
    }
  }
}

/**
 * Valida um endereço de email
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}
