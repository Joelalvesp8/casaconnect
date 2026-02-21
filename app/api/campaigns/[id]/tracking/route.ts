
/**
 * API para obter estatísticas de rastreamento de uma campanha
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { hasPermission } from '@/lib/permissions'
import { UserRole } from '@prisma/client'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    if (!hasPermission(session.user.role as UserRole, 'view_campaigns')) {
      return NextResponse.json({ error: 'Sem permissão' }, { status: 403 })
    }

    const campaignId = params.id

    // Buscar campanha
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId }
    })

    if (!campaign) {
      return NextResponse.json({ error: 'Campanha não encontrada' }, { status: 404 })
    }

    // Buscar tokens de rastreamento
    const tokens = await prisma.emailTrackingToken.findMany({
      where: { campaignId },
      include: {
        opens: {
          orderBy: { openedAt: 'desc' }
        },
        contact: {
          select: {
            name: true,
            email: true
          }
        }
      }
    })

    // Calcular estatísticas
    const totalSent = tokens.length
    const uniqueOpens = tokens.filter(t => t.opens.length > 0).length
    const totalOpens = tokens.reduce((sum, t) => sum + t.opens.length, 0)
    const openRate = totalSent > 0 ? (uniqueOpens / totalSent) * 100 : 0

    // Aberturas por proxy
    const proxyOpens = tokens.reduce((sum, t) => {
      return sum + t.opens.filter(o => o.isProxy).length
    }, 0)

    // Aberturas ao longo do tempo
    const opensOverTime = tokens.flatMap(t => 
      t.opens.map(o => ({
        openedAt: o.openedAt,
        recipientName: t.recipientName,
        recipientEmail: t.recipientEmail,
        isProxy: o.isProxy,
        proxyType: o.proxyType
      }))
    ).sort((a, b) => new Date(a.openedAt).getTime() - new Date(b.openedAt).getTime())

    // Detalhes por contato
    const contactDetails = tokens.map(t => ({
      recipientName: t.recipientName,
      recipientEmail: t.recipientEmail,
      totalOpens: t.opens.length,
      firstOpen: t.opens.length > 0 ? t.opens[t.opens.length - 1].openedAt : null,
      lastOpen: t.opens.length > 0 ? t.opens[0].openedAt : null,
      opens: t.opens.map(o => ({
        openedAt: o.openedAt,
        ipAddress: o.ipAddress,
        userAgent: o.userAgent,
        isProxy: o.isProxy,
        proxyType: o.proxyType
      }))
    }))

    return NextResponse.json({
      campaignId,
      campaignTitle: campaign.title,
      stats: {
        totalSent,
        uniqueOpens,
        totalOpens,
        openRate: Math.round(openRate * 100) / 100,
        proxyOpens,
        realOpens: totalOpens - proxyOpens
      },
      opensOverTime,
      contactDetails
    })
  } catch (error) {
    console.error('Erro ao buscar estatísticas de rastreamento:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
