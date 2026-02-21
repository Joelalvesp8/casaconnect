
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { generateS3SignedUrl, isS3Path } from '@/lib/s3-utils'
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

// Função para enviar carrossel via webhook
async function sendCarouselMessage(
  campaignTitle: string,
  phone: string,
  mainText: string,
  sector: { name: string; phone: string; token: string } | null,
  carouselCards: any[]
) {
  const webhookUrl = 'https://autowebhook.3jmdsolutions.com/webhook/Rede_casa_mkt'
  
  // Processar cada card do carrossel para converter caminhos S3 em URLs assinadas
  const processedCards = await Promise.all(
    carouselCards.map(async (card) => {
      let imageUrl = card.image

      // Se a imagem é um caminho S3, gerar URL assinada
      if (imageUrl && isS3Path(imageUrl)) {
        try {
          console.log('📎 Gerando URL assinada para imagem:', imageUrl)
          imageUrl = await generateS3SignedUrl(imageUrl, 86400) // 24 horas
          console.log('✅ URL assinada gerada')
        } catch (error) {
          console.error('❌ Erro ao gerar URL assinada:', error)
          throw error
        }
      }

      return {
        text: card.text,
        image: imageUrl,
        buttons: card.buttons || []
      }
    })
  )

  // Montar o body do webhook conforme especificação
  const body: any = {
    título_campanha: campaignTitle,
    tipo_campanha: 'WHATSAPP_carrossel',
    contato: phone,
    text_principal: mainText,
    carousel: processedCards
  }
  
  // Adicionar dados do setor se disponível (obrigatório)
  if (sector) {
    body.setor = sector.name
    body.token = sector.token
  } else {
    // Não deve acontecer, mas garantir que sempre temos token
    console.error('⚠️ AVISO: Setor não encontrado, token não será incluído')
    body.token = ''
  }

  console.log('\n=== ENVIANDO CARROSSEL PARA WEBHOOK ===')
  console.log('Contato:', phone)
  console.log('Botões:', processedCards.length)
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

    const carouselId = params.id

    // Buscar carrossel (campanha do tipo CAROUSEL)
    const carousel = await prisma.campaign.findUnique({
      where: { id: carouselId },
      include: {
        sector: true,
        contactList: {
          include: {
            contacts: true
          }
        }
      }
    })

    if (!carousel) {
      return NextResponse.json({ error: 'Carrossel não encontrado' }, { status: 404 })
    }

    // Verificar se o carrossel está ativo
    if (!carousel.isActive) {
      return NextResponse.json({ 
        error: 'Este carrossel está inativo. Ative o carrossel antes de executá-lo.' 
      }, { status: 400 })
    }

    if (carousel.type !== 'CAROUSEL') {
      return NextResponse.json({ error: 'Esta campanha não é do tipo CAROUSEL' }, { status: 400 })
    }

    if (!carousel.contactList || carousel.contactList.contacts.length === 0) {
      return NextResponse.json({ error: 'Nenhum contato encontrado na lista' }, { status: 400 })
    }

    if (!carousel.carouselData) {
      return NextResponse.json({ error: 'Dados do carrossel não encontrados' }, { status: 400 })
    }

    // Verificar se é um carrossel agendado
    if (carousel.scheduleType === 'AGENDADO_UNICO') {
      if (!carousel.scheduledDate) {
        return NextResponse.json({ 
          error: 'Carrossel agendado sem data definida' 
        }, { status: 400 })
      }

      const scheduledDate = new Date(carousel.scheduledDate)

      if (!isScheduledDateReached(scheduledDate)) {
        // Atualizar status para AGENDADA e retornar
        await prisma.campaign.update({
          where: { id: carouselId },
          data: { status: 'AGENDADA' }
        })

        return NextResponse.json({
          message: 'Carrossel agendado com sucesso',
          scheduledDate: scheduledDate.toISOString(),
          note: 'O carrossel será executado automaticamente na data/hora agendada (horário de São Paulo - GMT-3)'
        })
      }
    }

    // Atualizar status do carrossel para EM_EXECUCAO
    await prisma.campaign.update({
      where: { id: carouselId },
      data: {
        status: 'EM_EXECUCAO',
        startedAt: getNowInSaoPaulo()
      }
    })

    // Criar registro de execução
    const execution = await prisma.campaignExecution.create({
      data: {
        campaignId: carouselId,
        status: 'EM_EXECUCAO',
        totalProcessed: 0,
        successCount: 0,
        failureCount: 0
      }
    })

    // Executar disparos em background
    processCarouselDispatches(
      carouselId,
      execution.id,
      carousel
    ).catch(error => {
      console.error('Erro ao processar disparos do carrossel:', error)
    })

    return NextResponse.json({
      message: 'Carrossel iniciado com sucesso',
      executionId: execution.id
    })

  } catch (error) {
    console.error('Erro ao executar carrossel:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Erro ao executar carrossel' 
    }, { status: 500 })
  }
}

// Função para processar os disparos do carrossel em background
async function processCarouselDispatches(
  carouselId: string,
  executionId: string,
  carousel: any
) {
  console.log('\n=== INICIANDO PROCESSAMENTO DE CARROSSEL ===')
  console.log('Carrossel:', carousel.title)
  console.log('Tipo:', 'BOTÃO')
  
  const contacts = carousel.contactList.contacts
  const carouselData = carousel.carouselData
  const dispatchRate = carousel.dispatchRate || 5 // 5 segundos entre cada envio (padrão para carrossel)
  const delayBetweenMessages = dispatchRate * 1000

  console.log('Total de contatos:', contacts.length)
  console.log('Total de botões:', carouselData.cards?.length || 0)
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
        await createFailedDispatch(carouselId, contact.id, 'Número de telefone não informado')
        continue
      }

      // Formatar número (remover caracteres especiais)
      const phone = contact.phone.replace(/\D/g, '')
      console.log('Telefone formatado:', phone)

      // Validar se o telefone tem pelo menos 10 dígitos
      if (phone.length < 10) {
        console.error('Telefone inválido (muito curto):', phone)
        failureCount++
        await createFailedDispatch(carouselId, contact.id, 'Número de telefone inválido')
        continue
      }

      // Processar variáveis no texto principal
      let mainText = carouselData.text || ''
      
      if (contact.name) {
        mainText = mainText.replace(/\{\{nome\}\}/gi, contact.name)
        mainText = mainText.replace(/\{\{name\}\}/gi, contact.name)
      }
      
      if (contact.phone) {
        mainText = mainText.replace(/\{\{telefone\}\}/gi, contact.phone)
        mainText = mainText.replace(/\{\{phone\}\}/gi, contact.phone)
      }
      
      if (contact.email) {
        mainText = mainText.replace(/\{\{email\}\}/gi, contact.email)
      }
      
      // Campos customizados (metadata)
      if (contact.metadata && typeof contact.metadata === 'object') {
        for (const [key, value] of Object.entries(contact.metadata)) {
          const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'gi')
          mainText = mainText.replace(regex, String(value || ''))
        }
      }

      // Processar variáveis nos textos dos cards também
      const processedCards = (carouselData.cards || []).map((card: any) => {
        let cardText = card.text || ''
        
        if (contact.name) {
          cardText = cardText.replace(/\{\{nome\}\}/gi, contact.name)
          cardText = cardText.replace(/\{\{name\}\}/gi, contact.name)
        }
        
        if (contact.metadata && typeof contact.metadata === 'object') {
          for (const [key, value] of Object.entries(contact.metadata)) {
            const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'gi')
            cardText = cardText.replace(regex, String(value || ''))
          }
        }

        return {
          text: cardText,
          image: card.image,
          buttons: card.buttons || []
        }
      })
      
      // Preparar dados do setor
      const sectorData = carousel.sector ? {
        name: carousel.sector.name,
        phone: carousel.sector.phone,
        token: carousel.sector.token
      } : null
      
      const result = await sendCarouselMessage(
        carousel.title,
        phone,
        mainText,
        sectorData,
        processedCards
      )

      // Verificar o status da resposta
      const wasSuccessful = result.status === "true" || result.status === true

      if (wasSuccessful) {
        console.log('✓ Carrossel enviado com sucesso!')
        
        await prisma.dispatch.create({
          data: {
            campaignId: carouselId,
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
        
        await prisma.dispatch.create({
          data: {
            campaignId: carouselId,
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
      console.error(`✗ Erro ao enviar carrossel para ${contact.name}:`, error)
      failureCount++
      
      await createFailedDispatch(
        carouselId,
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

  console.log('\n=== PROCESSAMENTO DE CARROSSEL CONCLUÍDO ===')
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

  // Atualizar carrossel
  const successRate = contacts.length > 0 ? (successCount / contacts.length) * 100 : 0

  await prisma.campaign.update({
    where: { id: carouselId },
    data: {
      status: 'CONCLUIDA',
      completedAt: getNowInSaoPaulo(),
      sentCount: successCount,
      failedCount: failureCount,
      successRate: successRate
    }
  })
}

async function createFailedDispatch(carouselId: string, contactId: string, errorMessage: string) {
  await prisma.dispatch.create({
    data: {
      campaignId: carouselId,
      contactId: contactId,
      status: 'FALHADA',
      errorMessage: errorMessage
    }
  })
}
