
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { UserRole } from '@prisma/client'
import { hasPermission } from '@/lib/permissions'
import bcrypt from 'bcryptjs'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    // Verificar permissão
    if (!hasPermission(session.user.role as UserRole, 'create_user')) {
      return NextResponse.json({ error: 'Sem permissão para criar usuários' }, { status: 403 })
    }

    const {
      name,
      email,
      password,
      phone,
      role,
      sectorId
    } = await request.json()

    // Validações básicas
    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Nome, email e senha são obrigatórios' },
        { status: 400 }
      )
    }

    // Verificar se email já existe
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'Email já está em uso' },
        { status: 400 }
      )
    }

    // Verificar se setor existe (se fornecido)
    if (sectorId) {
      const sector = await prisma.sector.findUnique({
        where: { id: sectorId }
      })

      if (!sector) {
        return NextResponse.json(
          { error: 'Setor não encontrado' },
          { status: 404 }
        )
      }
    }

    // Hash da senha
    const hashedPassword = await bcrypt.hash(password, 10)

    // Criar usuário
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        phone: phone || null,
        role: (role as UserRole) || 'AGENTE',
        sectorId: sectorId && sectorId !== '' ? sectorId : null,
        createdById: session.user?.id || null
      },
      include: {
        sector: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    // Criar log de auditoria
    if (session.user?.id) {
      await prisma.auditLog.create({
        data: {
          action: 'CREATE',
          resource: 'User',
          resourceId: user.id,
          userId: session.user.id,
          details: {
            name: user.name,
            email: user.email,
            role: user.role,
            sectorId: user.sectorId,
            timestamp: new Date().toISOString()
          }
        }
      })
    }

    return NextResponse.json({
      message: 'Usuário criado com sucesso',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        sector: user.sector
      }
    })

  } catch (error) {
    console.error('Erro ao criar usuário:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    // Verificar permissão
    if (!hasPermission(session.user.role as UserRole, 'view_users')) {
      return NextResponse.json({ error: 'Sem permissão para visualizar usuários' }, { status: 403 })
    }

    const users = await prisma.user.findMany({
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        sector: {
          select: {
            id: true,
            name: true
          }
        },
        _count: {
          select: {
            campaigns: true
          }
        }
      }
    })

    return NextResponse.json({ users })

  } catch (error) {
    console.error('Erro ao buscar usuários:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
