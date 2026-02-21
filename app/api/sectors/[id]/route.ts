
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/db'

/**
 * GET /api/sectors/[id] - Busca um setor específico
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession()
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const sector = await prisma.sector.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: { campaigns: true }
        }
      }
    })

    if (!sector) {
      return NextResponse.json(
        { error: 'Setor não encontrado' },
        { status: 404 }
      )
    }

    return NextResponse.json({ sector })
  } catch (error) {
    console.error('[API] Erro ao buscar setor:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar setor' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/sectors/[id] - Atualiza um setor
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession()
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const { name, phone, token, isActive } = body

    // Verificar se o setor existe
    const existingSector = await prisma.sector.findUnique({
      where: { id: params.id }
    })

    if (!existingSector) {
      return NextResponse.json(
        { error: 'Setor não encontrado' },
        { status: 404 }
      )
    }

    // Se mudou o nome, verificar se não conflita
    if (name && name !== existingSector.name) {
      const duplicateName = await prisma.sector.findUnique({
        where: { name }
      })

      if (duplicateName) {
        return NextResponse.json(
          { error: 'Já existe um setor com este nome' },
          { status: 400 }
        )
      }
    }

    // Atualizar setor
    const sector = await prisma.sector.update({
      where: { id: params.id },
      data: {
        ...(name && { name }),
        ...(phone && { phone }),
        ...(token && { token }),
        ...(typeof isActive === 'boolean' && { isActive })
      }
    })

    return NextResponse.json({ sector })
  } catch (error) {
    console.error('[API] Erro ao atualizar setor:', error)
    return NextResponse.json(
      { error: 'Erro ao atualizar setor' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/sectors/[id] - Deleta um setor
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession()
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    // Verificar se existem campanhas associadas
    const campaignCount = await prisma.campaign.count({
      where: { sectorId: params.id }
    })

    if (campaignCount > 0) {
      return NextResponse.json(
        { error: `Não é possível deletar. Existem ${campaignCount} campanha(s) associada(s) a este setor.` },
        { status: 400 }
      )
    }

    // Deletar setor
    await prisma.sector.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[API] Erro ao deletar setor:', error)
    return NextResponse.json(
      { error: 'Erro ao deletar setor' },
      { status: 500 }
    )
  }
}
