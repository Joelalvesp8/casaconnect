'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ArrowLeft, Mail, MessageSquare, Play, Pause, Square, Download, RefreshCw, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { Progress } from '@/components/ui/progress'

type Campaign = {
  id: string
  title: string
  publicoAlvo: string
  description?: string
  type: 'EMAIL' | 'WHATSAPP'
  status: string
  emailSubject?: string
  emailBody?: string
  whatsappMessage?: string
  scheduleType: string
  scheduledDate?: string
  dispatchRate: number
  totalContacts: number
  sentCount: number
  deliveredCount: number
  failedCount: number
  pendingCount: number
  successRate: number
  createdAt: string
  startedAt?: string
  completedAt?: string
  createdBy: {
    name: string
    email: string
  }
}

export default function CampaignDetailPage() {
  const router = useRouter()
  const params = useParams()
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isExecuting, setIsExecuting] = useState(false)

  useEffect(() => {
    fetchCampaign()
  }, [params.id])

  const fetchCampaign = async () => {
    try {
      const response = await fetch(`/api/campaigns/${params.id}`)
      if (!response.ok) throw new Error('Falha ao buscar campanha')
      const data = await response.json()
      setCampaign(data.campaign)
    } catch (error) {
      toast.error('Erro ao carregar campanha')
    } finally {
      setIsLoading(false)
    }
  }

  const handleExecute = async () => {
    if (!campaign) return
    
    setIsExecuting(true)
    try {
      // Para campanhas de WhatsApp, usar endpoint específico
      const endpoint = campaign.type === 'WHATSAPP' 
        ? `/api/campaigns/${params.id}/execute-whatsapp`
        : `/api/campaigns/${params.id}/execute`
      
      const response = await fetch(endpoint, {
        method: 'POST',
      })
      
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Falha ao executar campanha')
      }
      
      toast.success('Campanha iniciada com sucesso! Os disparos estão sendo processados.')
      
      // Aguardar um pouco antes de atualizar para dar tempo de processar
      setTimeout(() => {
        fetchCampaign()
      }, 2000)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao executar campanha')
    } finally {
      setIsExecuting(false)
    }
  }

  const handleViewReport = () => {
    router.push(`/campaigns/${params.id}/report`)
  }

  const handlePause = async () => {
    try {
      const response = await fetch(`/api/campaigns/${params.id}/pause`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error('Falha ao pausar campanha')
      toast.success('Campanha pausada')
      fetchCampaign()
    } catch (error) {
      toast.error('Erro ao pausar campanha')
    }
  }

  const handleResume = async () => {
    try {
      const response = await fetch(`/api/campaigns/${params.id}/resume`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error('Falha ao retomar campanha')
      toast.success('Campanha retomada')
      fetchCampaign()
    } catch (error) {
      toast.error('Erro ao retomar campanha')
    }
  }

  const handleCancel = async () => {
    if (!confirm('Tem certeza que deseja cancelar esta campanha?')) return
    
    try {
      const response = await fetch(`/api/campaigns/${params.id}/cancel`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error('Falha ao cancelar campanha')
      toast.success('Campanha cancelada')
      fetchCampaign()
    } catch (error) {
      toast.error('Erro ao cancelar campanha')
    }
  }

  if (isLoading) {
    return <div className="p-6">Carregando...</div>
  }

  if (!campaign) {
    return <div className="p-6">Campanha não encontrada</div>
  }

  const progress = campaign.totalContacts > 0 
    ? (campaign.sentCount / campaign.totalContacts) * 100 
    : 0

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-gray-900">{campaign.title}</h1>
              {campaign.type === 'EMAIL' ? (
                <Mail className="h-6 w-6 text-blue-600" />
              ) : (
                <MessageSquare className="h-6 w-6 text-green-600" />
              )}
            </div>
            <p className="text-gray-600 mt-1">
              Público-alvo: {campaign.publicoAlvo}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {campaign.status === 'RASCUNHO' && (
            <Button onClick={handleExecute} disabled={isExecuting}>
              <Play className="h-4 w-4 mr-2" />
              {isExecuting ? 'Executando...' : 'Executar Campanha'}
            </Button>
          )}
          {campaign.status === 'EM_EXECUCAO' && (
            <>
              <Button variant="outline" onClick={handlePause}>
                <Pause className="h-4 w-4 mr-2" />
                Pausar
              </Button>
              <Button variant="destructive" onClick={handleCancel}>
                <Square className="h-4 w-4 mr-2" />
                Cancelar
              </Button>
            </>
          )}
          {campaign.status === 'PAUSADA' && (
            <>
              <Button onClick={handleResume}>
                <Play className="h-4 w-4 mr-2" />
                Retomar
              </Button>
              <Button variant="destructive" onClick={handleCancel}>
                <Square className="h-4 w-4 mr-2" />
                Cancelar
              </Button>
            </>
          )}
          {(campaign.status === 'CONCLUIDA' || campaign.status === 'EM_EXECUCAO' || campaign.sentCount > 0) && (
            <Button variant="outline" onClick={handleViewReport}>
              <FileText className="h-4 w-4 mr-2" />
              Ver Relatório
            </Button>
          )}
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total de Contatos</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{campaign.totalContacts}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Enviados</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-600">{campaign.sentCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Entregues</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{campaign.deliveredCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Falhas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-red-600">{campaign.failedCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Taxa de Sucesso</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{campaign.successRate.toFixed(1)}%</p>
          </CardContent>
        </Card>
      </div>

      {/* Progress */}
      {campaign.status === 'EM_EXECUCAO' && (
        <Card>
          <CardHeader>
            <CardTitle>Progresso da Campanha</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>{campaign.sentCount} de {campaign.totalContacts} enviados</span>
              <span>{progress.toFixed(1)}%</span>
            </div>
            <Progress value={progress} />
          </CardContent>
        </Card>
      )}

      {/* Details Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList>
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="content">Conteúdo</TabsTrigger>
          <TabsTrigger value="config">Configurações</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Informações da Campanha</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Status</p>
                  <p className="font-medium mt-1">{campaign.status}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Tipo</p>
                  <p className="font-medium mt-1">{campaign.type === 'EMAIL' ? 'Email' : 'WhatsApp'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Criado em</p>
                  <p className="font-medium mt-1">
                    {new Date(campaign.createdAt).toLocaleString('pt-BR')}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Criado por</p>
                  <p className="font-medium mt-1">{campaign.createdBy.name}</p>
                </div>
                {campaign.startedAt && (
                  <div>
                    <p className="text-sm text-gray-600">Iniciado em</p>
                    <p className="font-medium mt-1">
                      {new Date(campaign.startedAt).toLocaleString('pt-BR')}
                    </p>
                  </div>
                )}
                {campaign.completedAt && (
                  <div>
                    <p className="text-sm text-gray-600">Concluído em</p>
                    <p className="font-medium mt-1">
                      {new Date(campaign.completedAt).toLocaleString('pt-BR')}
                    </p>
                  </div>
                )}
              </div>
              {campaign.description && (
                <div>
                  <p className="text-sm text-gray-600">Descrição</p>
                  <p className="mt-1">{campaign.description}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="content" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Conteúdo da Mensagem</CardTitle>
            </CardHeader>
            <CardContent>
              {campaign.type === 'EMAIL' ? (
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-600">Assunto</p>
                    <p className="font-medium mt-1">{campaign.emailSubject}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Corpo do Email</p>
                    <div 
                      className="mt-1 p-4 bg-gray-50 rounded-lg" 
                      dangerouslySetInnerHTML={{ __html: campaign.emailBody || '' }}
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-gray-600">Mensagem do WhatsApp</p>
                  <p className="mt-1 p-4 bg-gray-50 rounded-lg whitespace-pre-wrap">
                    {campaign.whatsappMessage}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="config" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configurações de Disparo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Taxa de Disparo</p>
                  <p className="font-medium mt-1">{campaign.dispatchRate} msgs/minuto</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Tipo de Agendamento</p>
                  <p className="font-medium mt-1">{campaign.scheduleType}</p>
                </div>
                {campaign.scheduledDate && (
                  <div>
                    <p className="text-sm text-gray-600">Data Agendada</p>
                    <p className="font-medium mt-1">
                      {new Date(campaign.scheduledDate).toLocaleString('pt-BR')}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
