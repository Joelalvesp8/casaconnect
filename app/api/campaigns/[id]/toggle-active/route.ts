
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { UserRole } from '@prisma/client'
import { hasPermission } from '@/lib/permissions'

export const dynamic = 'force-dynamic'

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    // Verificar permissão
    if (!hasPermission(session.user.role as UserRole, 'edit_campaign')) {
      return NextResponse.json({ error: 'Sem permissão para editar campanhas' }, { status: 403 })
    }

    const campaignId = params.id
    const body = await req.json()
    const { isActive } = body

    // Validar
    if (typeof isActive !== 'boolean') {
      return NextResponse.json(
        { error: 'Campo isActive deve ser boolean' },
        { status: 400 }
      )
    }

    // Buscar campanha
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId }
    })

    if (!campaign) {
      return NextResponse.json({ error: 'Campanha não encontrada' }, { status: 404 })
    }

    // Preparar dados de atualização
    const updateData: any = {
      isActive: isActive
    }

    // Se está ativando uma campanha em rascunho com data agendada, mudar status para AGENDADA
    if (isActive && campaign.status === 'RASCUNHO' && campaign.scheduledDate) {
      updateData.status = 'AGENDADA'
    }

    // Se está inativando uma campanha agendada, voltar para rascunho
    if (!isActive && campaign.status === 'AGENDADA') {
      updateData.status = 'RASCUNHO'
    }

    // Atualizar campanha
    const updatedCampaign = await prisma.campaign.update({
      where: { id: campaignId },
      data: updateData,
      include: {
        createdBy: {
          select: {
            name: true,
            email: true
          }
        },
        contactList: {
          select: {
            name: true,
            totalCount: true
          }
        }
      }
    })

    // Criar log de auditoria
    await prisma.auditLog.create({
      data: {
        action: 'UPDATE',
        resource: 'Campaign',
        resourceId: campaign.id,
        userId: session.user.id,
        details: {
          field: 'isActive',
          oldValue: campaign.isActive,
          newValue: isActive,
          timestamp: new Date()
        }
      }
    })

    return NextResponse.json({
      message: `Campanha ${isActive ? 'ativada' : 'inativada'} com sucesso`,
      campaign: updatedCampaign
    })

  } catch (error) {
    console.error('Erro ao alterar status da campanha:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
