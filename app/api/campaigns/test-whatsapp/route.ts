

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const body = await req.json()
    const { phone, message, imageUrl } = body

    if (!phone || !message) {
      return NextResponse.json({ 
        error: 'Telefone e mensagem são obrigatórios' 
      }, { status: 400 })
    }

    // Formatar número (remover caracteres especiais)
    const phoneFormatted = phone.replace(/\D/g, '')

    console.log('=== TESTE DE ENVIO WHATSAPP ===')
    console.log('Telefone original:', phone)
    console.log('Telefone formatado:', phoneFormatted)
    console.log('Mensagem:', message)
    console.log('Tem imagem:', !!imageUrl)

    // Endpoint fixo do webhook 3JM Solutions
    const webhookUrl = 'https://autowebhook.3jmdsolutions.com/webhook/Rede_casa_mkt'

    const requestBody = {
      titulo_campanha: "Teste Manual",
      tipo_campanha: "WHATSAPP",
      contato: phoneFormatted,
      mensagem_wp: message,
      media: imageUrl || ""
    }

    console.log('URL:', webhookUrl)
    console.log('Body da requisição:', JSON.stringify(requestBody, null, 2))

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    })

    const responseText = await response.text()
    
    console.log('=== RESPOSTA DO WEBHOOK ===')
    console.log('Status:', response.status)
    console.log('Body:', responseText)

    if (!response.ok) {
      return NextResponse.json({ 
        error: `Erro ao enviar mensagem (${response.status})`,
        details: responseText,
        request: {
          url: webhookUrl,
          phone: phoneFormatted,
          hasImage: !!imageUrl
        }
      }, { status: 500 })
    }

    let responseData
    try {
      responseData = JSON.parse(responseText)
    } catch {
      responseData = { raw: responseText }
    }

    // Verificar status da resposta
    const wasSuccessful = responseData.status === "true" || responseData.status === true

    return NextResponse.json({
      success: wasSuccessful,
      message: wasSuccessful ? 'Mensagem enviada com sucesso!' : 'Falha no envio',
      response: responseData,
      request: {
        url: webhookUrl,
        phone: phoneFormatted,
        hasImage: !!imageUrl
      }
    })

  } catch (error) {
    console.error('Erro ao testar envio:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Erro ao testar envio',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 })
  }
}
