
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Plus, Search, Eye, Trash2, MoreVertical, Power, PowerOff, Calendar, Clock, Users, CheckCircle2, AlertCircle, Pencil, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

type Carousel = {
  id: string
  title: string
  type: 'CAROUSEL'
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
  carouselData?: {
    text: string
    cards: Array<{
      text: string
      imageUrl: string
      buttons: Array<{
        type: string
        text: string
        id: string
      }>
    }>
  }
}

export default function CarouselsPage() {
  const router = useRouter()
  const [carousels, setCarousels] = useState<Carousel[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')

  useEffect(() => {
    fetchCarousels()
  }, [])

  const fetchCarousels = async () => {
    try {
      const response = await fetch('/api/carousels')
      if (!response.ok) throw new Error('Falha ao buscar carrosséis')
      const data = await response.json()
      setCarousels(data.carousels || [])
    } catch (error) {
      toast.error('Erro ao carregar carrosséis')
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
        borderColor: 'border-green-300',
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
        borderColor: 'border-red-300',
        textColor: 'text-red-700',
        icon: AlertCircle
      }
    }
    return configs[status] || configs.RASCUNHO
  }

  const toggleCarouselStatus = async (carouselId: string, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/carousels/${carouselId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentStatus })
      })

      if (!response.ok) throw new Error('Falha ao atualizar status')

      toast.success(currentStatus ? 'Carrossel desativado' : 'Carrossel ativado')
      fetchCarousels()
    } catch (error) {
      toast.error('Erro ao atualizar status')
    }
  }

  const deleteCarousel = async (carouselId: string) => {
    if (!confirm('Tem certeza que deseja excluir este carrossel?')) return

    try {
      const response = await fetch(`/api/carousels/${carouselId}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('Falha ao excluir carrossel')

      toast.success('Carrossel excluído com sucesso')
      fetchCarousels()
    } catch (error) {
      toast.error('Erro ao excluir carrossel')
    }
  }

  const filteredCarousels = carousels.filter(carousel => {
    const matchesSearch = carousel.title.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = filterStatus === 'all' || carousel.status === filterStatus
    return matchesSearch && matchesStatus
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#001A72] mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando carrosséis...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <ImagePlus className="h-8 w-8 text-[#E87722]" />
            Carrosséis
          </h1>
          <p className="text-gray-600 mt-1">Gerencie seus carrosséis de WhatsApp</p>
        </div>
        <Button 
          onClick={() => router.push('/carousels/new')} 
          className="bg-gradient-to-r from-[#001A72] to-[#002199] hover:from-[#002199] hover:to-[#001A72] text-white shadow-lg"
        >
          <Plus className="mr-2 h-5 w-5" />
          Novo Carrossel
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 md:flex-row">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Buscar carrosséis..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Status</SelectItem>
                <SelectItem value="RASCUNHO">Rascunho</SelectItem>
                <SelectItem value="AGENDADA">Agendada</SelectItem>
                <SelectItem value="EM_EXECUCAO">Em Execução</SelectItem>
                <SelectItem value="CONCLUIDA">Concluída</SelectItem>
                <SelectItem value="PAUSADA">Pausada</SelectItem>
                <SelectItem value="CANCELADA">Cancelada</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Carousels List */}
      {filteredCarousels.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <ImagePlus className="h-16 w-16 text-gray-300 mb-4" />
            <p className="text-lg font-medium text-gray-600 mb-2">Nenhum carrossel encontrado</p>
            <p className="text-sm text-gray-500 mb-6">Crie seu primeiro carrossel para começar</p>
            <Button 
              onClick={() => router.push('/carousels/new')}
              className="bg-gradient-to-r from-[#001A72] to-[#002199] hover:from-[#002199] hover:to-[#001A72]"
            >
              <Plus className="mr-2 h-4 w-4" />
              Criar Carrossel
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredCarousels.map((carousel) => {
            const statusConfig = getStatusConfig(carousel.status, carousel.isActive)
            const StatusIcon = statusConfig.icon
            const cardsCount = carousel.carouselData?.cards?.length || 0

            return (
              <Card 
                key={carousel.id} 
                className={`border-2 ${statusConfig.borderColor} ${statusConfig.bgColor} hover:shadow-lg transition-all cursor-pointer`}
                onClick={() => router.push(`/carousels/${carousel.id}`)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-2 flex items-center gap-2">
                        <ImagePlus className="h-5 w-5 text-[#E87722]" />
                        {carousel.title}
                      </CardTitle>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge className={`${statusConfig.textColor} bg-white border ${statusConfig.borderColor}`}>
                          <StatusIcon className="mr-1 h-3 w-3" />
                          {statusConfig.label}
                        </Badge>
                        {carousel.isActive && carousel.status === 'AGENDADA' && (
                          <Badge variant="outline" className="text-blue-600 border-blue-300">
                            <Power className="mr-1 h-3 w-3" />
                            Ativa
                          </Badge>
                        )}
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation()
                          router.push(`/carousels/${carousel.id}`)
                        }}>
                          <Eye className="mr-2 h-4 w-4" />
                          Visualizar
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation()
                          router.push(`/carousels/${carousel.id}/edit`)
                        }}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Editar
                        </DropdownMenuItem>
                        {carousel.status === 'AGENDADA' && (
                          <DropdownMenuItem onClick={(e) => {
                            e.stopPropagation()
                            toggleCarouselStatus(carousel.id, carousel.isActive)
                          }}>
                            {carousel.isActive ? (
                              <>
                                <PowerOff className="mr-2 h-4 w-4" />
                                Desativar
                              </>
                            ) : (
                              <>
                                <Power className="mr-2 h-4 w-4" />
                                Ativar
                              </>
                            )}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem 
                          onClick={(e) => {
                            e.stopPropagation()
                            deleteCarousel(carousel.id)
                          }}
                          className="text-red-600"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 flex items-center gap-1">
                        <ImagePlus className="h-4 w-4" />
                        Cartões:
                      </span>
                      <span className="font-semibold text-gray-900">{cardsCount}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 flex items-center gap-1">
                        <Users className="h-4 w-4" />
                        Contatos:
                      </span>
                      <span className="font-semibold text-gray-900">{carousel.totalContacts}</span>
                    </div>
                    {carousel.scheduledDate && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600 flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          Agendado:
                        </span>
                        <span className="font-medium text-gray-700">
                          {new Date(carousel.scheduledDate).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    )}
                    {carousel.status === 'CONCLUIDA' && (
                      <div className="pt-2 border-t">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Taxa de Sucesso:</span>
                          <span className={`font-bold ${carousel.successRate >= 80 ? 'text-green-600' : carousel.successRate >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                            {carousel.successRate.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    )}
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
