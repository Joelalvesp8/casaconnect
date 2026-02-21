
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/db'
import { authOptions } from '@/lib/auth'

// GET /api/carousels/[id] - Buscar carrossel específico
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const carousel = await prisma.campaign.findUnique({
      where: {
        id: params.id,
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
        sector: true,
        contactList: {
          include: {
            contacts: true
          }
        }
      }
    })

    if (!carousel) {
      return NextResponse.json(
        { error: 'Carrossel não encontrado' },
        { status: 404 }
      )
    }

    return NextResponse.json({ carousel })
  } catch (error) {
    console.error('Erro ao buscar carrossel:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar carrossel' },
      { status: 500 }
    )
  }
}

// PATCH /api/carousels/[id] - Atualizar carrossel
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const body = await request.json()

    const carousel = await prisma.campaign.update({
      where: {
        id: params.id,
        type: 'CAROUSEL'
      },
      data: body
    })

    return NextResponse.json({ carousel })
  } catch (error) {
    console.error('Erro ao atualizar carrossel:', error)
    return NextResponse.json(
      { error: 'Erro ao atualizar carrossel' },
      { status: 500 }
    )
  }
}

// DELETE /api/carousels/[id] - Excluir carrossel
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    await prisma.campaign.delete({
      where: {
        id: params.id,
        type: 'CAROUSEL'
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Erro ao excluir carrossel:', error)
    return NextResponse.json(
      { error: 'Erro ao excluir carrossel' },
      { status: 500 }
    )
  }
}
