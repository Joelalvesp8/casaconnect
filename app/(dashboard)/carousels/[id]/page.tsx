'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Pencil, Trash2, Calendar, Users, CheckCircle2, ImagePlus, ExternalLink, Phone, Copy, MessageCircle, Play } from 'lucide-react'
import { toast } from 'sonner'
import Image from 'next/image'

type Carousel = {
  id: string
  title: string
  publicoAlvo: string
  description?: string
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
  sector?: {
    id: string
    name: string
  }
  contactList?: {
    id: string
    name: string
  }
  createdBy?: {
    id: string
    name: string
    email: string
  }
}

export default function CarouselDetailPage() {
  const router = useRouter()
  const params = useParams()
  const [carousel, setCarousel] = useState<Carousel | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (params.id) {
      fetchCarousel()
    }
  }, [params.id])

  const fetchCarousel = async () => {
    try {
      const response = await fetch(`/api/carousels/${params.id}`)
      if (!response.ok) throw new Error('Falha ao buscar carrossel')
      const data = await response.json()
      setCarousel(data.carousel)
    } catch (error) {
      toast.error('Erro ao carregar carrossel')
    } finally {
      setIsLoading(false)
    }
  }

  const executeCarousel = async () => {
    if (!carousel) return

    if (!carousel.isActive) {
      toast.error('Este carrossel está inativo. Ative o carrossel antes de executá-lo.')
      return
    }

    if (!confirm(`Tem certeza que deseja executar o carrossel "${carousel.title}"?\n\nEste carrossel será enviado para ${carousel.totalContacts} contatos.`)) {
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch(`/api/carousels/${params.id}/execute`, {
        method: 'POST'
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Falha ao executar carrossel')
      }

      const data = await response.json()
      
      toast.success(data.message || 'Carrossel iniciado com sucesso!')
      
      // Atualizar os dados do carrossel
      await fetchCarousel()
    } catch (error: any) {
      toast.error(error.message || 'Erro ao executar carrossel')
    } finally {
      setIsLoading(false)
    }
  }

  const deleteCarousel = async () => {
    if (!confirm('Tem certeza que deseja excluir este carrossel?')) return

    try {
      const response = await fetch(`/api/carousels/${params.id}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('Falha ao excluir carrossel')

      toast.success('Carrossel excluído com sucesso')
      router.push('/carousels')
    } catch (error) {
      toast.error('Erro ao excluir carrossel')
    }
  }

  const getButtonIcon = (type: string) => {
    switch (type) {
      case 'REPLY':
        return MessageCircle
      case 'URL':
        return ExternalLink
      case 'COPY':
        return Copy
      case 'CALL':
        return Phone
      default:
        return MessageCircle
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#001A72] mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando carrossel...</p>
        </div>
      </div>
    )
  }

  if (!carousel) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-gray-600">Carrossel não encontrado</p>
          <Button onClick={() => router.push('/carousels')} className="mt-4">
            Voltar para Carrosséis
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <ImagePlus className="h-8 w-8 text-[#E87722]" />
              {carousel.title}
            </h1>
            <p className="text-gray-600 mt-1">{carousel.publicoAlvo}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {carousel.status !== 'EM_EXECUCAO' && carousel.status !== 'CONCLUIDA' && (
            <Button
              onClick={executeCarousel}
              disabled={isLoading || !carousel.isActive}
              className="bg-green-600 hover:bg-green-700"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Executando...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  Executar Carrossel
                </>
              )}
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => router.push(`/carousels/${carousel.id}/edit`)}
            disabled={carousel.status === 'EM_EXECUCAO'}
          >
            <Pencil className="mr-2 h-4 w-4" />
            Editar
          </Button>
          <Button
            variant="destructive"
            onClick={deleteCarousel}
            disabled={carousel.status === 'EM_EXECUCAO'}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Excluir
          </Button>
        </div>
      </div>

      {/* Status e Informações */}
      <div className="grid gap-6 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Users className="h-8 w-8 mx-auto text-[#001A72] mb-2" />
              <p className="text-2xl font-bold">{carousel.totalContacts}</p>
              <p className="text-sm text-gray-600">Total de Contatos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <CheckCircle2 className="h-8 w-8 mx-auto text-green-600 mb-2" />
              <p className="text-2xl font-bold">{carousel.sentCount}</p>
              <p className="text-sm text-gray-600">Enviados</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <ImagePlus className="h-8 w-8 mx-auto text-[#E87722] mb-2" />
              <p className="text-2xl font-bold">{carousel.carouselData?.cards?.length || 0}</p>
              <p className="text-sm text-gray-600">Cartões</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Calendar className="h-8 w-8 mx-auto text-blue-600 mb-2" />
              <p className="text-sm font-medium">
                {carousel.scheduledDate
                  ? new Date(carousel.scheduledDate).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })
                  : 'Imediato'}
              </p>
              <p className="text-sm text-gray-600">Agendamento</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Informações Gerais */}
      <Card>
        <CardHeader>
          <CardTitle>Informações Gerais</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm text-gray-600">Status</p>
              <Badge className="mt-1">{carousel.status}</Badge>
            </div>
            <div>
              <p className="text-sm text-gray-600">Ativo</p>
              <Badge className="mt-1" variant={carousel.isActive ? "default" : "secondary"}>
                {carousel.isActive ? 'Sim' : 'Não'}
              </Badge>
            </div>
            {carousel.sector && (
              <div>
                <p className="text-sm text-gray-600">Setor</p>
                <p className="font-medium">{carousel.sector.name}</p>
              </div>
            )}
            {carousel.contactList && (
              <div>
                <p className="text-sm text-gray-600">Lista de Contatos</p>
                <p className="font-medium">{carousel.contactList.name}</p>
              </div>
            )}
          </div>
          {carousel.description && (
            <div>
              <p className="text-sm text-gray-600">Descrição</p>
              <p className="mt-1">{carousel.description}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Visualização do Carrossel */}
      <Card>
        <CardHeader>
          <CardTitle>Conteúdo do Carrossel</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Texto Principal */}
          <div>
            <p className="text-sm text-gray-600 mb-2">Texto Principal</p>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="whitespace-pre-wrap">{carousel.carouselData?.text}</p>
            </div>
          </div>

          {/* Cartões */}
          <div className="space-y-6">
            <p className="text-sm text-gray-600">Cartões ({carousel.carouselData?.cards?.length || 0})</p>
            {carousel.carouselData?.cards?.map((card, index) => (
              <Card key={index} className="border-2">
                <CardHeader className="bg-gray-50">
                  <CardTitle className="text-lg">Cartão {index + 1}</CardTitle>
                </CardHeader>
                <CardContent className="pt-6 space-y-4">
                  {/* Imagem */}
                  {card.imageUrl && (
                    <div className="relative w-full aspect-video rounded-lg overflow-hidden">
                      <Image
                        src={card.imageUrl}
                        alt={`Cartão ${index + 1}`}
                        fill
                        className="object-cover"
                      />
                    </div>
                  )}

                  {/* Texto */}
                  <div>
                    <p className="text-sm text-gray-600 mb-2">Texto do Cartão</p>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="whitespace-pre-wrap">{card.text}</p>
                    </div>
                  </div>

                  {/* Botões */}
                  <div>
                    <p className="text-sm text-gray-600 mb-2">Botões ({card.buttons.length})</p>
                    <div className="space-y-2">
                      {card.buttons.map((button, buttonIndex) => {
                        const ButtonIcon = getButtonIcon(button.type)
                        return (
                          <div
                            key={buttonIndex}
                            className="flex items-center justify-between p-3 border rounded-lg bg-white"
                          >
                            <div className="flex items-center gap-3">
                              <ButtonIcon className="h-5 w-5 text-gray-600" />
                              <div>
                                <p className="font-medium">{button.text}</p>
                                <p className="text-sm text-gray-600">
                                  {button.type}: {button.id}
                                </p>
                              </div>
                            </div>
                            <Badge variant="outline">{button.type}</Badge>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Estatísticas (se concluída) */}
      {carousel.status === 'CONCLUIDA' && (
        <Card>
          <CardHeader>
            <CardTitle>Estatísticas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <div>
                <p className="text-sm text-gray-600">Total Enviado</p>
                <p className="text-2xl font-bold">{carousel.sentCount}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Entregues</p>
                <p className="text-2xl font-bold text-green-600">{carousel.deliveredCount}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Falhas</p>
                <p className="text-2xl font-bold text-red-600">{carousel.failedCount}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Taxa de Sucesso</p>
                <p className="text-2xl font-bold text-blue-600">{carousel.successRate.toFixed(1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
