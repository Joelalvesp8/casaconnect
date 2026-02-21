'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Play, Pause, Square, RefreshCw, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'

type ActiveCampaign = {
  id: string
  title: string
  type: 'EMAIL' | 'WHATSAPP'
  status: string
  totalContacts: number
  sentCount: number
  deliveredCount: number
  failedCount: number
  pendingCount: number
  successRate: number
  dispatchRate: number
  startedAt?: string
  estimatedCompletion?: string
}

export default function MonitoringPage() {
  const router = useRouter()
  const [activeCampaigns, setActiveCampaigns] = useState<ActiveCampaign[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(true)

  useEffect(() => {
    fetchActiveCampaigns()
    
    if (autoRefresh) {
      const interval = setInterval(fetchActiveCampaigns, 10000)
      return () => clearInterval(interval)
    }
  }, [autoRefresh])

  const fetchActiveCampaigns = async () => {
    try {
      const response = await fetch('/api/campaigns?status=EM_EXECUCAO')
      if (!response.ok) throw new Error('Falha ao buscar campanhas')
      const data = await response.json()
      setActiveCampaigns(data.campaigns || [])
    } catch (error) {
      toast.error('Erro ao carregar campanhas ativas')
    } finally {
      setIsLoading(false)
    }
  }

  const handlePause = async (campaignId: string) => {
    try {
      const response = await fetch(`/api/campaigns/${campaignId}/pause`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error('Falha ao pausar campanha')
      toast.success('Campanha pausada')
      fetchActiveCampaigns()
    } catch (error) {
      toast.error('Erro ao pausar campanha')
    }
  }

  const handleResume = async (campaignId: string) => {
    try {
      const response = await fetch(`/api/campaigns/${campaignId}/resume`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error('Falha ao retomar campanha')
      toast.success('Campanha retomada')
      fetchActiveCampaigns()
    } catch (error) {
      toast.error('Erro ao retomar campanha')
    }
  }

  const handleCancel = async (campaignId: string) => {
    if (!confirm('Tem certeza que deseja cancelar esta campanha?')) return
    
    try {
      const response = await fetch(`/api/campaigns/${campaignId}/cancel`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error('Falha ao cancelar campanha')
      toast.success('Campanha cancelada')
      fetchActiveCampaigns()
    } catch (error) {
      toast.error('Erro ao cancelar campanha')
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Monitoramento em Tempo Real</h1>
          <p className="text-gray-600 mt-1">
            Acompanhe o andamento das campanhas ativas
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={autoRefresh ? 'default' : 'outline'}
            onClick={() => setAutoRefresh(!autoRefresh)}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${autoRefresh ? 'animate-spin' : ''}`} />
            Auto-atualizar
          </Button>
          <Button variant="outline" onClick={fetchActiveCampaigns}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar Agora
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="py-12 text-center">
            Carregando campanhas ativas...
          </CardContent>
        </Card>
      ) : activeCampaigns.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            Nenhuma campanha ativa no momento
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {activeCampaigns.map((campaign) => {
            const progress = campaign.totalContacts > 0 
              ? (campaign.sentCount / campaign.totalContacts) * 100 
              : 0
            
            const hasHighFailureRate = campaign.successRate < 80 && campaign.sentCount > 10

            return (
              <Card key={campaign.id} className={hasHighFailureRate ? 'border-red-300' : ''}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-3">
                        <CardTitle className="text-xl">{campaign.title}</CardTitle>
                        <Badge variant={campaign.status === 'EM_EXECUCAO' ? 'default' : 'secondary'}>
                          {campaign.status === 'EM_EXECUCAO' ? 'Em Execução' : 'Pausada'}
                        </Badge>
                        {hasHighFailureRate && (
                          <Badge variant="destructive" className="flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Alta taxa de falha
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        Tipo: {campaign.type === 'EMAIL' ? 'Email' : 'WhatsApp'} • 
                        Taxa: {campaign.dispatchRate} msgs/min
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {campaign.status === 'EM_EXECUCAO' ? (
                        <>
                          <Button variant="outline" size="sm" onClick={() => handlePause(campaign.id)}>
                            <Pause className="h-4 w-4 mr-2" />
                            Pausar
                          </Button>
                          <Button variant="destructive" size="sm" onClick={() => handleCancel(campaign.id)}>
                            <Square className="h-4 w-4 mr-2" />
                            Cancelar
                          </Button>
                        </>
                      ) : (
                        <Button size="sm" onClick={() => handleResume(campaign.id)}>
                          <Play className="h-4 w-4 mr-2" />
                          Retomar
                        </Button>
                      )}
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => router.push(`/campaigns/${campaign.id}`)}
                      >
                        Ver Detalhes
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">
                        {campaign.sentCount} de {campaign.totalContacts} enviados
                      </span>
                      <span className="text-gray-600">{progress.toFixed(1)}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600">Total</p>
                      <p className="text-lg font-bold">{campaign.totalContacts}</p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <p className="text-xs text-blue-600">Enviados</p>
                      <p className="text-lg font-bold text-blue-700">{campaign.sentCount}</p>
                    </div>
                    <div className="bg-green-50 p-3 rounded-lg">
                      <p className="text-xs text-green-600">Entregues</p>
                      <p className="text-lg font-bold text-green-700">{campaign.deliveredCount}</p>
                    </div>
                    <div className="bg-red-50 p-3 rounded-lg">
                      <p className="text-xs text-red-600">Falhas</p>
                      <p className="text-lg font-bold text-red-700">{campaign.failedCount}</p>
                    </div>
                    <div className="bg-yellow-50 p-3 rounded-lg">
                      <p className="text-xs text-yellow-600">Pendentes</p>
                      <p className="text-lg font-bold text-yellow-700">{campaign.pendingCount}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="text-sm text-gray-600">Taxa de Sucesso</span>
                    <Badge 
                      variant={campaign.successRate >= 90 ? 'default' : campaign.successRate >= 70 ? 'secondary' : 'destructive'}
                      className="text-base px-3 py-1"
                    >
                      {campaign.successRate.toFixed(1)}%
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
