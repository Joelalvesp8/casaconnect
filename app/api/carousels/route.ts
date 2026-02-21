
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/db'
import { authOptions } from '@/lib/auth'

// GET /api/carousels - Listar todos os carrosséis
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const carousels = await prisma.campaign.findMany({
      where: {
        type: 'CAROUSEL'
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        sector: {
          select: {
            id: true,
            name: true
          }
        },
        contactList: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json({ carousels })
  } catch (error) {
    console.error('Erro ao buscar carrosséis:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar carrosséis' },
      { status: 500 }
    )
  }
}

// POST /api/carousels - Criar novo carrossel
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const {
      title,
      publicoAlvo,
      description,
      sectorId,
      contactListId,
      carouselData,
      scheduledDate,
      scheduleType,
      recurrencePattern,
      recurrenceInterval,
      isActive
    } = body

    console.log('🎨 Criando novo carrossel:', {
      title,
      sectorId,
      contactListId,
      scheduleType,
      recurrencePattern,
      recurrenceInterval
    })

    // Validar dados obrigatórios
    if (!title || !sectorId || !contactListId || !carouselData) {
      return NextResponse.json(
        { error: 'Campos obrigatórios faltando' },
        { status: 400 }
      )
    }

    // Validar estrutura do carouselData
    if (!carouselData.text || !Array.isArray(carouselData.cards) || carouselData.cards.length === 0) {
      return NextResponse.json(
        { error: 'Dados do carrossel inválidos' },
        { status: 400 }
      )
    }

    // Buscar a lista de contatos para obter o total
    const contactList = await prisma.contactList.findUnique({
      where: { id: contactListId },
      include: {
        _count: {
          select: { contacts: true }
        }
      }
    })

    if (!contactList) {
      return NextResponse.json(
        { error: 'Lista de contatos não encontrada' },
        { status: 404 }
      )
    }

    // Determinar status baseado no tipo de agendamento
    let status: 'RASCUNHO' | 'AGENDADA' = 'RASCUNHO'
    if (scheduleType === 'IMEDIATO') {
      status = 'AGENDADA' // Será executada imediatamente
    } else if (scheduleType === 'AGENDADO_UNICO' && scheduledDate) {
      status = 'AGENDADA'
    } else if (scheduleType === 'RECORRENTE') {
      status = 'AGENDADA'
    }

    // Montar recurrenceConfig se for recorrente
    const recurrenceConfig = (scheduleType === 'RECORRENTE' && recurrencePattern && recurrenceInterval)
      ? {
          pattern: recurrencePattern,
          interval: parseInt(recurrenceInterval)
        }
      : undefined

    // Criar o carrossel
    const carousel = await prisma.campaign.create({
      data: {
        title,
        publicoAlvo: publicoAlvo || '',
        description,
        type: 'CAROUSEL',
        status,
        isActive: isActive ?? (scheduleType !== 'IMEDIATO'),
        createdById: session.user.id,
        sectorId,
        contactListId,
        carouselData,
        scheduleType: scheduleType || 'IMEDIATO',
        scheduledDate: scheduledDate ? new Date(scheduledDate) : null,
        ...(recurrenceConfig && { recurrenceConfig }),
        totalContacts: contactList._count.contacts,
        pendingCount: contactList._count.contacts
      },
      include: {
        sector: true,
        contactList: true
      }
    })

    console.log('✅ Carrossel criado com sucesso:', carousel.id)

    return NextResponse.json({ carousel }, { status: 201 })
  } catch (error) {
    console.error('❌ Erro ao criar carrossel:', error)
    return NextResponse.json(
      { error: 'Erro ao criar carrossel' },
      { status: 500 }
    )
  }
}
