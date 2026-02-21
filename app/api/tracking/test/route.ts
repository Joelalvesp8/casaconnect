
/**
 * Endpoint para testar o sistema de rastreamento
 * Gera um email de teste com tracking pixel
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { generateEmailHTML } from '@/lib/email-template'
import { generateTrackingToken, buildTrackingPixelUrl } from '@/lib/email-tracking'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    // Gerar token de teste
    const testToken = generateTrackingToken()
    
    // Construir URL do tracking pixel
    const trackingPixelUrl = buildTrackingPixelUrl(testToken)
    
    // Gerar HTML de teste
    const htmlContent = generateEmailHTML({
      subject: 'Email de Teste - Sistema de Rastreamento',
      bodyText: `Olá {{nome}},

Este é um email de teste do sistema de rastreamento.

Variáveis disponíveis:
- Nome: {{nome}}
- Email: {{email}}
- Telefone: {{telefone}}
- Qualquer campo do CSV: {{nome_do_campo}}

O sistema irá substituir automaticamente essas variáveis com os dados de cada contato.

Atenciosamente,
Equipe MKTeasy`,
      imageUrl: 'https://placeholderimage.org/api/image/1200x630/3b82f6/ffffff?text=Placeholder%20Image%20Generator',
      senderName: 'MKTeasy - Teste',
      trackingPixelUrl,
      variables: {
        nome: 'João Silva',
        email: 'joao@example.com',
        telefone: '(11) 99999-9999'
      }
    })

    // Retornar HTML como preview
    return new NextResponse(htmlContent, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8'
      }
    })
  } catch (error) {
    console.error('Erro ao gerar email de teste:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
