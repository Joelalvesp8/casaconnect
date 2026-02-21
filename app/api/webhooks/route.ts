
/**
 * API para gerenciar endpoints de webhook
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { hasPermission } from '@/lib/permissions'
import { UserRole } from '@prisma/client'

export const dynamic = 'force-dynamic'

// Listar webhooks
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    // Verificar permissão (apenas diretores e coordenadores)
    if (!hasPermission(session.user.role as UserRole, 'create_campaign')) {
      return NextResponse.json({ error: 'Sem permissão' }, { status: 403 })
    }

    const webhooks = await prisma.webhookEndpoint.findMany({
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ webhooks })
  } catch (error) {
    console.error('Erro ao listar webhooks:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

// Criar webhook
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    // Verificar permissão
    if (!hasPermission(session.user.role as UserRole, 'create_campaign')) {
      return NextResponse.json({ error: 'Sem permissão' }, { status: 403 })
    }

    const { name, url, events, authHeader } = await request.json()

    if (!name || !url || !events) {
      return NextResponse.json(
        { error: 'Campos obrigatórios: name, url, events' },
        { status: 400 }
      )
    }

    // Validar URL
    try {
      new URL(url)
    } catch {
      return NextResponse.json(
        { error: 'URL inválida' },
        { status: 400 }
      )
    }

    const webhook = await prisma.webhookEndpoint.create({
      data: {
        name,
        url,
        events,
        authHeader
      }
    })

    return NextResponse.json({ webhook })
  } catch (error) {
    console.error('Erro ao criar webhook:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
