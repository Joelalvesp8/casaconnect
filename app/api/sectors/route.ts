
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

/**
 * GET /api/sectors - Lista setores baseado nas permissões do usuário
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    // Buscar dados do usuário
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { 
        role: true, 
        sectorId: true 
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 })
    }

    // Se for DIRETOR, listar todos os setores
    // Senão, listar apenas o setor do usuário
    const where = user.role === 'DIRETOR' 
      ? {} 
      : { id: user.sectorId || undefined }

    const sectors = await prisma.sector.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { campaigns: true }
        }
      }
    })

    return NextResponse.json({ sectors })
  } catch (error) {
    console.error('[API] Erro ao listar setores:', error)
    return NextResponse.json(
      { error: 'Erro ao listar setores' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/sectors - Cria um novo setor
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const { name, phone, token } = body

    // Validações
    if (!name || !phone || !token) {
      return NextResponse.json(
        { error: 'Nome, telefone e token são obrigatórios' },
        { status: 400 }
      )
    }

    // Verificar se já existe um setor com esse nome
    const existingSector = await prisma.sector.findUnique({
      where: { name }
    })

    if (existingSector) {
      return NextResponse.json(
        { error: 'Já existe um setor com este nome' },
        { status: 400 }
      )
    }

    // Criar setor
    const sector = await prisma.sector.create({
      data: {
        name,
        phone,
        token
      }
    })

    return NextResponse.json({ sector }, { status: 201 })
  } catch (error) {
    console.error('[API] Erro ao criar setor:', error)
    return NextResponse.json(
      { error: 'Erro ao criar setor' },
      { status: 500 }
    )
  }
}
