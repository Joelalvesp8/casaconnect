
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { uploadFileToS3, generateS3SignedUrl } from '@/lib/s3-utils'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 401 }
      )
    }

    const formData = await request.formData()
    const type = formData.get('type') as string
    const sectorId = formData.get('sectorId') as string
    const contact = formData.get('contact') as string
    const message = formData.get('message') as string
    const file = formData.get('file') as File | null

    if (!type || !sectorId || !contact || !message) {
      return NextResponse.json(
        { error: 'Campos obrigatórios faltando' },
        { status: 400 }
      )
    }

    // Buscar informações do setor
    const sector = await prisma.sector.findUnique({
      where: { id: sectorId }
    })

    if (!sector) {
      return NextResponse.json(
        { error: 'Setor não encontrado' },
        { status: 404 }
      )
    }

    // Preparar título com data/hora
    const now = new Date()
    const dateTime = now.toLocaleString('pt-BR', { 
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).replace(',', '')
    const title = `Teste ${dateTime}`

    // Preparar dados do webhook no MESMO FORMATO DO SCHEDULER
    let webhookData: any

    if (type === 'whatsapp') {
      // Webhook URL fixo para WhatsApp
      const webhookUrl = 'https://autowebhook.3jmdsolutions.com/webhook/Rede_casa_mkt'
      
      // Formato base (igual ao scheduler)
      webhookData = {
        título_campanha: title,
        tipo_campanha: 'WHATSAPP',
        contato: contact.replace(/\D/g, ''), // Limpar formatação do telefone
        text: message,
        setor: sector.name,
        token: sector.token
      }

      // Processar arquivo se houver (usando a mesma lógica do scheduler)
      if (file && file.size > 0) {
        try {
          console.log('📎 Processando arquivo para upload...')
          
          const buffer = Buffer.from(await file.arrayBuffer())
          const fileName = `test_${Date.now()}_${file.name}`
          
          // Upload para S3
          const s3Key = await uploadFileToS3(buffer, fileName, file.type)
          console.log('✅ Arquivo enviado para S3:', s3Key)
          
          // Gerar URL assinada (válida por 24 horas)
          const signedUrl = await generateS3SignedUrl(s3Key, 86400)
          console.log('✅ URL assinada gerada')
          
          // Identificar tipo do arquivo
          let fileType = 'document'
          if (file.type.startsWith('image/')) {
            fileType = 'image'
          } else if (file.type === 'application/pdf') {
            fileType = 'document'
          } else if (file.type.includes('word')) {
            fileType = 'document'
          } else if (file.type.includes('sheet') || file.type.includes('excel')) {
            fileType = 'document'
          }
          
          // Adicionar campos de mídia (igual ao scheduler)
          webhookData.type = fileType
          webhookData.file = signedUrl
          webhookData.docName = file.name
          
          console.log('📎 Mídia adicionada:', {
            type: fileType,
            fileName: file.name,
            s3Key
          })
        } catch (error) {
          console.error('❌ Erro ao processar arquivo:', error)
          throw new Error('Falha ao processar arquivo')
        }
      }

      console.log('📤 Enviando teste WhatsApp:', JSON.stringify(webhookData, null, 2))

      // Enviar para o webhook
      const webhookResponse = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(webhookData)
      })

      const responseText = await webhookResponse.text()
      console.log('📥 Status:', webhookResponse.status)
      console.log('📥 Resposta:', responseText)

      if (!webhookResponse.ok) {
        throw new Error(`Webhook retornou erro: ${webhookResponse.status} - ${responseText}`)
      }

      let webhookResult
      try {
        webhookResult = JSON.parse(responseText)
      } catch {
        webhookResult = { raw: responseText }
      }

      console.log('✅ Resposta do webhook:', webhookResult)

      return NextResponse.json({
        success: true,
        message: 'Teste enviado com sucesso',
        webhookResponse: webhookResult,
        sentData: webhookData
      })

    } else {
      // Para email (mantém lógica original)
      const htmlMessage = message.split('\n').map(line => `<p>${line}</p>`).join('')
      
      webhookData = {
        title,
        sector: sector.name,
        sectorId: sector.id,
        email: contact,
        subject: title,
        message: htmlMessage,
        type: 'email'
      }

      // Processar arquivo para email
      if (file && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer())
        const fileName = `test_${Date.now()}_${file.name}`
        const s3Key = await uploadFileToS3(buffer, fileName, file.type)
        const signedUrl = await generateS3SignedUrl(s3Key)
        
        webhookData.attachment = {
          url: signedUrl,
          fileName: file.name
        }
      }

      // Enviar para o webhook de email
      const webhookUrl = process.env.WEBHOOK_URL || ''
      
      if (!webhookUrl) {
        return NextResponse.json(
          { error: 'Webhook de email não configurado' },
          { status: 500 }
        )
      }

      console.log('📤 Enviando teste para webhook:', JSON.stringify(webhookData, null, 2))

      const webhookResponse = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(webhookData)
      })

      if (!webhookResponse.ok) {
        const errorText = await webhookResponse.text()
        console.error('Erro do webhook:', errorText)
        throw new Error(`Webhook retornou erro: ${webhookResponse.status}`)
      }

      const webhookResult = await webhookResponse.json()
      console.log('✅ Resposta do webhook:', webhookResult)

      return NextResponse.json({
        success: true,
        message: 'Teste enviado com sucesso',
        webhookResponse: webhookResult,
        sentData: webhookData
      })
    }

  } catch (error) {
    console.error('Erro ao enviar teste:', error)
    return NextResponse.json(
      { 
        error: 'Erro ao enviar teste',
        details: error instanceof Error ? error.message : 'Erro desconhecido'
      },
      { status: 500 }
    )
  }
}
