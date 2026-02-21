
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { prisma } from '@/lib/db'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import Link from 'next/link'
import { ArrowRight, Mail, MessageSquare } from 'lucide-react'

async function getRecentCampaigns() {
  const campaigns = await prisma.campaign.findMany({
    orderBy: {
      createdAt: 'desc'
    },
    take: 5,
    select: {
      id: true,
      title: true,
      status: true,
      type: true,
      createdAt: true,
      successRate: true
    }
  })

  return campaigns
}

function getStatusColor(status: string) {
  const colors = {
    'RASCUNHO': 'bg-gray-100 text-gray-700 border-gray-200',
    'AGENDADA': 'bg-blue-100 text-blue-700 border-blue-200',
    'EM_EXECUCAO': 'bg-amber-100 text-amber-700 border-amber-200',
    'CONCLUIDA': 'bg-emerald-100 text-emerald-700 border-emerald-200',
    'CANCELADA': 'bg-red-100 text-red-700 border-red-200',
    'PAUSADA': 'bg-gray-100 text-gray-700 border-gray-200'
  }
  return colors[status as keyof typeof colors] || colors.RASCUNHO
}

function getStatusLabel(status: string) {
  const labels = {
    'RASCUNHO': 'Rascunho',
    'AGENDADA': 'Agendada',
    'EM_EXECUCAO': 'Em Execução',
    'CONCLUIDA': 'Concluída',
    'CANCELADA': 'Cancelada',
    'PAUSADA': 'Pausada'
  }
  return labels[status as keyof typeof labels] || status
}

export async function RecentCampaigns() {
  const campaigns = await getRecentCampaigns()

  if (campaigns.length === 0) {
    return (
      <Card className="border-0 shadow-lg">
        <CardHeader className="border-b bg-gradient-to-r from-gray-50 to-gray-100">
          <CardTitle className="text-[#001A72]">Campanhas Recentes</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-60">
          <div className="text-center text-muted-foreground">
            <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-[#001A72]/10 to-[#E87722]/10 flex items-center justify-center">
              <p className="text-3xl">📭</p>
            </div>
            <p className="font-medium text-gray-700">Nenhuma campanha encontrada</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="border-b bg-gradient-to-r from-gray-50 to-gray-100">
        <div className="flex items-center justify-between">
          <CardTitle className="text-[#001A72]">Campanhas Recentes</CardTitle>
          <Link 
            href="/campaigns"
            className="text-sm text-[#E87722] hover:text-[#FF9944] font-medium flex items-center gap-1 transition-colors"
          >
            Ver todas
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="space-y-4">
          {campaigns.map((campaign) => (
            <Link
              key={campaign.id}
              href={`/campaigns/${campaign.id}`}
              className="block group"
            >
              <div className="flex items-start gap-3 p-3 rounded-xl hover:bg-gradient-to-r hover:from-[#001A72]/5 hover:to-[#E87722]/5 transition-all border border-transparent hover:border-[#E87722]/20">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  campaign.type === 'EMAIL' 
                    ? 'bg-gradient-to-br from-[#001A72] to-[#0039CC]' 
                    : 'bg-gradient-to-br from-[#E87722] to-[#FF9944]'
                }`}>
                  {campaign.type === 'EMAIL' ? (
                    <Mail className="h-5 w-5 text-white" />
                  ) : (
                    <MessageSquare className="h-5 w-5 text-white" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="font-medium text-gray-900 truncate group-hover:text-[#001A72]">
                      {campaign.title}
                    </p>
                    <Badge 
                      variant="outline" 
                      className={`${getStatusColor(campaign.status)} border text-xs shrink-0`}
                    >
                      {getStatusLabel(campaign.status)}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500">
                    {format(new Date(campaign.createdAt), "dd 'de' MMMM 'às' HH:mm", { locale: ptBR })}
                  </p>
                  {campaign.successRate !== null && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-gray-600">Taxa de sucesso</span>
                        <span className="font-semibold text-[#E87722]">{campaign.successRate.toFixed(1)}%</span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-[#E87722] to-[#FF9944] rounded-full transition-all"
                          style={{ width: `${campaign.successRate}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
