
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const campaignId = params.id

    // Buscar campanha com dispatches
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        dispatches: {
          include: {
            contact: true
          },
          orderBy: {
            createdAt: 'desc'
          }
        },
        executions: {
          orderBy: {
            startedAt: 'desc'
          }
        }
      }
    })

    if (!campaign) {
      return NextResponse.json({ error: 'Campanha não encontrada' }, { status: 404 })
    }

    // Calcular estatísticas
    const stats = {
      total: campaign.dispatches.length,
      enviados: campaign.dispatches.filter(d => d.status === 'ENVIADO').length,
      entregues: campaign.dispatches.filter(d => d.status === 'ENTREGUE').length,
      falhas: campaign.dispatches.filter(d => d.status === 'FALHADA').length,
      pendentes: campaign.dispatches.filter(d => d.status === 'PENDENTE').length,
      taxaSucesso: campaign.successRate || 0
    }

    return NextResponse.json({
      campaign: {
        id: campaign.id,
        title: campaign.title,
        type: campaign.type,
        status: campaign.status,
        startedAt: campaign.startedAt,
        completedAt: campaign.completedAt
      },
      stats,
      dispatches: campaign.dispatches.map(d => ({
        id: d.id,
        status: d.status,
        contactName: d.contact.name,
        contactPhone: d.contact.phone,
        sentAt: d.sentAt,
        deliveredAt: d.deliveredAt,
        errorMessage: d.errorMessage
      })),
      executions: campaign.executions
    })

  } catch (error) {
    console.error('Erro ao buscar relatório:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Erro ao buscar relatório' 
    }, { status: 500 })
  }
}
