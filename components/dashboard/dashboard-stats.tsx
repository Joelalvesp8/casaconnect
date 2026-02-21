
import { Card, CardContent } from '@/components/ui/card'
import { Megaphone, TrendingUp, MessageSquare, Clock, Users, Target } from 'lucide-react'
import { prisma } from '@/lib/db'
import { CampaignStatus } from '@prisma/client'

async function getDashboardStats() {
  const [
    totalCampaigns,
    activeCampaigns,
    totalDispatches,
    avgSuccessRate
  ] = await Promise.all([
    prisma.campaign.count(),
    prisma.campaign.count({
      where: {
        status: {
          in: [CampaignStatus.EM_EXECUCAO, CampaignStatus.AGENDADA]
        }
      }
    }),
    prisma.dispatch.count(),
    prisma.campaign.aggregate({
      _avg: {
        successRate: true
      },
      where: {
        status: CampaignStatus.CONCLUIDA
      }
    })
  ])

  return {
    totalCampaigns,
    activeCampaigns,
    totalDispatches,
    averageSuccessRate: avgSuccessRate._avg.successRate || 0,
  }
}

function MiniWaveChart({ color }: { color: string }) {
  return (
    <svg width="100%" height="40" className="absolute bottom-0 left-0 opacity-30">
      <path
        d={`M0,20 Q${25},${15} ${50},${20} T${100},${20} T${150},${20} T${200},${20}`}
        stroke={color}
        strokeWidth="2"
        fill="none"
        className="wave-animation"
      />
      <path
        d={`M0,25 Q${25},${20} ${50},${25} T${100},${25} T${150},${25} T${200},${25}`}
        stroke={color}
        strokeWidth="2"
        fill="none"
        className="wave-animation"
        style={{ animationDelay: '0.5s' }}
      />
    </svg>
  )
}

export async function DashboardStats() {
  const stats = await getDashboardStats()

  const statCards = [
    {
      title: 'Total Click',
      subtitle: 'Total de Campanhas',
      value: stats.totalCampaigns,
      icon: Megaphone,
      gradient: 'gradient-primary',
      waveColor: '#ffffff'
    },
    {
      title: 'Total Impressions',
      subtitle: 'Total de Disparos',
      value: stats.totalDispatches,
      icon: MessageSquare,
      gradient: 'gradient-teal',
      waveColor: '#ffffff'
    },
    {
      title: 'Total CPC',
      subtitle: 'Taxa de Sucesso',
      value: `${stats.averageSuccessRate.toFixed(1)}%`,
      icon: Target,
      gradient: 'gradient-secondary',
      waveColor: '#ffffff'
    },
    {
      title: 'Total Spend',
      subtitle: 'Campanhas Ativas',
      value: stats.activeCampaigns,
      icon: Clock,
      gradient: 'gradient-blue',
      waveColor: '#ffffff'
    },
    {
      title: 'Total Revenue',
      subtitle: 'Total de Contatos',
      value: '0',
      icon: TrendingUp,
      gradient: 'gradient-purple',
      waveColor: '#ffffff'
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
      {statCards.map((stat, index) => (
        <Card 
          key={index} 
          className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
        >
          <CardContent className={`${stat.gradient} p-6 relative z-10`}>
            <div className="flex items-start justify-between mb-8">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <stat.icon className="h-5 w-5 text-white" />
                  <p className="text-white/90 text-sm font-medium">
                    {stat.title}
                  </p>
                </div>
                <p className="text-white/70 text-xs">
                  {stat.subtitle}
                </p>
              </div>
            </div>
            <div className="relative z-10">
              <div className="text-3xl font-bold text-white mb-1">
                {typeof stat.value === 'number' ? stat.value.toLocaleString('pt-BR') : stat.value}
              </div>
            </div>
            <MiniWaveChart color={stat.waveColor} />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
