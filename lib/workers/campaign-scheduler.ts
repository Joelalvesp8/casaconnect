
import { prisma } from '@/lib/db'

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

// Worker que verifica e executa campanhas agendadas automaticamente
class CampaignScheduler {
  private intervalId: NodeJS.Timeout | null = null
  private isRunning = false
  
  // Intervalo de verificação: 1 minuto
  private readonly CHECK_INTERVAL = 60 * 1000 // 60 segundos

  start() {
    if (this.intervalId) {
      console.log('[SCHEDULER] Já está em execução')
      return
    }

    console.log('[SCHEDULER] ✅ Iniciado - Verificando campanhas a cada 1 minuto')
    
    // Executar imediatamente
    this.checkAndExecuteCampaigns()
    
    // E depois a cada minuto
    this.intervalId = setInterval(() => {
      this.checkAndExecuteCampaigns()
    }, this.CHECK_INTERVAL)
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
      console.log('[SCHEDULER] ⏹️ Parado')
    }
  }

  private async checkAndExecuteCampaigns() {
    if (this.isRunning) {
      console.log('[SCHEDULER] ⏭️ Pulando verificação - execução anterior ainda em andamento')
      return
    }

    try {
      this.isRunning = true
      const now = new Date()
      
      console.log(`[SCHEDULER] 🔍 Verificando campanhas agendadas em ${now.toLocaleString('pt-BR')}`)

      // Buscar campanhas agendadas que devem ser executadas (incluindo recorrentes)
      const campaigns = await prisma.campaign.findMany({
        where: {
          isActive: true,
          status: 'AGENDADA',
          scheduleType: {
            in: ['AGENDADO_UNICO', 'RECORRENTE']
          },
          scheduledDate: {
            lte: now // Data agendada menor ou igual ao horário atual
          }
        },
        include: {
          sector: true,
          contactList: {
            include: {
              contacts: {
                where: {
                  isValid: true
                }
              }
            }
          }
        }
      })

      if (campaigns.length === 0) {
        console.log('[SCHEDULER] ℹ️ Nenhuma campanha agendada para executar')
        return
      }

      console.log(`[SCHEDULER] 📬 Encontradas ${campaigns.length} campanha(s) para executar`)

      for (const campaign of campaigns) {
        try {
          console.log(`[SCHEDULER] ▶️ Executando: "${campaign.title}" (${campaign.id})`)
          
          if (campaign.type === 'WHATSAPP') {
            await this.executeWhatsAppCampaign(campaign)
          } else if (campaign.type === 'EMAIL') {
            console.log('[SCHEDULER] ⚠️ Campanha de EMAIL ainda não implementada')
          } else if (campaign.type === 'CAROUSEL') {
            await this.executeCarouselCampaign(campaign)
          }
          
          console.log(`[SCHEDULER] ✅ Campanha "${campaign.title}" concluída`)
        } catch (error) {
          console.error(`[SCHEDULER] ❌ Erro ao executar campanha ${campaign.id}:`, error)
          
          // Marcar como cancelada em caso de erro
          await prisma.campaign.update({
            where: { id: campaign.id },
            data: { status: 'CANCELADA' }
          })
        }
      }
    } catch (error) {
      console.error('[SCHEDULER] ❌ Erro geral:', error)
    } finally {
      this.isRunning = false
    }
  }

  private async executeWhatsAppCampaign(campaign: any) {
    const { id: campaignId, contactList } = campaign

    if (!contactList || contactList.contacts.length === 0) {
      throw new Error('Nenhum contato válido encontrado na lista')
    }

    // Atualizar status para EM_EXECUCAO
    await prisma.campaign.update({
      where: { id: campaignId },
      data: {
        status: 'EM_EXECUCAO',
        startedAt: new Date()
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

    // Processar disparos
    await this.processWhatsAppDispatches(campaignId, execution.id, campaign)
  }

  private async processWhatsAppDispatches(
    campaignId: string,
    executionId: string,
    campaign: any
  ) {
    const contacts = campaign.contactList.contacts
    
    console.log(`[SCHEDULER] 📤 Enviando para ${contacts.length} contatos`)
    console.log(`[SCHEDULER] ⏱️ Intervalo randômico: 5 a 10 segundos entre disparos`)

    let successCount = 0
    let failureCount = 0

    for (let i = 0; i < contacts.length; i++) {
      const contact = contacts[i]
      console.log(`\n[SCHEDULER] [${i + 1}/${contacts.length}] Processando: ${contact.name}`)

      try {
        // Validar telefone
        if (!contact.phone) {
          console.error('[SCHEDULER] ❌ Telefone não informado')
          failureCount++
          await this.createFailedDispatch(campaignId, contact.id, 'Telefone não informado')
          continue
        }

        const phone = contact.phone.replace(/\D/g, '')

        if (phone.length < 10) {
          console.error('[SCHEDULER] ❌ Telefone inválido:', phone)
          failureCount++
          await this.createFailedDispatch(campaignId, contact.id, 'Telefone inválido')
          continue
        }

        // Processar variáveis na mensagem
        let message = campaign.whatsappMessage || ''
        
        console.log('[SCHEDULER] 📝 Mensagem original:', message.substring(0, 100))
        
        // Substituir variáveis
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
        
        // Campos customizados
        if (contact.metadata && typeof contact.metadata === 'object') {
          for (const [key, value] of Object.entries(contact.metadata)) {
            const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'gi')
            message = message.replace(regex, String(value || ''))
          }
        }

        console.log('[SCHEDULER] 📝 Mensagem processada:', message.substring(0, 100))

        // Enviar mensagem e aguardar resposta
        console.log('[SCHEDULER] 📤 Enviando para webhook...')
        
        // Usar whatsappMedia (pode ser caminho S3 ou base64 antigo)
        const mediaPath = campaign.whatsappMedia || undefined
        console.log('[SCHEDULER] 📎 Mídia detectada:', mediaPath ? mediaPath.substring(0, 100) + '...' : 'NENHUMA')
        
        const result = await this.sendWhatsAppMessage(
          campaign.title,
          campaign.type,
          phone,
          message,
          mediaPath,
          campaign.sector
        )

        console.log('[SCHEDULER] 📥 Resposta do webhook:', result)

        // Considerar sucesso se:
        // 1. status === "true" ou true
        // 2. message === "Workflow was started"
        const wasSuccessful = result.status === "true" || result.status === true || result.message === "Workflow was started"

        if (wasSuccessful) {
          console.log('[SCHEDULER] ✅ Enviado com sucesso')
          
          await prisma.dispatch.create({
            data: {
              campaignId: campaignId,
              contactId: contact.id,
              status: 'ENVIADO',
              sentAt: new Date(),
              deliveredAt: new Date(),
              externalId: result.contato || phone,
              metadata: result
            }
          })
          successCount++
        } else {
          console.log('[SCHEDULER] ❌ Falha no envio - status false')
          
          // Extrair mensagem de erro limpa
          const cleanErrorMessage = extractCleanErrorMessage(result)
          console.log('[SCHEDULER] Mensagem de erro:', cleanErrorMessage)
          
          await prisma.dispatch.create({
            data: {
              campaignId: campaignId,
              contactId: contact.id,
              status: 'FALHADA',
              sentAt: new Date(),
              errorMessage: cleanErrorMessage,
              externalId: result.contato || phone,
              metadata: result
            }
          })
          failureCount++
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

        // Aguardar intervalo randômico entre 5 e 10 segundos (exceto no último)
        if (i < contacts.length - 1) {
          // Gerar intervalo aleatório entre 5000ms (5s) e 10000ms (10s)
          const randomDelay = Math.floor(Math.random() * (10000 - 5000 + 1)) + 5000
          console.log(`[SCHEDULER] ⏳ Aguardando ${randomDelay}ms (${(randomDelay/1000).toFixed(1)}s) antes do próximo...`)
          await new Promise(resolve => setTimeout(resolve, randomDelay))
        }

      } catch (error) {
        console.error('[SCHEDULER] ❌ Erro ao processar contato:', error)
        failureCount++
        
        await this.createFailedDispatch(
          campaignId,
          contact.id,
          error instanceof Error ? error.message : 'Erro desconhecido'
        )

        // Atualizar progresso mesmo em caso de erro
        await prisma.campaignExecution.update({
          where: { id: executionId },
          data: {
            totalProcessed: successCount + failureCount,
            successCount: successCount,
            failureCount: failureCount
          }
        })
      }
    }

    console.log(`\n[SCHEDULER] 📊 Resultado final: ${successCount} sucesso, ${failureCount} falhas`)

    // Finalizar execução
    await prisma.campaignExecution.update({
      where: { id: executionId },
      data: {
        status: 'CONCLUIDA',
        completedAt: new Date(),
        totalProcessed: successCount + failureCount,
        successCount: successCount,
        failureCount: failureCount
      }
    })

    // Atualizar campanha
    const successRate = contacts.length > 0 ? (successCount / contacts.length) * 100 : 0

    // Verificar se é campanha recorrente
    if (campaign.scheduleType === 'RECORRENTE' && campaign.recurrenceConfig) {
      const nextScheduledDate = this.calculateNextScheduledDate(campaign.scheduledDate, campaign.recurrenceConfig)
      
      if (nextScheduledDate) {
        console.log(`[SCHEDULER] 🔄 Campanha recorrente: próxima execução em ${nextScheduledDate.toLocaleString('pt-BR')}`)
        
        // Agendar próxima execução
        await prisma.campaign.update({
          where: { id: campaignId },
          data: {
            status: 'AGENDADA',
            scheduledDate: nextScheduledDate,
            completedAt: new Date(),
            sentCount: successCount,
            failedCount: failureCount,
            successRate: successRate
          }
        })
      } else {
        console.log(`[SCHEDULER] 🔚 Campanha recorrente finalizada - sem próxima data`)
        
        await prisma.campaign.update({
          where: { id: campaignId },
          data: {
            status: 'CONCLUIDA',
            completedAt: new Date(),
            sentCount: successCount,
            failedCount: failureCount,
            successRate: successRate
          }
        })
      }
    } else {
      // Campanha única - marcar como concluída
      await prisma.campaign.update({
        where: { id: campaignId },
        data: {
          status: 'CONCLUIDA',
          completedAt: new Date(),
          sentCount: successCount,
          failedCount: failureCount,
          successRate: successRate
        }
      })
    }
  }

  private async executeCarouselCampaign(campaign: any) {
    const { id: campaignId, contactList, carouselData } = campaign

    if (!contactList || contactList.contacts.length === 0) {
      throw new Error('Nenhum contato válido encontrado na lista')
    }

    if (!carouselData || !carouselData.cards || carouselData.cards.length === 0) {
      throw new Error('Dados do carrossel inválidos ou vazios')
    }

    // Atualizar status para EM_EXECUCAO
    await prisma.campaign.update({
      where: { id: campaignId },
      data: {
        status: 'EM_EXECUCAO',
        startedAt: new Date()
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

    // Processar disparos
    await this.processCarouselDispatches(campaignId, execution.id, campaign)
  }

  private async processCarouselDispatches(
    campaignId: string,
    executionId: string,
    campaign: any
  ) {
    const contacts = campaign.contactList.contacts
    const { carouselData } = campaign
    
    console.log(`[SCHEDULER] 🎠 Enviando carrossel para ${contacts.length} contatos`)
    console.log(`[SCHEDULER] ⏱️ Intervalo randômico: 5 a 10 segundos entre disparos`)

    let successCount = 0
    let failureCount = 0

    for (let i = 0; i < contacts.length; i++) {
      const contact = contacts[i]
      console.log(`\n[SCHEDULER] [${i + 1}/${contacts.length}] Processando: ${contact.name}`)

      try {
        // Validar telefone
        if (!contact.phone) {
          console.error('[SCHEDULER] ❌ Telefone não informado')
          failureCount++
          await this.createFailedDispatch(campaignId, contact.id, 'Telefone não informado')
          continue
        }

        const phone = contact.phone.replace(/\D/g, '')

        if (phone.length < 10) {
          console.error('[SCHEDULER] ❌ Telefone inválido:', phone)
          failureCount++
          await this.createFailedDispatch(campaignId, contact.id, 'Telefone inválido')
          continue
        }

        // Processar variáveis no texto principal
        let mainText = carouselData.text || ''
        mainText = this.replaceVariables(mainText, contact)

        // Processar cartões (incluindo gerar URLs assinadas para imagens S3)
        const { generateS3SignedUrl, isS3Path } = require('@/lib/s3-utils')
        
        const processedCards = await Promise.all(
          carouselData.cards.map(async (card: any) => {
            let imageUrl = card.image

            // Se a imagem é um caminho S3, gerar URL assinada
            if (imageUrl && isS3Path(imageUrl)) {
              try {
                console.log('[SCHEDULER] 📎 Gerando URL assinada para imagem do card:', imageUrl)
                imageUrl = await generateS3SignedUrl(imageUrl, 86400) // 24 horas
                console.log('[SCHEDULER] ✅ URL assinada gerada')
              } catch (error) {
                console.error('[SCHEDULER] ❌ Erro ao gerar URL assinada:', error)
                // Se falhar, mantém a URL original
              }
            }

            return {
              text: this.replaceVariables(card.text, contact),
              image: imageUrl,
              buttons: card.buttons
            }
          })
        )

        console.log('[SCHEDULER] 📤 Enviando carrossel para webhook...')
        
        const result = await this.sendCarouselMessage(
          campaign.title,
          phone,
          mainText,
          processedCards,
          campaign.sector
        )

        console.log('[SCHEDULER] 📥 Resposta do webhook:', result)

        const wasSuccessful = result.status === "true" || result.status === true || result.message === "Workflow was started"

        if (wasSuccessful) {
          console.log('[SCHEDULER] ✅ Carrossel enviado com sucesso')
          
          await prisma.dispatch.create({
            data: {
              campaignId: campaignId,
              contactId: contact.id,
              status: 'ENVIADO',
              sentAt: new Date(),
              deliveredAt: new Date(),
              externalId: result.contato || phone,
              metadata: result
            }
          })
          successCount++
        } else {
          console.log('[SCHEDULER] ❌ Falha no envio - status false')
          
          // Extrair mensagem de erro limpa
          const cleanErrorMessage = extractCleanErrorMessage(result)
          console.log('[SCHEDULER] Mensagem de erro:', cleanErrorMessage)
          
          await prisma.dispatch.create({
            data: {
              campaignId: campaignId,
              contactId: contact.id,
              status: 'FALHADA',
              sentAt: new Date(),
              errorMessage: cleanErrorMessage,
              externalId: result.contato || phone,
              metadata: result
            }
          })
          failureCount++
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

        // Aguardar intervalo randômico entre 5 e 10 segundos (exceto no último)
        if (i < contacts.length - 1) {
          const randomDelay = Math.floor(Math.random() * (10000 - 5000 + 1)) + 5000
          console.log(`[SCHEDULER] ⏳ Aguardando ${randomDelay}ms (${(randomDelay/1000).toFixed(1)}s) antes do próximo...`)
          await new Promise(resolve => setTimeout(resolve, randomDelay))
        }

      } catch (error) {
        console.error('[SCHEDULER] ❌ Erro ao processar contato:', error)
        failureCount++
        
        await this.createFailedDispatch(
          campaignId,
          contact.id,
          error instanceof Error ? error.message : 'Erro desconhecido'
        )

        await prisma.campaignExecution.update({
          where: { id: executionId },
          data: {
            totalProcessed: successCount + failureCount,
            successCount: successCount,
            failureCount: failureCount
          }
        })
      }
    }

    console.log(`\n[SCHEDULER] 📊 Resultado final: ${successCount} sucesso, ${failureCount} falhas`)

    // Finalizar execução
    await prisma.campaignExecution.update({
      where: { id: executionId },
      data: {
        status: 'CONCLUIDA',
        completedAt: new Date(),
        totalProcessed: successCount + failureCount,
        successCount: successCount,
        failureCount: failureCount
      }
    })

    // Atualizar campanha
    const successRate = contacts.length > 0 ? (successCount / contacts.length) * 100 : 0

    if (campaign.scheduleType === 'RECORRENTE' && campaign.recurrenceConfig) {
      const nextScheduledDate = this.calculateNextScheduledDate(campaign.scheduledDate, campaign.recurrenceConfig)
      
      if (nextScheduledDate) {
        console.log(`[SCHEDULER] 🔄 Campanha recorrente: próxima execução em ${nextScheduledDate.toLocaleString('pt-BR')}`)
        
        await prisma.campaign.update({
          where: { id: campaignId },
          data: {
            status: 'AGENDADA',
            scheduledDate: nextScheduledDate,
            completedAt: new Date(),
            sentCount: successCount,
            failedCount: failureCount,
            successRate: successRate
          }
        })
      } else {
        console.log(`[SCHEDULER] 🔚 Campanha recorrente finalizada - sem próxima data`)
        
        await prisma.campaign.update({
          where: { id: campaignId },
          data: {
            status: 'CONCLUIDA',
            completedAt: new Date(),
            sentCount: successCount,
            failedCount: failureCount,
            successRate: successRate
          }
        })
      }
    } else {
      await prisma.campaign.update({
        where: { id: campaignId },
        data: {
          status: 'CONCLUIDA',
          completedAt: new Date(),
          sentCount: successCount,
          failedCount: failureCount,
          successRate: successRate
        }
      })
    }
  }

  private replaceVariables(text: string, contact: any): string {
    let result = text

    // Substituir variáveis padrão
    if (contact.name) {
      result = result.replace(/\{\{nome\}\}/gi, contact.name)
      result = result.replace(/\{\{name\}\}/gi, contact.name)
    }
    
    if (contact.phone) {
      result = result.replace(/\{\{telefone\}\}/gi, contact.phone)
      result = result.replace(/\{\{phone\}\}/gi, contact.phone)
    }
    
    if (contact.email) {
      result = result.replace(/\{\{email\}\}/gi, contact.email)
    }
    
    // Campos customizados
    if (contact.metadata && typeof contact.metadata === 'object') {
      for (const [key, value] of Object.entries(contact.metadata)) {
        const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'gi')
        result = result.replace(regex, String(value || ''))
      }
    }

    return result
  }

  private async sendCarouselMessage(
    campaignTitle: string,
    phone: string,
    mainText: string,
    cards: Array<{ text: string; image: string; buttons: Array<any> }>,
    sector?: any
  ) {
    const webhookUrl = 'https://autowebhook.3jmdsolutions.com/webhook/Rede_casa_mkt'
    
    const body = {
      título_campanha: campaignTitle,
      tipo_campanha: 'WHATSAPP_carrossel',
      contato: phone,
      setor: sector?.name || "",
      token: sector?.token || "",
      number: phone,
      text: mainText,
      carousel: cards,
      delay: 0,
      readchat: true
    }
    
    console.log('[SCHEDULER] 📤 JSON do carrossel enviado:', JSON.stringify(body, null, 2))

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    })

    const responseText = await response.text()
    console.log('[SCHEDULER] 📥 Status:', response.status)
    console.log('[SCHEDULER] 📥 Resposta:', responseText)

    if (!response.ok) {
      throw new Error(`Erro ao enviar: ${response.status} - ${responseText}`)
    }

    try {
      return JSON.parse(responseText)
    } catch {
      throw new Error('Resposta inválida do webhook')
    }
  }

  private calculateNextScheduledDate(currentDate: Date, recurrenceConfig: any): Date | null {
    const { frequency, daysOfWeek, dayOfMonth, endDate } = recurrenceConfig
    const current = new Date(currentDate)
    let nextDate: Date

    switch (frequency) {
      case 'DIARIO':
        // Adiciona 1 dia
        nextDate = new Date(current)
        nextDate.setDate(nextDate.getDate() + 1)
        break

      case 'SEMANAL':
        // Encontra o próximo dia da semana configurado
        if (!daysOfWeek || daysOfWeek.length === 0) {
          return null
        }

        nextDate = new Date(current)
        nextDate.setDate(nextDate.getDate() + 1)

        // Procura o próximo dia da semana válido (máximo 7 dias)
        let found = false
        for (let i = 0; i < 7; i++) {
          if (daysOfWeek.includes(nextDate.getDay())) {
            found = true
            break
          }
          nextDate.setDate(nextDate.getDate() + 1)
        }

        if (!found) {
          return null
        }
        break

      case 'MENSAL':
        // Próximo mês no mesmo dia
        nextDate = new Date(current)
        nextDate.setMonth(nextDate.getMonth() + 1)
        
        if (dayOfMonth) {
          nextDate.setDate(dayOfMonth)
        }
        break

      default:
        return null
    }

    // Verificar se excedeu a data final
    if (endDate) {
      const endDateTime = new Date(endDate)
      endDateTime.setHours(23, 59, 59, 999) // Fim do dia
      
      if (nextDate > endDateTime) {
        console.log('[SCHEDULER] 🔚 Data final da recorrência alcançada')
        return null
      }
    }

    return nextDate
  }

  private async sendWhatsAppMessage(
    campaignTitle: string,
    campaignType: string,
    phone: string,
    message: string,
    mediaPath?: string,
    sector?: any
  ) {
    const webhookUrl = 'https://autowebhook.3jmdsolutions.com/webhook/Rede_casa_mkt'
    
    // Import das funções S3
    const { generateS3SignedUrl, isS3Path, extractFileNameFromS3Path, identifyFileType } = require('@/lib/s3-utils')
    
    // Função helper para detectar se é base64
    const isBase64Data = (str: string) => {
      return str && str.startsWith('data:')
    }
    
    // Determinar o tipo de campanha correto baseado na mídia
    let tipoCampanha = 'WHATSAPP_Texto' // Padrão: sem mídia
    
    // Se tiver mídia (S3 ou base64), será WHATSAPP_Mídia
    if (mediaPath && (isS3Path(mediaPath) || isBase64Data(mediaPath))) {
      tipoCampanha = 'WHATSAPP_Mídia'
    }
    
    // Montar o body base do webhook
    const body: any = {
      título_campanha: campaignTitle,
      tipo_campanha: tipoCampanha,
      contato: phone,
      text: message,
      setor: sector?.name || "",
      token: sector?.token || ""
    }
    
    // Processar mídia se fornecida
    if (mediaPath && (isS3Path(mediaPath) || isBase64Data(mediaPath))) {
      try {
        console.log('[SCHEDULER] 📎 Processando arquivo:', mediaPath.substring(0, 100) + '...')
        
        if (isS3Path(mediaPath)) {
          // Processar arquivo do S3
          console.log('[SCHEDULER] 📦 Arquivo S3 detectado')
          
          // Gerar URL assinada do S3 (válida por 24 horas)
          const signedUrl = await generateS3SignedUrl(mediaPath, 86400)
          
          // Extrair nome do arquivo
          const fileName = extractFileNameFromS3Path(mediaPath)
          
          // Identificar tipo do arquivo
          const fileType = identifyFileType(fileName)
          
          console.log('[SCHEDULER] ✅ Arquivo S3 processado:', {
            fileName,
            fileType,
            signedUrl: signedUrl.substring(0, 100) + '...'
          })
          
          // Adicionar campos de mídia ao body
          body.type = fileType
          body.file = signedUrl
          body.docName = fileName
          
        } else if (isBase64Data(mediaPath)) {
          // Processar arquivo base64 (campanhas antigas)
          console.log('[SCHEDULER] 📄 Arquivo Base64 detectado (campanha antiga)')
          
          // Extrair tipo do MIME type do base64
          const mimeMatch = mediaPath.match(/^data:([^;]+);/)
          const mimeType = mimeMatch ? mimeMatch[1] : 'application/octet-stream'
          
          // Mapear MIME type para tipo de arquivo
          let fileType = 'document'
          if (mimeType.startsWith('image/')) fileType = 'image'
          else if (mimeType.startsWith('video/')) fileType = 'video'
          else if (mimeType.startsWith('audio/')) fileType = 'audio'
          else if (mimeType === 'application/pdf') fileType = 'document'
          
          // Nome do arquivo genérico
          const extension = mimeType.split('/')[1] || 'bin'
          const fileName = `arquivo.${extension}`
          
          console.log('[SCHEDULER] ✅ Arquivo Base64 processado:', {
            fileName,
            fileType,
            mimeType,
            base64Length: mediaPath.length
          })
          
          // Adicionar campos de mídia ao body (base64 vai direto)
          body.type = fileType
          body.file = mediaPath
          body.docName = fileName
        }
        
      } catch (error) {
        console.error('[SCHEDULER] ❌ Erro ao processar arquivo:', error)
        throw error
      }
    }
    
    console.log('[SCHEDULER] 📤 JSON enviado:', JSON.stringify(body, null, 2))

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    })

    const responseText = await response.text()
    console.log('[SCHEDULER] 📥 Status:', response.status)
    console.log('[SCHEDULER] 📥 Resposta:', responseText)

    if (!response.ok) {
      throw new Error(`Erro ao enviar: ${response.status} - ${responseText}`)
    }

    try {
      return JSON.parse(responseText)
    } catch {
      throw new Error('Resposta inválida do webhook')
    }
  }

  private async createFailedDispatch(
    campaignId: string,
    contactId: string,
    errorMessage: string
  ) {
    await prisma.dispatch.create({
      data: {
        campaignId: campaignId,
        contactId: contactId,
        status: 'FALHADA',
        errorMessage: errorMessage
      }
    })
  }
}

// Instância única (singleton)
export const campaignScheduler = new CampaignScheduler()
