
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { downloadS3FileAsBase64, isS3Path } from '@/lib/s3-utils'
import { getNowInSaoPaulo, isScheduledDateReached, formatBrazilianDateTime } from '@/lib/timezone-utils'

// Esta rota será chamada periodicamente por um cron job externo
// Para executar campanhas agendadas

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    // Verificar se a requisição tem uma chave de autorização
    const authHeader = req.headers.get('authorization')
    const expectedToken = process.env.SCHEDULER_SECRET_TOKEN || 'change-me-in-production'
    
    if (authHeader !== `Bearer ${expectedToken}`) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const now = getNowInSaoPaulo()
    
    console.log('[SCHEDULER] Verificando campanhas agendadas. Horário atual (São Paulo):', formatBrazilianDateTime(now))
    
    // Buscar campanhas agendadas que devem ser executadas
    const campaigns = await prisma.campaign.findMany({
      where: {
        isActive: true,
        status: 'AGENDADA',
        scheduleType: 'AGENDADO_UNICO',
        scheduledDate: {
          lte: now // Data agendada menor ou igual ao horário atual
        }
      },
      include: {
        sector: true,
        contactList: {
          include: {
            contacts: true
          }
        }
      }
    })

    console.log(`[SCHEDULER] Encontradas ${campaigns.length} campanhas para execução`)

    const results = []

    for (const campaign of campaigns) {
      try {
        console.log(`[SCHEDULER] Executando campanha: ${campaign.title} (${campaign.id})`)
        
        // Validar se a campanha tem lista de contatos com contatos válidos
        if (!campaign.contactList || campaign.contactList.contacts.length === 0) {
          console.error(`[SCHEDULER] Campanha ${campaign.id} não tem contatos válidos`)
          
          // Marcar como cancelada por falta de contatos
          await prisma.campaign.update({
            where: { id: campaign.id },
            data: {
              status: 'CANCELADA'
            }
          })
          
          results.push({
            campaignId: campaign.id,
            title: campaign.title,
            status: 'error',
            error: 'Nenhum contato válido encontrado na lista'
          })
          continue
        }
        
        // Executar a campanha
        if (campaign.type === 'WHATSAPP') {
          await executeWhatsAppCampaign(campaign)
        } else if (campaign.type === 'EMAIL') {
          await executeEmailCampaign(campaign)
        }

        results.push({
          campaignId: campaign.id,
          title: campaign.title,
          status: 'success'
        })
      } catch (error) {
        console.error(`[SCHEDULER] Erro ao executar campanha ${campaign.id}:`, error)
        
        // Marcar campanha como erro
        await prisma.campaign.update({
          where: { id: campaign.id },
          data: {
            status: 'CANCELADA'
          }
        })

        results.push({
          campaignId: campaign.id,
          title: campaign.title,
          status: 'error',
          error: error instanceof Error ? error.message : 'Erro desconhecido'
        })
      }
    }

    return NextResponse.json({
      message: `Processadas ${campaigns.length} campanhas`,
      results
    })
  } catch (error) {
    console.error('[SCHEDULER] Erro:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Erro ao processar campanhas agendadas' 
    }, { status: 500 })
  }
}

// Função auxiliar para executar campanha WhatsApp
async function executeWhatsAppCampaign(campaign: any) {
  const { id: campaignId, contactList } = campaign

  if (!contactList || contactList.contacts.length === 0) {
    throw new Error('Nenhum contato encontrado na lista')
  }

  // Atualizar status da campanha
  await prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: 'EM_EXECUCAO',
      startedAt: getNowInSaoPaulo()
    }
  })

  // Criar registro de execução
  const execution = await prisma.campaignExecution.create({
    data: {
      campaignId: campaignId,
      status: 'EM_EXECUCAO',
      totalProcessed: 0,
      successCount: 0,
      failureCount: 0
    }
  })

  // Processar os disparos
  await processWhatsAppDispatches(campaignId, execution.id, campaign)
}

// Função para processar disparos WhatsApp
async function processWhatsAppDispatches(
  campaignId: string,
  executionId: string,
  campaign: any
) {
  const contacts = campaign.contactList.contacts
  const dispatchRate = campaign.dispatchRate || 1
  const delayBetweenMessages = dispatchRate * 1000

  let successCount = 0
  let failureCount = 0

  for (const contact of contacts) {
    try {
      // Validar número de telefone
      if (!contact.phone) {
        failureCount++
        await createFailedDispatch(campaignId, contact.id, 'Número de telefone não informado')
        continue
      }

      // Formatar número
      const phone = contact.phone.replace(/\D/g, '')

      if (phone.length < 10) {
        failureCount++
        await createFailedDispatch(campaignId, contact.id, 'Número de telefone inválido')
        continue
      }

      // Processar variáveis na mensagem
      let message = campaign.whatsappMessage || ''
      
      message = message.replace(/\{\{nome\}\}/gi, contact.name || '')
      message = message.replace(/\{\{name\}\}/gi, contact.name || '')
      message = message.replace(/\{\{telefone\}\}/gi, contact.phone || '')
      message = message.replace(/\{\{phone\}\}/gi, contact.phone || '')
      
      if (contact.email) {
        message = message.replace(/\{\{email\}\}/gi, contact.email)
      }
      
      if (contact.metadata && typeof contact.metadata === 'object') {
        for (const [key, value] of Object.entries(contact.metadata)) {
          const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'gi')
          message = message.replace(regex, String(value || ''))
        }
      }

      // Enviar mensagem
      const sectorData = campaign.sector ? {
        name: campaign.sector.name,
        phone: campaign.sector.phone,
        token: campaign.sector.token
      } : null
      
      const result = await sendWhatsAppMessage(
        campaign.title,
        campaign.type,
        phone,
        message,
        sectorData,
        campaign.whatsappImage || undefined
      )

      const wasSuccessful = result.status === "true" || result.status === true

      if (wasSuccessful) {
        await prisma.dispatch.create({
          data: {
            campaignId: campaignId,
            contactId: contact.id,
            status: 'ENVIADO',
            sentAt: getNowInSaoPaulo(),
            deliveredAt: getNowInSaoPaulo(),
            externalId: result.contato || phone,
            metadata: result
          }
        })
        successCount++
      } else {
        await prisma.dispatch.create({
          data: {
            campaignId: campaignId,
            contactId: contact.id,
            status: 'FALHADA',
            sentAt: getNowInSaoPaulo(),
            errorMessage: 'Webhook retornou status false',
            externalId: result.contato || phone,
            metadata: result
          }
        })
        failureCount++
      }

      // Delay entre mensagens
      await new Promise(resolve => setTimeout(resolve, delayBetweenMessages))

    } catch (error) {
      failureCount++
      await createFailedDispatch(
        campaignId,
        contact.id,
        error instanceof Error ? error.message : 'Erro desconhecido'
      )
    }

    // Atualizar progresso
    await prisma.campaignExecution.update({
      where: { id: executionId },
      data: {
        totalProcessed: successCount + failureCount,
        successCount: successCount,
        failureCount: failureCount
      }
    })
  }

  // Finalizar execução
  await prisma.campaignExecution.update({
    where: { id: executionId },
    data: {
      status: 'CONCLUIDA',
      completedAt: getNowInSaoPaulo(),
      totalProcessed: successCount + failureCount,
      successCount: successCount,
      failureCount: failureCount
    }
  })

  // Atualizar campanha
  const successRate = contacts.length > 0 ? (successCount / contacts.length) * 100 : 0

  await prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: 'CONCLUIDA',
      completedAt: getNowInSaoPaulo(),
      sentCount: successCount,
      failedCount: failureCount,
      successRate: successRate
    }
  })
}

async function sendWhatsAppMessage(
  campaignTitle: string,
  campaignType: string,
  phone: string,
  message: string,
  sector: { name: string; phone: string; token: string } | null,
  imageUrl?: string
) {
  const webhookUrl = 'https://autowebhook.3jmdsolutions.com/webhook/Rede_casa_mkt'
  
  // Converter imagem S3 para base64 se necessário
  let mediaBase64 = ""
  
  if (imageUrl) {
    console.log('[SCHEDULER] Processando mídia:', imageUrl)
    
    if (isS3Path(imageUrl)) {
      console.log('[SCHEDULER] Caminho S3 detectado. Baixando e convertendo para base64...')
      try {
        mediaBase64 = await downloadS3FileAsBase64(imageUrl)
        console.log('[SCHEDULER] ✓ Imagem convertida para base64 com sucesso')
      } catch (error) {
        console.error('[SCHEDULER] ✗ Erro ao converter imagem:', error)
        throw new Error(`Falha ao processar imagem: ${error instanceof Error ? error.message : 'Erro desconhecido'}`)
      }
    } else {
      // Se já for uma URL ou base64, usar diretamente
      mediaBase64 = imageUrl
      console.log('[SCHEDULER] Mídia já em formato válido')
    }
  }
  
  const body: any = {
    titulo_campanha: campaignTitle,
    tipo_campanha: campaignType,
    contato: phone,
    mensagem_wp: message,
    media: mediaBase64
  }
  
  // Adicionar dados do setor se disponível
  if (sector) {
    body.setor_nome = sector.name
    body.setor_telefone = sector.phone
    body.setor_token = sector.token
  }

  console.log('[SCHEDULER] Enviando para webhook:', {
    titulo: campaignTitle,
    contato: phone,
    temMidia: !!mediaBase64,
    mediaLength: mediaBase64.length
  })

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  })

  const responseText = await response.text()

  if (!response.ok) {
    throw new Error(`Erro ao enviar mensagem: ${response.status} - ${responseText}`)
  }

  try {
    return JSON.parse(responseText)
  } catch {
    throw new Error('Resposta inválida do webhook')
  }
}

async function createFailedDispatch(campaignId: string, contactId: string, errorMessage: string) {
  await prisma.dispatch.create({
    data: {
      campaignId: campaignId,
      contactId: contactId,
      status: 'FALHADA',
      errorMessage: errorMessage
    }
  })
}

// Função auxiliar para executar campanha de Email
async function executeEmailCampaign(campaign: any) {
  const { id: campaignId, contactList } = campaign

  if (!contactList || contactList.contacts.length === 0) {
    throw new Error('Nenhum contato encontrado na lista')
  }

  // Atualizar status da campanha
  await prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: 'EM_EXECUCAO',
      startedAt: getNowInSaoPaulo()
    }
  })

  // Criar registro de execução
  const execution = await prisma.campaignExecution.create({
    data: {
      campaignId: campaignId,
      status: 'EM_EXECUCAO',
      totalProcessed: 0,
      successCount: 0,
      failureCount: 0
    }
  })

  // Processar os disparos
  await processEmailDispatches(campaignId, execution.id, campaign)
}

// Função para processar disparos de Email
async function processEmailDispatches(
  campaignId: string,
  executionId: string,
  campaign: any
) {
  // Importar funções de email
  const { sendEmail } = await import('@/lib/email-sender')
  const { downloadS3FileAsBase64, isS3Path } = await import('@/lib/s3-utils')
  const { triggerWebhook } = await import('@/lib/webhook')
  
  const contacts = campaign.contactList.contacts
  const dispatchRate = campaign.dispatchRate || 30 // 30 emails por segundo (padrão para email)
  const delayBetweenEmails = 1000 / dispatchRate

  let successCount = 0
  let failureCount = 0

  // Processar imagem se houver
  let imageUrl = campaign.whatsappImage // Pode ser usado para emails também
  if (imageUrl && isS3Path(imageUrl)) {
    try {
      // Converter para URL pública ou manter no S3
      console.log('[SCHEDULER] Imagem detectada para email:', imageUrl)
    } catch (error) {
      console.error('[SCHEDULER] Erro ao processar imagem:', error)
      imageUrl = undefined
    }
  }

  for (const contact of contacts) {
    try {
      // Validar email
      if (!contact.email) {
        failureCount++
        await createFailedDispatch(campaignId, contact.id, 'Email não informado')
        continue
      }

      // Enviar email
      const result = await sendEmail({
        to: contact.email,
        toName: contact.name,
        subject: campaign.emailSubject || 'Mensagem para você',
        bodyText: campaign.emailBody || '',
        imageUrl: imageUrl,
        senderName: campaign.senderName || 'Nossa Equipe',
        campaignId: campaignId,
        contactId: contact.id,
        contact: {
          name: contact.name,
          email: contact.email,
          phone: contact.phone,
          metadata: contact.metadata
        },
        sector: campaign.sector ? {
          name: campaign.sector.name,
          phone: campaign.sector.phone,
          token: campaign.sector.token
        } : null
      })

      if (result.success) {
        await prisma.dispatch.create({
          data: {
            campaignId: campaignId,
            contactId: contact.id,
            status: 'ENVIADO',
            sentAt: getNowInSaoPaulo(),
            deliveredAt: getNowInSaoPaulo(),
            externalId: result.messageId || contact.email,
            metadata: { email: contact.email }
          }
        })
        successCount++
      } else {
        await prisma.dispatch.create({
          data: {
            campaignId: campaignId,
            contactId: contact.id,
            status: 'FALHADA',
            sentAt: getNowInSaoPaulo(),
            errorMessage: result.error || 'Erro ao enviar email',
            externalId: contact.email,
            metadata: { email: contact.email }
          }
        })
        failureCount++
      }

      // Delay entre emails
      await new Promise(resolve => setTimeout(resolve, delayBetweenEmails))

    } catch (error) {
      failureCount++
      await createFailedDispatch(
        campaignId,
        contact.id,
        error instanceof Error ? error.message : 'Erro desconhecido'
      )
    }

    // Atualizar progresso
    await prisma.campaignExecution.update({
      where: { id: executionId },
      data: {
        totalProcessed: successCount + failureCount,
        successCount: successCount,
        failureCount: failureCount
      }
    })
  }

  // Finalizar execução
  await prisma.campaignExecution.update({
    where: { id: executionId },
    data: {
      status: 'CONCLUIDA',
      completedAt: getNowInSaoPaulo(),
      totalProcessed: successCount + failureCount,
      successCount: successCount,
      failureCount: failureCount
    }
  })

  // Atualizar campanha
  const successRate = contacts.length > 0 ? (successCount / contacts.length) * 100 : 0

  await prisma.campaign.update({
    where: { id: campaignId },
    data: {
      status: 'CONCLUIDA',
      completedAt: getNowInSaoPaulo(),
      sentCount: successCount,
      failedCount: failureCount,
      successRate: successRate
    }
  })
  
  // Disparar webhook de conclusão de campanha
  triggerWebhook('campaign_complete', {
    campaignId,
    type: 'EMAIL',
    totalContacts: contacts.length,
    successCount,
    failureCount,
    successRate,
    timestamp: new Date().toISOString()
  }).catch(error => {
    console.error('[SCHEDULER] Erro ao disparar webhook de conclusão:', error)
  })
}
