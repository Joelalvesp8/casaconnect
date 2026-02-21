
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const period = parseInt(searchParams.get('period') || '7')

    const startDate = new Date()
    startDate.setDate(startDate.getDate() - period)

    // Buscar campanhas no período
    const campaigns = await prisma.campaign.findMany({
      where: {
        createdAt: {
          gte: startDate
        }
      }
    })

    // Calcular métricas
    const totalCampaigns = campaigns.length
    const totalDispatches = campaigns.reduce((sum: number, c: any) => sum + c.sentCount, 0)
    const avgSuccessRate = campaigns.length > 0
      ? campaigns.reduce((sum: number, c: any) => sum + c.successRate, 0) / campaigns.length
      : 0
    const avgFailureRate = 100 - avgSuccessRate

    const emailCampaigns = campaigns.filter((c: any) => c.type === 'EMAIL').length
    const whatsappCampaigns = campaigns.filter((c: any) => c.type === 'WHATSAPP').length

    // Campanhas por status
    const campaignsByStatus = [
      { name: 'Rascunho', value: campaigns.filter((c: any) => c.status === 'RASCUNHO').length },
      { name: 'Agendada', value: campaigns.filter((c: any) => c.status === 'AGENDADA').length },
      { name: 'Em Execução', value: campaigns.filter((c: any) => c.status === 'EM_EXECUCAO').length },
      { name: 'Concluída', value: campaigns.filter((c: any) => c.status === 'CONCLUIDA').length },
      { name: 'Cancelada', value: campaigns.filter((c: any) => c.status === 'CANCELADA').length },
    ].filter(item => item.value > 0)

    // Disparos por dia
    const dispatchesByDay: any[] = []
    for (let i = period - 1; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]

      const dayCampaigns = campaigns.filter((c: any) => {
        const cDate = new Date(c.createdAt)
        return cDate.toISOString().split('T')[0] === dateStr
      })

      dispatchesByDay.push({
        date: dateStr,
        sent: dayCampaigns.reduce((sum: number, c: any) => sum + c.sentCount, 0),
        delivered: dayCampaigns.reduce((sum: number, c: any) => sum + c.deliveredCount, 0),
        failed: dayCampaigns.reduce((sum: number, c: any) => sum + c.failedCount, 0),
      })
    }

    return NextResponse.json({
      totalCampaigns,
      totalDispatches,
      avgSuccessRate,
      avgFailureRate,
      emailCampaigns,
      whatsappCampaigns,
      campaignsByStatus,
      dispatchesByDay
    })
  } catch (error) {
    console.error('Erro ao buscar relatórios:', error)
    return NextResponse.json({ error: 'Erro ao buscar relatórios' }, { status: 500 })
  }
}
