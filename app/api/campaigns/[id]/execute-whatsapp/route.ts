
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { generateS3SignedUrl, isS3Path, extractFileNameFromS3Path, identifyFileType } from '@/lib/s3-utils'
import { getNowInSaoPaulo, isScheduledDateReached } from '@/lib/timezone-utils'

// Função para adicionar delay entre disparos
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// Função para extrair e limpar mensagem de erro do webhook
function extractCleanErrorMessage(result: any): string {
  try {
    // Se o resultado é um array, pegar o primeiro item
    const errorData = Array.isArray(result) ? result[0] : result
    
    // Verificar se há um objeto error com message
    if (errorData?.error?.message) {
      let errorMsg = errorData.error.message
      
      // Remover código de status HTTP (ex: "500 - ")
      errorMsg = errorMsg.replace(/^\d+\s*-\s*/, '')
      
      // Tentar fazer parse de JSON escapado
      try {
        // Remover aspas externas e processar escapes
        const cleanedJson = errorMsg.replace(/^"(.*)"$/s, '$1')
        const parsed = JSON.parse(cleanedJson)
        
        // Se houver um campo 'error' no JSON, retornar ele
        if (parsed.error) {
          return String(parsed.error)
        }
        
        // Caso contrário, retornar o JSON stringificado de forma limpa
        return JSON.stringify(parsed)
      } catch {
        // Se não for JSON, limpar quebras de linha e retornar
        return errorMsg.replace(/\\n/g, '').trim()
      }
    }
    
    // Fallback: tentar encontrar qualquer mensagem de erro
    if (errorData?.message) {
      return String(errorData.message)
    }
    
    if (errorData?.error) {
      return String(errorData.error)
    }
    
    // Se não encontrar nada específico, retornar mensagem genérica
    return 'Erro no envio da mensagem'
    
  } catch (error) {
    console.error('Erro ao processar mensagem de erro:', error)
    return 'Erro ao processar resposta do webhook'
  }
}

// Função para enviar mensagem via webhook 3JM Solutions
async function sendWhatsAppMessage(
  campaignTitle: string,
  campaignType: string,
  phone: string,
  message: string,
  sector: { name: string; phone: string; token: string } | null,
  mediaPath?: string
) {
  const webhookUrl = 'https://autowebhook.3jmdsolutions.com/webhook/Rede_casa_mkt'
  
  // Montar o body base do webhook
  const body: any = {
    título_campanha: campaignTitle,
    tipo_campanha: campaignType,
    contato: phone,
    text: message
  }
  
  // Adicionar dados do setor se disponível
  if (sector) {
    body.setor = sector.name
    body.token = sector.token
  }
  
  // Processar mídia se fornecida
  if (mediaPath && isS3Path(mediaPath)) {
    try {
      console.log('📎 Processando arquivo:', mediaPath)
      
      // Gerar URL assinada do S3 (válida por 24 horas)
      const signedUrl = await generateS3SignedUrl(mediaPath, 86400)
      
      // Extrair nome do arquivo
      const fileName = extractFileNameFromS3Path(mediaPath)
      
      // Identificar tipo do arquivo
      const fileType = identifyFileType(fileName)
      
      console.log('✅ Arquivo processado:', {
        fileName,
        fileType,
        signedUrl: signedUrl.substring(0, 100) + '...'
      })
      
      // Adicionar campos de mídia ao body
      body.type = fileType
      body.file = signedUrl
      body.docName = fileName
      
    } catch (error) {
      console.error('❌ Erro ao processar arquivo:', error)
      throw error
    }
  }

  console.log('\n=== ENVIANDO PARA WEBHOOK ===')
  console.log('Contato:', phone)
  console.log('JSON:', JSON.stringify(body, null, 2))

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  })

  const responseText = await response.text()
  console.log('Resposta:', response.status, responseText)

  if (!response.ok) {
    throw new Error(`Erro no webhook: ${response.status} - ${responseText}`)
  }

  try {
    return JSON.parse(responseText)
  } catch {
    throw new Error('Resposta inválida do webhook')
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const campaignId = params.id

    // Buscar campanha
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        sector: true,
        contactList: {
          include: {
            contacts: true
          }
        }
      }
    })

    if (!campaign) {
      return NextResponse.json({ error: 'Campanha não encontrada' }, { status: 404 })
    }

    // Verificar se a campanha está ativa
    if (!campaign.isActive) {
      return NextResponse.json({ 
        error: 'Esta campanha está inativa. Ative a campanha antes de executá-la.' 
      }, { status: 400 })
    }

    if (campaign.type !== 'WHATSAPP') {
      return NextResponse.json({ error: 'Esta campanha não é do tipo WhatsApp' }, { status: 400 })
    }

    if (!campaign.contactList || campaign.contactList.contacts.length === 0) {
      return NextResponse.json({ error: 'Nenhum contato encontrado na lista' }, { status: 400 })
    }

    // Verificar se é uma campanha agendada
    if (campaign.scheduleType === 'AGENDADO_UNICO') {
      if (!campaign.scheduledDate) {
        return NextResponse.json({ 
          error: 'Campanha agendada sem data definida' 
        }, { status: 400 })
      }

      const scheduledDate = new Date(campaign.scheduledDate)

      // Verificar usando o fuso horário de São Paulo
      if (!isScheduledDateReached(scheduledDate)) {
        // Atualizar status para AGENDADA e retornar
        await prisma.campaign.update({
          where: { id: campaignId },
          data: { status: 'AGENDADA' }
        })

        return NextResponse.json({
          message: 'Campanha agendada com sucesso',
          scheduledDate: scheduledDate.toISOString(),
          note: 'A campanha será executada automaticamente na data/hora agendada (horário de São Paulo - GMT-3)'
        })
      }
      // Se a data já passou, continua com a execução imediata
    }

    // Atualizar status da campanha para EM_EXECUCAO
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

    // Executar disparos em background (não bloquear a resposta)
    processDispatches(
      campaignId,
      execution.id,
      campaign
    ).catch(error => {
      console.error('Erro ao processar disparos:', error)
    })

    return NextResponse.json({
      message: 'Campanha iniciada com sucesso',
      executionId: execution.id
    })

  } catch (error) {
    console.error('Erro ao executar campanha:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Erro ao executar campanha' 
    }, { status: 500 })
  }
}

// Função para processar os disparos em background
async function processDispatches(
  campaignId: string,
  executionId: string,
  campaign: any
) {
  console.log('\n=== INICIANDO PROCESSAMENTO DE DISPAROS ===')
  console.log('Campanha:', campaign.title)
  console.log('Mensagem:', campaign.whatsappMessage.substring(0, 100))
  console.log('Mídia:', campaign.whatsappMedia ? `${campaign.whatsappMedia.length} chars` : 'Nenhuma')
  
  const contacts = campaign.contactList.contacts
  const dispatchRate = campaign.dispatchRate || 1 // segundos entre cada envio
  const delayBetweenMessages = dispatchRate * 1000 // converter segundos para ms

  console.log('Total de contatos:', contacts.length)
  console.log('Taxa de disparo: 1 envio a cada', dispatchRate, 'segundo(s)')
  console.log('Delay entre mensagens:', delayBetweenMessages, 'ms')

  let successCount = 0
  let failureCount = 0

  for (let i = 0; i < contacts.length; i++) {
    const contact = contacts[i]
    console.log(`\n[${i + 1}/${contacts.length}] ${contact.name} - ${contact.phone}`)
    
    try {
      // Validar número de telefone
      if (!contact.phone) {
        console.error('Telefone não informado')
        failureCount++
        await createFailedDispatch(campaignId, contact.id, 'Número de telefone não informado')
        continue
      }

      // Formatar número (remover caracteres especiais)
      const phone = contact.phone.replace(/\D/g, '')
      console.log('Telefone formatado:', phone)

      // Validar se o telefone tem pelo menos 10 dígitos (DDD + número)
      if (phone.length < 10) {
        console.error('Telefone inválido (muito curto):', phone)
        failureCount++
        await createFailedDispatch(campaignId, contact.id, 'Número de telefone inválido')
        continue
      }

      // Processar variáveis na mensagem
      let message = campaign.whatsappMessage || ''
      
      // Substituir variáveis disponíveis
      if (contact.name) {
        message = message.replace(/\{\{nome\}\}/gi, contact.name)
        message = message.replace(/\{\{name\}\}/gi, contact.name)
      }
      
      if (contact.phone) {
        message = message.replace(/\{\{telefone\}\}/gi, contact.phone)
        message = message.replace(/\{\{phone\}\}/gi, contact.phone)
      }
      
      if (contact.email) {
        message = message.replace(/\{\{email\}\}/gi, contact.email)
      }
      
      // Campos customizados (metadata)
      if (contact.metadata && typeof contact.metadata === 'object') {
        for (const [key, value] of Object.entries(contact.metadata)) {
          const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'gi')
          message = message.replace(regex, String(value || ''))
        }
      }
      
      // Preparar dados do setor
      const sectorData = campaign.sector ? {
        name: campaign.sector.name,
        phone: campaign.sector.phone,
        token: campaign.sector.token
      } : null
      
      // Usar whatsappMedia (pode ser caminho S3 ou base64 antigo)
      const mediaPath = campaign.whatsappMedia || undefined
      
      console.log('📎 Mídia detectada:', mediaPath ? mediaPath.substring(0, 100) + '...' : 'NENHUMA')
      
      const result = await sendWhatsAppMessage(
        campaign.title,
        campaign.type,
        phone,
        message,
        sectorData,
        mediaPath
      )

      // Verificar o status da resposta
      // A resposta deve ter: { "contato": "...", "status": "true" ou "false" }
      const wasSuccessful = result.status === "true" || result.status === true

      if (wasSuccessful) {
        console.log('✓ Enviado com sucesso!')
        
        // Registrar sucesso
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
        console.log('✗ Falha no envio - status false')
        
        // Extrair mensagem de erro limpa
        const cleanErrorMessage = extractCleanErrorMessage(result)
        console.log('Mensagem de erro:', cleanErrorMessage)
        
        // Registrar falha
        await prisma.dispatch.create({
          data: {
            campaignId: campaignId,
            contactId: contact.id,
            status: 'FALHADA',
            sentAt: getNowInSaoPaulo(),
            errorMessage: cleanErrorMessage,
            externalId: result.contato || phone,
            metadata: result
          }
        })

        failureCount++
      }

      // Aguardar antes do próximo disparo
      if (i < contacts.length - 1) {
        console.log(`Aguardando ${delayBetweenMessages}ms antes do próximo disparo...`)
        await sleep(delayBetweenMessages)
      }

    } catch (error) {
      console.error(`✗ Erro ao enviar para ${contact.name}:`, error)
      failureCount++
      
      await createFailedDispatch(
        campaignId,
        contact.id,
        error instanceof Error ? error.message : 'Erro desconhecido'
      )
    }

    // Atualizar progresso da execução
    await prisma.campaignExecution.update({
      where: { id: executionId },
      data: {
        totalProcessed: successCount + failureCount,
        successCount: successCount,
        failureCount: failureCount
      }
    })
  }

  console.log('\n=== PROCESSAMENTO CONCLUÍDO ===')
  console.log('Total processado:', successCount + failureCount)
  console.log('Sucessos:', successCount)
  console.log('Falhas:', failureCount)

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
