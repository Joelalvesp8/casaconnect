
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { UserRole } from '@prisma/client'
import { hasPermission } from '@/lib/permissions'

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

    const { isActive } = await request.json()
    const userId = params.id

    // Verificar se usuário existe
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 })
    }

    // Não permitir que usuário desative a si mesmo
    if (userId === session.user.id) {
      return NextResponse.json({ 
        error: 'Você não pode desativar sua própria conta' 
      }, { status: 400 })
    }

    // Atualizar status
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { isActive }
    })

    // Criar log de auditoria
    await prisma.auditLog.create({
      data: {
        action: 'UPDATE',
        resource: 'User',
        resourceId: userId,
        userId: session.user.id,
        details: {
          field: 'isActive',
          oldValue: user.isActive,
          newValue: isActive,
          timestamp: new Date()
        }
      }
    })

    return NextResponse.json({
      message: `Usuário ${isActive ? 'ativado' : 'desativado'} com sucesso`,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        isActive: updatedUser.isActive
      }
    })

  } catch (error) {
    console.error('Erro ao alterar status do usuário:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
