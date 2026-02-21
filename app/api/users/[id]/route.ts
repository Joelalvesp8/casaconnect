
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { UserRole } from '@prisma/client'
import { hasPermission } from '@/lib/permissions'
import bcrypt from 'bcryptjs'

export const dynamic = 'force-dynamic'

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    // Verificar permissão
    if (!hasPermission(session.user.role as UserRole, 'edit_user')) {
      return NextResponse.json({ error: 'Sem permissão' }, { status: 403 })
    }

    const { name, email, phone, role, sectorId, password } = await request.json()
    const userId = params.id

    // Verificar se usuário existe
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 })
    }

    // Verificar se email já está em uso por outro usuário
    if (email !== user.email) {
      const existingUser = await prisma.user.findUnique({
        where: { email }
      })

      if (existingUser) {
        return NextResponse.json(
          { error: 'Email já está em uso' },
          { status: 400 }
        )
      }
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

    // Preparar dados para atualização
    const updateData: any = {
      name,
      email,
      phone: phone || null,
      role: role as UserRole,
      sectorId: sectorId || null
    }

    // Se senha foi fornecida, fazer hash
    if (password) {
      updateData.password = await bcrypt.hash(password, 10)
    }

    // Atualizar usuário
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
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
    await prisma.auditLog.create({
      data: {
        action: 'UPDATE',
        resource: 'User',
        resourceId: userId,
        userId: session.user.id,
        details: {
          updatedFields: Object.keys(updateData).filter(k => k !== 'password'),
          timestamp: new Date()
        }
      }
    })

    return NextResponse.json({
      message: 'Usuário atualizado com sucesso',
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        sector: updatedUser.sector
      }
    })

  } catch (error) {
    console.error('Erro ao atualizar usuário:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    // Verificar permissão
    if (!hasPermission(session.user.role as UserRole, 'delete_user')) {
      return NextResponse.json({ error: 'Sem permissão' }, { status: 403 })
    }

    const userId = params.id

    // Verificar se usuário existe
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        _count: {
          select: {
            campaigns: true
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 })
    }

    // Não permitir que usuário delete a si mesmo
    if (userId === session.user.id) {
      return NextResponse.json({ 
        error: 'Você não pode excluir sua própria conta' 
      }, { status: 400 })
    }

    // Verificar se usuário tem campanhas associadas
    if (user._count.campaigns > 0) {
      // Soft delete - apenas desativa o usuário
      await prisma.user.update({
        where: { id: userId },
        data: { 
          isActive: false,
          email: `deleted_${userId}@deleted.com` // Para evitar conflitos de email único
        }
      })

      // Criar log de auditoria
      await prisma.auditLog.create({
        data: {
          action: 'SOFT_DELETE',
          resource: 'User',
          resourceId: userId,
          userId: session.user.id,
          details: {
            reason: 'User has associated campaigns',
            campaignsCount: user._count.campaigns,
            timestamp: new Date()
          }
        }
      })

      return NextResponse.json({
        message: 'Usuário desativado com sucesso (possui campanhas associadas)',
        softDelete: true
      })
    } else {
      // Hard delete - remove completamente
      await prisma.auditLog.deleteMany({
        where: { userId: userId }
      })

      await prisma.user.delete({
        where: { id: userId }
      })

      // Criar log de auditoria do usuário que executou a ação
      await prisma.auditLog.create({
        data: {
          action: 'DELETE',
          resource: 'User',
          resourceId: userId,
          userId: session.user.id,
          details: {
            deletedUserEmail: user.email,
            deletedUserName: user.name,
            timestamp: new Date()
          }
        }
      })

      return NextResponse.json({
        message: 'Usuário excluído com sucesso',
        hardDelete: true
      })
    }

  } catch (error) {
    console.error('Erro ao excluir usuário:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    // Verificar permissão
    if (!hasPermission(session.user.role as UserRole, 'view_users')) {
      return NextResponse.json({ error: 'Sem permissão' }, { status: 403 })
    }

    const userId = params.id

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        sectorId: true,
        profileImage: true,
        isActive: true,
        lastLogin: true,
        createdAt: true,
        updatedAt: true,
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

    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 })
    }

    return NextResponse.json(user)

  } catch (error) {
    console.error('Erro ao buscar usuário:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
