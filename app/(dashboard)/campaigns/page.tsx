
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Plus, Search, Mail, MessageSquare, Eye, Copy, Trash2, MoreVertical, Power, PowerOff, Calendar, Clock, Users, CheckCircle2, AlertCircle, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

type Campaign = {
  id: string
  title: string
  type: 'EMAIL' | 'WHATSAPP'
  status: string
  isActive: boolean
  totalContacts: number
  sentCount: number
  deliveredCount: number
  failedCount: number
  successRate: number
  createdAt: string
  scheduledDate?: string
  description?: string
  publicoAlvo?: string
}

export default function CampaignsPage() {
  const router = useRouter()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')

  useEffect(() => {
    fetchCampaigns()
  }, [])

  const fetchCampaigns = async () => {
    try {
      const response = await fetch('/api/campaigns')
      if (!response.ok) throw new Error('Falha ao buscar campanhas')
      const data = await response.json()
      setCampaigns(data.campaigns || [])
    } catch (error) {
      toast.error('Erro ao carregar campanhas')
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusConfig = (status: string, isActive: boolean) => {
    const configs: Record<string, { 
      label: string
      bgColor: string
      borderColor: string
      textColor: string
      icon: any
    }> = {
      RASCUNHO: { 
        label: 'Rascunho', 
        bgColor: 'bg-gradient-to-br from-gray-50 to-gray-100',
        borderColor: 'border-gray-300',
        textColor: 'text-gray-700',
        icon: AlertCircle
      },
      AGENDADA: { 
        label: 'Agendada', 
        bgColor: isActive ? 'bg-gradient-to-br from-blue-50 to-blue-100' : 'bg-gradient-to-br from-gray-50 to-gray-100',
        borderColor: isActive ? 'border-blue-300' : 'border-gray-300',
        textColor: isActive ? 'text-blue-700' : 'text-gray-500',
        icon: Calendar
      },
      EM_EXECUCAO: { 
        label: 'Em Execução', 
        bgColor: 'bg-gradient-to-br from-[#E87722]/10 to-[#E87722]/20',
        borderColor: 'border-[#E87722]',
        textColor: 'text-[#E87722]',
        icon: Clock
      },
      PAUSADA: { 
        label: 'Pausada', 
        bgColor: 'bg-gradient-to-br from-yellow-50 to-yellow-100',
        borderColor: 'border-yellow-300',
        textColor: 'text-yellow-700',
        icon: AlertCircle
      },
      CONCLUIDA: { 
        label: 'Concluída', 
        bgColor: 'bg-gradient-to-br from-green-50 to-green-100',
        borderColor: 'border-green-400',
        textColor: 'text-green-700',
        icon: CheckCircle2
      },
      CANCELADA: { 
        label: 'Cancelada', 
        bgColor: 'bg-gradient-to-br from-red-50 to-red-100',
        borderColor: 'border-red-300',
        textColor: 'text-red-700',
        icon: AlertCircle
      },
      FALHADA: { 
        label: 'Falhada', 
        bgColor: 'bg-gradient-to-br from-red-50 to-red-100',
        borderColor: 'border-red-400',
        textColor: 'text-red-700',
        icon: AlertCircle
      },
    }
    return configs[status] || configs.RASCUNHO
  }

  const getTypeIcon = (type: string) => {
    return type === 'EMAIL' ? Mail : MessageSquare
  }

  const handleCardClick = (campaign: Campaign) => {
    // Se a campanha está concluída, vai para o relatório
    if (campaign.status === 'CONCLUIDA') {
      router.push(`/campaigns/${campaign.id}/report`)
    } else {
      router.push(`/campaigns/${campaign.id}`)
    }
  }

  const handleDuplicate = async (campaignId: string) => {
    try {
      const response = await fetch(`/api/campaigns/${campaignId}/duplicate`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error('Falha ao duplicar campanha')
      toast.success('Campanha duplicada com sucesso')
      fetchCampaigns()
    } catch (error) {
      toast.error('Erro ao duplicar campanha')
    }
  }

  const handleDelete = async (campaignId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta campanha?')) return
    
    try {
      const response = await fetch(`/api/campaigns/${campaignId}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error('Falha ao excluir campanha')
      toast.success('Campanha excluída com sucesso')
      fetchCampaigns()
    } catch (error) {
      toast.error('Erro ao excluir campanha')
    }
  }

  const handleToggleActive = async (campaignId: string, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/campaigns/${campaignId}/toggle-active`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ isActive: !currentStatus })
      })
      if (!response.ok) throw new Error('Falha ao alterar status')
      toast.success(`Campanha ${!currentStatus ? 'ativada' : 'inativada'} com sucesso`)
      fetchCampaigns()
    } catch (error) {
      toast.error('Erro ao alterar status da campanha')
    }
  }

  const filteredCampaigns = campaigns.filter(campaign => {
    const matchesSearch = campaign.title.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = filterType === 'all' || campaign.type === filterType
    const matchesStatus = filterStatus === 'all' || campaign.status === filterStatus
    return matchesSearch && matchesType && matchesStatus
  })

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Campanhas</h1>
          <p className="text-gray-600 mt-1">
            Gerencie suas campanhas de marketing
          </p>
        </div>
        <Button onClick={() => router.push('/campaigns/new')}>
          <Plus className="h-4 w-4 mr-2" />
          Nova Campanha
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar campanhas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                <SelectItem value="EMAIL">Email</SelectItem>
                <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                <SelectItem value="RASCUNHO">Rascunho</SelectItem>
                <SelectItem value="AGENDADA">Agendada</SelectItem>
                <SelectItem value="EM_EXECUCAO">Em Execução</SelectItem>
                <SelectItem value="PAUSADA">Pausada</SelectItem>
                <SelectItem value="CONCLUIDA">Concluída</SelectItem>
                <SelectItem value="CANCELADA">Cancelada</SelectItem>
                <SelectItem value="FALHADA">Falhada</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Campaigns Grid */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-900">
            {filteredCampaigns.length} {filteredCampaigns.length === 1 ? 'campanha' : 'campanhas'}
          </h2>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#001A72] mx-auto"></div>
            <p className="mt-4 text-gray-600">Carregando campanhas...</p>
          </div>
        ) : filteredCampaigns.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center text-gray-500">
                <AlertCircle className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p className="text-lg font-medium">Nenhuma campanha encontrada</p>
                <p className="text-sm mt-2">Crie uma nova campanha para começar</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCampaigns.map((campaign) => {
              const statusConfig = getStatusConfig(campaign.status, campaign.isActive)
              const StatusIcon = statusConfig.icon
              const TypeIcon = getTypeIcon(campaign.type)
              
              return (
                <Card 
                  key={campaign.id}
                  className={`${statusConfig.bgColor} border-2 ${statusConfig.borderColor} hover:shadow-xl transition-all duration-200 cursor-pointer transform hover:-translate-y-1`}
                  onClick={() => handleCardClick(campaign)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`p-2 rounded-lg ${campaign.type === 'EMAIL' ? 'bg-blue-100' : 'bg-green-100'}`}>
                          <TypeIcon className={`h-5 w-5 ${campaign.type === 'EMAIL' ? 'text-blue-600' : 'text-green-600'}`} />
                        </div>
                        <div>
                          <Badge variant={campaign.isActive ? 'default' : 'secondary'} className="text-xs">
                            {campaign.isActive ? 'Ativa' : 'Inativa'}
                          </Badge>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenuItem onClick={(e) => {
                            e.stopPropagation()
                            handleCardClick(campaign)
                          }}>
                            <Eye className="h-4 w-4 mr-2" />
                            Visualizar
                          </DropdownMenuItem>
                          {campaign.status === 'RASCUNHO' && (
                            <DropdownMenuItem onClick={(e) => {
                              e.stopPropagation()
                              router.push(`/campaigns/${campaign.id}/edit`)
                            }}>
                              <Pencil className="h-4 w-4 mr-2" />
                              Editar
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={(e) => {
                            e.stopPropagation()
                            handleToggleActive(campaign.id, campaign.isActive)
                          }}>
                            {campaign.isActive ? (
                              <>
                                <PowerOff className="h-4 w-4 mr-2" />
                                Inativar
                              </>
                            ) : (
                              <>
                                <Power className="h-4 w-4 mr-2" />
                                Ativar
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => {
                            e.stopPropagation()
                            handleDuplicate(campaign.id)
                          }}>
                            <Copy className="h-4 w-4 mr-2" />
                            Duplicar
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDelete(campaign.id)
                            }}
                            className="text-red-600"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <div className="mt-3">
                      <h3 className="font-bold text-lg text-[#001A72] line-clamp-2">
                        {campaign.title}
                      </h3>
                      {campaign.publicoAlvo && (
                        <p className="text-sm text-gray-600 mt-1 line-clamp-1">
                          {campaign.publicoAlvo}
                        </p>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {/* Status Badge */}
                    <div className="flex items-center gap-2">
                      <StatusIcon className={`h-4 w-4 ${statusConfig.textColor}`} />
                      <span className={`text-sm font-semibold ${statusConfig.textColor}`}>
                        {statusConfig.label}
                      </span>
                    </div>

                    {/* Estatísticas */}
                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-200">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-gray-500" />
                        <div>
                          <p className="text-xs text-gray-500">Contatos</p>
                          <p className="text-sm font-semibold text-gray-900">{campaign.totalContacts}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-gray-500" />
                        <div>
                          <p className="text-xs text-gray-500">Enviados</p>
                          <p className="text-sm font-semibold text-gray-900">{campaign.sentCount}</p>
                        </div>
                      </div>
                    </div>

                    {/* Taxa de Sucesso */}
                    {campaign.sentCount > 0 && (
                      <div className="pt-2">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs text-gray-600">Taxa de Sucesso</span>
                          <span className={`text-sm font-bold ${
                            campaign.successRate >= 90 ? 'text-green-600' : 
                            campaign.successRate >= 70 ? 'text-yellow-600' : 
                            'text-red-600'
                          }`}>
                            {campaign.successRate.toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${
                              campaign.successRate >= 90 ? 'bg-green-500' : 
                              campaign.successRate >= 70 ? 'bg-yellow-500' : 
                              'bg-red-500'
                            }`}
                            style={{ width: `${campaign.successRate}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Data */}
                    <div className="flex items-center gap-2 text-xs text-gray-500 pt-2 border-t border-gray-200">
                      <Calendar className="h-3 w-3" />
                      <span>
                        {campaign.scheduledDate 
                          ? `Agendada: ${new Date(campaign.scheduledDate).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`
                          : `Criada: ${new Date(campaign.createdAt).toLocaleDateString('pt-BR')}`
                        }
                      </span>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
