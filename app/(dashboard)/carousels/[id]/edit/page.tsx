'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { ArrowLeft, Plus, Trash2, Upload, ImagePlus, Save, Calendar } from 'lucide-react'
import Image from 'next/image'
import { Switch } from '@/components/ui/switch'

type ButtonType = 'REPLY' | 'URL' | 'COPY' | 'CALL'

type CarouselButton = {
  type: ButtonType
  text: string
  id: string
}

type CarouselCard = {
  text: string
  imageUrl: string
  imageFile?: File
  buttons: CarouselButton[]
}

type Sector = {
  id: string
  name: string
  phoneNumber: string
  whatsappToken: string
}

type ContactList = {
  id: string
  name: string
  _count: {
    contacts: number
  }
}

export default function EditCarouselPage() {
  const router = useRouter()
  const params = useParams()
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [sectors, setSectors] = useState<Sector[]>([])
  const [contactLists, setContactLists] = useState<ContactList[]>([])
  
  const [title, setTitle] = useState('')
  const [publicoAlvo, setPublicoAlvo] = useState('')
  const [description, setDescription] = useState('')
  const [sectorId, setSectorId] = useState('')
  const [contactListId, setContactListId] = useState('')
  const [mainText, setMainText] = useState('')
  const [cards, setCards] = useState<CarouselCard[]>([])
  const [scheduledDate, setScheduledDate] = useState('')
  const [scheduledTime, setScheduledTime] = useState('')
  const [isActive, setIsActive] = useState(false)

  useEffect(() => {
    fetchSectors()
    fetchContactLists()
    if (params.id) {
      fetchCarousel()
    }
  }, [params.id])

  const fetchCarousel = async () => {
    try {
      const response = await fetch(`/api/carousels/${params.id}`)
      if (!response.ok) throw new Error('Falha ao buscar carrossel')
      const data = await response.json()
      const carousel = data.carousel
      
      setTitle(carousel.title || '')
      setPublicoAlvo(carousel.publicoAlvo || '')
      setDescription(carousel.description || '')
      setSectorId(carousel.sectorId || '')
      setContactListId(carousel.contactListId || '')
      setMainText(carousel.carouselData?.text || '')
      setIsActive(carousel.isActive || false)
      
      if (carousel.scheduledDate) {
        const date = new Date(carousel.scheduledDate)
        setScheduledDate(date.toISOString().split('T')[0])
        setScheduledTime(date.toTimeString().slice(0, 5))
      }
      
      if (carousel.carouselData?.cards) {
        setCards(carousel.carouselData.cards.map((card: any) => ({
          text: card.text,
          imageUrl: card.imageUrl,
          buttons: card.buttons
        })))
      }
    } catch (error) {
      toast.error('Erro ao carregar carrossel')
    } finally {
      setIsLoadingData(false)
    }
  }

  const fetchSectors = async () => {
    try {
      const response = await fetch('/api/sectors')
      if (!response.ok) throw new Error('Falha ao buscar setores')
      const data = await response.json()
      setSectors(data.sectors || [])
    } catch (error) {
      toast.error('Erro ao carregar setores')
    }
  }

  const fetchContactLists = async () => {
    try {
      const response = await fetch('/api/contact-lists')
      if (!response.ok) throw new Error('Falha ao buscar listas')
      const data = await response.json()
      setContactLists(data.lists || [])
    } catch (error) {
      toast.error('Erro ao carregar listas de contatos')
    }
  }

  const addCard = () => {
    setCards([...cards, {
      text: '',
      imageUrl: '',
      buttons: []
    }])
  }

  const removeCard = (index: number) => {
    setCards(cards.filter((_, i) => i !== index))
  }

  const updateCard = (index: number, field: keyof CarouselCard, value: any) => {
    const newCards = [...cards]
    newCards[index] = { ...newCards[index], [field]: value }
    setCards(newCards)
  }

  const handleImageUpload = async (index: number, file: File) => {
    if (!file) return

    // Validar tipo de arquivo
    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, selecione apenas imagens')
      return
    }

    // Validar tamanho (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Imagem muito grande. Máximo 5MB')
      return
    }

    // Armazenar file temporariamente
    const newCards = [...cards]
    newCards[index].imageFile = file
    newCards[index].imageUrl = URL.createObjectURL(file)
    setCards(newCards)
  }

  const addButton = (cardIndex: number) => {
    const newCards = [...cards]
    newCards[cardIndex].buttons.push({
      type: 'REPLY',
      text: '',
      id: ''
    })
    setCards(newCards)
  }

  const removeButton = (cardIndex: number, buttonIndex: number) => {
    const newCards = [...cards]
    newCards[cardIndex].buttons = newCards[cardIndex].buttons.filter((_, i) => i !== buttonIndex)
    setCards(newCards)
  }

  const updateButton = (cardIndex: number, buttonIndex: number, field: keyof CarouselButton, value: any) => {
    const newCards = [...cards]
    newCards[cardIndex].buttons[buttonIndex] = {
      ...newCards[cardIndex].buttons[buttonIndex],
      [field]: value
    }
    setCards(newCards)
  }

  const uploadImage = async (file: File): Promise<string> => {
    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch('/api/campaigns/upload', {
      method: 'POST',
      body: formData
    })

    if (!response.ok) throw new Error('Falha ao fazer upload da imagem')

    const data = await response.json()
    return data.cloud_storage_path
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      // Validações
      if (!title || !sectorId || !contactListId || !mainText) {
        toast.error('Preencha todos os campos obrigatórios')
        return
      }

      if (cards.length === 0) {
        toast.error('Adicione pelo menos um cartão ao carrossel')
        return
      }

      // Validar cada cartão
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i]
        if (!card.text) {
          toast.error(`Preencha o texto do cartão ${i + 1}`)
          return
        }
        if (!card.imageUrl && !card.imageFile) {
          toast.error(`Adicione uma imagem ao cartão ${i + 1}`)
          return
        }
        if (card.buttons.length === 0) {
          toast.error(`Adicione pelo menos um botão ao cartão ${i + 1}`)
          return
        }
        // Validar botões
        for (let j = 0; j < card.buttons.length; j++) {
          const button = card.buttons[j]
          if (!button.text || !button.id) {
            toast.error(`Preencha todos os campos do botão ${j + 1} no cartão ${i + 1}`)
            return
          }
        }
      }

      // Upload de imagens e construir carouselData
      const uploadedCards = await Promise.all(
        cards.map(async (card) => {
          let imageUrl = card.imageUrl

          // Se tem imageFile, fazer upload
          if (card.imageFile) {
            try {
              imageUrl = await uploadImage(card.imageFile)
            } catch (error) {
              throw new Error('Erro ao fazer upload da imagem')
            }
          }

          return {
            text: card.text,
            imageUrl,
            buttons: card.buttons
          }
        })
      )

      // Montar scheduledDate se fornecido
      let finalScheduledDate = null
      if (scheduledDate && scheduledTime) {
        finalScheduledDate = new Date(`${scheduledDate}T${scheduledTime}:00`)
      }

      const carouselData = {
        text: mainText,
        cards: uploadedCards
      }

      const response = await fetch(`/api/carousels/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          publicoAlvo,
          description,
          sectorId,
          contactListId,
          carouselData,
          scheduledDate: finalScheduledDate,
          scheduleType: finalScheduledDate ? 'AGENDADO_UNICO' : 'IMEDIATO',
          isActive
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Erro ao atualizar carrossel')
      }

      const data = await response.json()
      toast.success('Carrossel atualizado com sucesso!')
      router.push(`/carousels/${params.id}`)
    } catch (error: any) {
      toast.error(error.message || 'Erro ao atualizar carrossel')
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoadingData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#001A72] mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando carrossel...</p>
        </div>
      </div>
    )
  }

  const getButtonPlaceholder = (type: ButtonType) => {
    switch (type) {
      case 'REPLY':
        return 'Texto que será enviado como resposta'
      case 'URL':
        return 'https://exemplo.com'
      case 'COPY':
        return 'Texto que será copiado'
      case 'CALL':
        return '5511999999999'
      default:
        return ''
    }
  }

  const getButtonLabel = (type: ButtonType) => {
    switch (type) {
      case 'REPLY':
        return 'Texto da Resposta'
      case 'URL':
        return 'URL do Link'
      case 'COPY':
        return 'Texto para Copiar'
      case 'CALL':
        return 'Número de Telefone'
      default:
        return 'Valor'
    }
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Editar Carrossel</h1>
          <p className="text-gray-600">Edite o carrossel de mídia com botões interativos</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Informações Básicas */}
        <Card>
          <CardHeader>
            <CardTitle>Informações Básicas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="title">Título *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Produtos em Destaque"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="publicoAlvo">Público-Alvo</Label>
                <Input
                  id="publicoAlvo"
                  value={publicoAlvo}
                  onChange={(e) => setPublicoAlvo(e.target.value)}
                  placeholder="Ex: Clientes Premium"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva o objetivo deste carrossel"
                rows={3}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="sectorId">Setor *</Label>
                <Select value={sectorId} onValueChange={setSectorId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o setor" />
                  </SelectTrigger>
                  <SelectContent>
                    {sectors.map((sector) => (
                      <SelectItem key={sector.id} value={sector.id}>
                        {sector.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactListId">Lista de Contatos *</Label>
                <Select value={contactListId} onValueChange={setContactListId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a lista" />
                  </SelectTrigger>
                  <SelectContent>
                    {contactLists.map((list) => (
                      <SelectItem key={list.id} value={list.id}>
                        {list.name} ({list._count.contacts} contatos)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mainText">Texto Principal *</Label>
              <Textarea
                id="mainText"
                value={mainText}
                onChange={(e) => setMainText(e.target.value)}
                placeholder="Ex: Nossos Produtos em Destaque"
                rows={2}
                required
              />
              <p className="text-sm text-gray-500">Este texto aparecerá antes dos cartões do carrossel</p>
            </div>
          </CardContent>
        </Card>

        {/* Agendamento */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Agendamento
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="scheduledDate">Data</Label>
                <Input
                  id="scheduledDate"
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="scheduledTime">Hora</Label>
                <Input
                  id="scheduledTime"
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                />
              </div>
            </div>
            {scheduledDate && scheduledTime && (
              <div className="flex items-center space-x-2">
                <Switch
                  id="isActive"
                  checked={isActive}
                  onCheckedChange={setIsActive}
                />
                <Label htmlFor="isActive">Ativar carrossel agendado</Label>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cartões do Carrossel */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Cartões do Carrossel</CardTitle>
              <Button type="button" onClick={addCard} size="sm">
                <Plus className="mr-2 h-4 w-4" />
                Adicionar Cartão
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {cards.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed rounded-lg">
                <ImagePlus className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-600 mb-4">Nenhum cartão adicionado</p>
                <Button type="button" onClick={addCard} variant="outline">
                  <Plus className="mr-2 h-4 w-4" />
                  Adicionar Primeiro Cartão
                </Button>
              </div>
            ) : (
              cards.map((card, cardIndex) => (
                <Card key={cardIndex} className="border-2">
                  <CardHeader className="bg-gray-50">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Cartão {cardIndex + 1}</CardTitle>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => removeCard(cardIndex)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-4">
                    {/* Imagem */}
                    <div className="space-y-2">
                      <Label>Imagem *</Label>
                      {card.imageUrl ? (
                        <div className="relative w-full aspect-video rounded-lg overflow-hidden border-2">
                          <Image
                            src={card.imageUrl}
                            alt={`Cartão ${cardIndex + 1}`}
                            fill
                            className="object-cover"
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            className="absolute top-2 right-2"
                            onClick={() => {
                              const newCards = [...cards]
                              newCards[cardIndex].imageUrl = ''
                              newCards[cardIndex].imageFile = undefined
                              setCards(newCards)
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="border-2 border-dashed rounded-lg p-8 text-center">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) handleImageUpload(cardIndex, file)
                            }}
                            className="hidden"
                            id={`image-${cardIndex}`}
                          />
                          <label htmlFor={`image-${cardIndex}`} className="cursor-pointer">
                            <Upload className="h-10 w-10 mx-auto text-gray-400 mb-2" />
                            <p className="text-gray-600">Clique para fazer upload</p>
                            <p className="text-sm text-gray-500">PNG, JPG até 5MB</p>
                          </label>
                        </div>
                      )}
                    </div>

                    {/* Texto do Cartão */}
                    <div className="space-y-2">
                      <Label>Texto do Cartão *</Label>
                      <Textarea
                        value={card.text}
                        onChange={(e) => updateCard(cardIndex, 'text', e.target.value)}
                        placeholder="Ex: Smartphone XYZ\nO mais avançado smartphone da linha"
                        rows={3}
                        required
                      />
                    </div>

                    {/* Botões */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label>Botões</Label>
                        <Button
                          type="button"
                          onClick={() => addButton(cardIndex)}
                          size="sm"
                          variant="outline"
                        >
                          <Plus className="mr-2 h-4 w-4" />
                          Adicionar Botão
                        </Button>
                      </div>

                      {card.buttons.length === 0 ? (
                        <p className="text-sm text-gray-500 text-center py-4 border rounded-lg">
                          Nenhum botão adicionado
                        </p>
                      ) : (
                        <div className="space-y-4">
                          {card.buttons.map((button, buttonIndex) => (
                            <div key={buttonIndex} className="p-4 border rounded-lg space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="font-medium text-sm">Botão {buttonIndex + 1}</span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeButton(cardIndex, buttonIndex)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                              
                              <div className="grid gap-3">
                                <div className="space-y-2">
                                  <Label>Tipo de Botão</Label>
                                  <Select
                                    value={button.type}
                                    onValueChange={(value) => updateButton(cardIndex, buttonIndex, 'type', value)}
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="REPLY">REPLY - Resposta Rápida</SelectItem>
                                      <SelectItem value="URL">URL - Link</SelectItem>
                                      <SelectItem value="COPY">COPY - Copiar Texto</SelectItem>
                                      <SelectItem value="CALL">CALL - Realizar Chamada</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <div className="text-xs text-gray-500 space-y-1 bg-gray-50 p-2 rounded">
                                    {button.type === 'REPLY' && (
                                      <p>• Quando clicado, envia o valor como resposta ao chat</p>
                                    )}
                                    {button.type === 'URL' && (
                                      <p>• Quando clicado, abre a URL especificada</p>
                                    )}
                                    {button.type === 'COPY' && (
                                      <p>• Quando clicado, copia o texto para a área de transferência</p>
                                    )}
                                    {button.type === 'CALL' && (
                                      <p>• Quando clicado, inicia uma chamada telefônica</p>
                                    )}
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  <Label>Texto do Botão</Label>
                                  <Input
                                    value={button.text}
                                    onChange={(e) => updateButton(cardIndex, buttonIndex, 'text', e.target.value)}
                                    placeholder="Ex: Comprar Agora"
                                    required
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>{getButtonLabel(button.type)}</Label>
                                  <Input
                                    value={button.id}
                                    onChange={(e) => updateButton(cardIndex, buttonIndex, 'id', e.target.value)}
                                    placeholder={getButtonPlaceholder(button.type)}
                                    required
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </CardContent>
        </Card>

        {/* Ações */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={isLoading}
            className="bg-gradient-to-r from-[#001A72] to-[#002199] hover:from-[#002199] hover:to-[#001A72]"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Salvando...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Salvar Alterações
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
