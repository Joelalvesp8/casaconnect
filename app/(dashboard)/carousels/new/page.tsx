
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { ArrowLeft, ArrowRight, Upload, Plus, Trash2, Check, Calendar, FileSpreadsheet, X, Image as ImageIcon, CheckCircle, AlertCircle, Pencil, CheckSquare } from 'lucide-react'
import Image from 'next/image'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'

type ButtonType = 'REPLY' | 'URL' | 'COPY' | 'CALL'

type CarouselButton = {
  type: ButtonType
  text: string
  id: string
  image: string
  imageFile?: File
  messageText: string
}

type Sector = {
  id: string
  name: string
  phoneNumber: string
  whatsappToken: string
}

type Contact = {
  id: string
  name: string
  email?: string | null
  phone?: string | null
  isValid: boolean
  validationError?: string | null
  metadata?: any
}

type ValidationResult = {
  validContacts: any[]
  invalidContacts: any[]
  totalValid: number
  totalInvalid: number
}

export default function NewCarouselPage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [sectors, setSectors] = useState<Sector[]>([])

  // Passo 1: Informações Básicas
  const [title, setTitle] = useState('')
  const [publicoAlvo, setPublicoAlvo] = useState('')
  const [description, setDescription] = useState('')
  const [sectorId, setSectorId] = useState('')

  // Passo 2: Agendamento
  const [scheduleType, setScheduleType] = useState<'IMEDIATO' | 'AGENDADO_UNICO' | 'RECORRENTE'>('IMEDIATO')
  const [scheduledDate, setScheduledDate] = useState('')
  const [scheduledTime, setScheduledTime] = useState('')
  const [recurrencePattern, setRecurrencePattern] = useState('')
  const [recurrenceInterval, setRecurrenceInterval] = useState('1')

  // Passo 3: Upload de Arquivo
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState<string>('')

  // Passo 4: Validação de Contatos
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null)
  const [contactListId, setContactListId] = useState<string>('')
  const [contacts, setContacts] = useState<Contact[]>([])
  const [editingContactId, setEditingContactId] = useState<string | null>(null)
  const [editingValues, setEditingValues] = useState<{ name: string; phone?: string }>({ name: '' })
  const [isListApproved, setIsListApproved] = useState(false)

  // Passo 5: Configurar Botões
  const [mainText, setMainText] = useState('')
  const [buttons, setButtons] = useState<CarouselButton[]>([])

  useEffect(() => {
    fetchSectors()
  }, [])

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

  // Passo 3: Upload de arquivo
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const validTypes = [
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/csv'
      ]
      
      if (!validTypes.includes(file.type) && !file.name.match(/\.(xlsx|xls|csv)$/i)) {
        toast.error('Por favor, selecione um arquivo Excel (.xlsx, .xls) ou CSV (.csv)')
        return
      }
      
      setUploadedFile(file)
      setUploadProgress('')
      toast.success(`Arquivo "${file.name}" selecionado`)
    }
  }

  const removeFile = () => {
    setUploadedFile(null)
    setUploadProgress('')
    setValidationResult(null)
    setContactListId('')
  }

  // Passo 4: Validar contatos e criar lista temporária
  const validateContacts = async () => {
    if (!uploadedFile) {
      toast.error('Selecione um arquivo primeiro')
      return
    }

    setIsLoading(true)
    try {
      setUploadProgress('Processando lista de contatos...')

      // 1. Criar lista de contatos
      const formDataUpload = new FormData()
      formDataUpload.append('file', uploadedFile)
      formDataUpload.append('type', 'WHATSAPP')

      const uploadResponse = await fetch('/api/contact-lists/upload', {
        method: 'POST',
        body: formDataUpload,
      })

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json()
        throw new Error(errorData.error || 'Falha ao processar lista')
      }

      const uploadData = await uploadResponse.json()
      const newContactListId = uploadData.contactList.id
      setContactListId(newContactListId)
      setUploadProgress(`${uploadData.validCount} contatos válidos processados`)

      // 2. Buscar contatos para exibir
      const contactsResponse = await fetch(`/api/contact-lists/${newContactListId}/contacts`)
      
      if (contactsResponse.ok) {
        const contactsData = await contactsResponse.json()
        setContacts(contactsData.contacts || [])
        
        // Criar resultado de validação para estatísticas
        const validCount = contactsData.contacts.filter((c: Contact) => c.isValid).length
        const invalidCount = contactsData.contacts.filter((c: Contact) => !c.isValid).length
        
        setValidationResult({
          validContacts: contactsData.contacts.filter((c: Contact) => c.isValid),
          invalidContacts: contactsData.contacts.filter((c: Contact) => !c.isValid),
          totalValid: validCount,
          totalInvalid: invalidCount
        })
        
        toast.success('Lista processada! Valide os contatos antes de continuar.')
      } else {
        throw new Error('Falha ao buscar contatos')
      }

    } catch (error: any) {
      toast.error(error.message || 'Erro ao validar contatos')
      setUploadProgress('')
    } finally {
      setIsLoading(false)
    }
  }

  // Funções para editar contato
  const handleEditContact = (contact: Contact) => {
    setEditingContactId(contact.id)
    setEditingValues({
      name: contact.name,
      phone: contact.phone || ''
    })
  }

  // Função para salvar edição
  const handleSaveContact = async (contactId: string) => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/contacts/${contactId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingValues)
      })

      if (!response.ok) {
        throw new Error('Falha ao atualizar contato')
      }

      const data = await response.json()
      
      // Atualizar lista local
      setContacts(prev => prev.map(c => 
        c.id === contactId ? data.contact : c
      ))
      
      setEditingContactId(null)
      toast.success('Contato atualizado com sucesso!')
    } catch (error) {
      toast.error('Erro ao atualizar contato')
    } finally {
      setIsLoading(false)
    }
  }

  // Função para deletar contato
  const handleDeleteContact = async (contactId: string) => {
    if (!confirm('Tem certeza que deseja remover este contato?')) return

    setIsLoading(true)
    try {
      const response = await fetch(`/api/contacts/${contactId}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        throw new Error('Falha ao remover contato')
      }

      setContacts(prev => prev.filter(c => c.id !== contactId))
      toast.success('Contato removido com sucesso!')
    } catch (error) {
      toast.error('Erro ao remover contato')
    } finally {
      setIsLoading(false)
    }
  }

  // Função para aprovar a lista
  const handleApproveList = () => {
    const validContacts = contacts.filter(c => c.isValid)
    
    if (validContacts.length === 0) {
      toast.error('A lista precisa ter pelo menos um contato válido')
      return
    }

    setIsListApproved(true)
    toast.success(`Lista aprovada com ${validContacts.length} contatos válidos!`)
    setCurrentStep(5)
  }

  // Passo 5: Gerenciar botões
  const addButton = () => {
    setButtons([...buttons, {
      type: 'REPLY',
      text: '',
      id: '',
      image: '',
      messageText: ''
    }])
  }

  const removeButton = (index: number) => {
    setButtons(buttons.filter((_, i) => i !== index))
  }

  const updateButton = (index: number, field: keyof CarouselButton, value: any) => {
    const newButtons = [...buttons]
    newButtons[index] = { ...newButtons[index], [field]: value }
    setButtons(newButtons)
  }

  const handleImageUpload = async (index: number, file: File) => {
    if (!file) return

    // Validar tipo de arquivo
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
    if (!validTypes.includes(file.type.toLowerCase())) {
      toast.error('Formato não suportado. Use: JPG, PNG, GIF ou WEBP')
      return
    }

    // Validar tamanho
    const maxSize = 5 * 1024 * 1024 // 5MB
    if (file.size > maxSize) {
      toast.error('Imagem muito grande. Máximo 5MB')
      return
    }

    try {
      // Criar preview da imagem
      const reader = new FileReader()
      
      reader.onloadend = () => {
        const newButtons = [...buttons]
        newButtons[index].imageFile = file
        newButtons[index].image = reader.result as string
        setButtons(newButtons)
        toast.success(`Imagem carregada: ${file.name}`)
      }

      reader.onerror = () => {
        toast.error('Erro ao carregar imagem. Tente novamente.')
      }

      reader.readAsDataURL(file)
    } catch (error) {
      console.error('Erro no upload:', error)
      toast.error('Erro ao processar imagem')
    }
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

  // Navegação entre etapas
  const canGoToStep2 = () => {
    return title && sectorId
  }

  const canGoToStep3 = () => {
    if (scheduleType === 'AGENDADO_UNICO') {
      return scheduledDate && scheduledTime
    }
    if (scheduleType === 'RECORRENTE') {
      return recurrencePattern && recurrenceInterval
    }
    return true
  }

  const canGoToStep4 = () => {
    return uploadedFile !== null
  }

  const canGoToStep5 = () => {
    return isListApproved && contacts.filter(c => c.isValid).length > 0
  }

  const nextStep = async () => {
    if (currentStep === 1 && !canGoToStep2()) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }
    if (currentStep === 2 && !canGoToStep3()) {
      toast.error('Configure o agendamento corretamente')
      return
    }
    if (currentStep === 3 && !canGoToStep4()) {
      toast.error('Faça upload de um arquivo de contatos')
      return
    }
    if (currentStep === 4) {
      if (!validationResult) {
        toast.error('Valide os contatos primeiro')
        return
      }
      // Não avançar automaticamente - usuário precisa aprovar
      toast.info('Revise e aprove a lista de contatos para continuar')
      return
    }

    setCurrentStep(currentStep + 1)
  }

  const prevStep = () => {
    setCurrentStep(currentStep - 1)
  }

  const handleSubmit = async () => {
    setIsLoading(true)

    try {
      // Validações finais
      if (!mainText) {
        toast.error('Preencha o texto principal')
        return
      }

      if (buttons.length === 0) {
        toast.error('Adicione pelo menos um botão')
        return
      }

      // Validar cada botão
      for (let i = 0; i < buttons.length; i++) {
        const button = buttons[i]
        if (!button.messageText) {
          toast.error(`Preencha o texto da mensagem do botão ${i + 1}`)
          return
        }
        if (!button.image && !button.imageFile) {
          toast.error(`Adicione uma imagem ao botão ${i + 1}`)
          return
        }
        if (!button.text || !button.id) {
          toast.error(`Preencha todos os campos do botão ${i + 1}`)
          return
        }
      }

      // Verificar se temos contactListId
      if (!contactListId) {
        toast.error('Erro: Lista de contatos não encontrada')
        return
      }

      // Upload de imagens
      const uploadedButtons = await Promise.all(
        buttons.map(async (button) => {
          let imageUrl = button.image

          if (button.imageFile) {
            try {
              imageUrl = await uploadImage(button.imageFile)
            } catch (error) {
              throw new Error('Erro ao fazer upload da imagem')
            }
          }

          return {
            text: button.messageText,
            image: imageUrl,
            buttons: [{
              type: button.type,
              text: button.text,
              id: button.id
            }]
          }
        })
      )

      // Montar scheduledDate
      let finalScheduledDate = null
      if (scheduleType === 'AGENDADO_UNICO' && scheduledDate && scheduledTime) {
        finalScheduledDate = new Date(`${scheduledDate}T${scheduledTime}:00`)
      }

      const carouselData = {
        text: mainText,
        cards: uploadedButtons
      }

      const response = await fetch('/api/carousels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          publicoAlvo,
          description,
          sectorId,
          contactListId: contactListId,
          carouselData,
          scheduledDate: finalScheduledDate,
          scheduleType,
          recurrencePattern: scheduleType === 'RECORRENTE' ? recurrencePattern : null,
          recurrenceInterval: scheduleType === 'RECORRENTE' ? parseInt(recurrenceInterval) : null,
          isActive: scheduleType !== 'IMEDIATO'
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Erro ao criar carrossel')
      }

      const data = await response.json()
      toast.success('Carrossel criado com sucesso!')
      router.push(`/carousels/${data.carousel.id}`)
    } catch (error: any) {
      toast.error(error.message || 'Erro ao criar carrossel')
    } finally {
      setIsLoading(false)
    }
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

  const steps = [
    { number: 1, title: 'Informações', completed: currentStep > 1 },
    { number: 2, title: 'Agendamento', completed: currentStep > 2 },
    { number: 3, title: 'Upload', completed: currentStep > 3 },
    { number: 4, title: 'Validação', completed: currentStep > 4 },
    { number: 5, title: 'Botões', completed: false }
  ]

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
          <h1 className="text-3xl font-bold text-gray-900">Novo Carrossel</h1>
          <p className="text-gray-600">Crie um carrossel de botões com imagens</p>
        </div>
      </div>

      {/* Steps Indicator */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.number} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    currentStep === step.number
                      ? 'bg-blue-600 text-white'
                      : step.completed
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-200 text-gray-600'
                  }`}>
                    {step.completed ? <Check className="h-5 w-5" /> : step.number}
                  </div>
                  <span className="text-xs mt-2 font-medium">{step.title}</span>
                </div>
                {index < steps.length - 1 && (
                  <div className={`h-1 w-16 mx-2 ${
                    step.completed ? 'bg-green-600' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Step 1: Informações Básicas */}
      {currentStep === 1 && (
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
                  placeholder="Ex: Promoção de Verão"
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
            <div className="space-y-2">
              <Label>Tipo de Campanha</Label>
              <Input value="BOTÃO" disabled className="bg-gray-50" />
              <p className="text-sm text-gray-500">Tipo fixo para carrosséis</p>
            </div>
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
          </CardContent>
        </Card>
      )}

      {/* Step 2: Agendamento */}
      {currentStep === 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Agendamento
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Quando disparar?</Label>
              <Select value={scheduleType} onValueChange={(value: any) => setScheduleType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="IMEDIATO">Enviar Imediatamente</SelectItem>
                  <SelectItem value="AGENDADO_UNICO">Agendar para data específica</SelectItem>
                  <SelectItem value="RECORRENTE">Envio Recorrente</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {scheduleType === 'AGENDADO_UNICO' && (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="scheduledDate">Data *</Label>
                  <Input
                    id="scheduledDate"
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="scheduledTime">Hora *</Label>
                  <Input
                    id="scheduledTime"
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            {scheduleType === 'RECORRENTE' && (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="recurrencePattern">Padrão de Recorrência *</Label>
                  <Select value={recurrencePattern} onValueChange={setRecurrencePattern}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DAILY">Diário</SelectItem>
                      <SelectItem value="WEEKLY">Semanal</SelectItem>
                      <SelectItem value="MONTHLY">Mensal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="recurrenceInterval">Intervalo *</Label>
                  <Input
                    id="recurrenceInterval"
                    type="number"
                    min="1"
                    value={recurrenceInterval}
                    onChange={(e) => setRecurrenceInterval(e.target.value)}
                    placeholder="Ex: 1"
                    required
                  />
                  <p className="text-xs text-gray-500">
                    {recurrencePattern === 'DAILY' && 'Dias entre cada envio'}
                    {recurrencePattern === 'WEEKLY' && 'Semanas entre cada envio'}
                    {recurrencePattern === 'MONTHLY' && 'Meses entre cada envio'}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 3: Upload de Arquivo */}
      {currentStep === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Lista de Contatos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              Faça upload de um arquivo Excel (.xlsx, .xls) ou CSV com a lista de contatos.
              O arquivo deve conter as colunas: <strong>nome</strong> e <strong>telefone</strong>.
            </p>

            {!uploadedFile ? (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
                <label htmlFor="file-upload" className="cursor-pointer">
                  <div className="flex flex-col items-center gap-3">
                    <div className="p-3 bg-blue-50 rounded-full">
                      <Upload className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-700">
                        Clique para selecionar ou arraste o arquivo aqui
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Formatos aceitos: .xlsx, .xls, .csv
                      </p>
                    </div>
                  </div>
                  <input
                    id="file-upload"
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded">
                      <FileSpreadsheet className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{uploadedFile.name}</p>
                      <p className="text-xs text-gray-500">
                        {(uploadedFile.size / 1024).toFixed(2)} KB
                      </p>
                      {uploadProgress && (
                        <p className="text-xs text-green-600 mt-1">{uploadProgress}</p>
                      )}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={removeFile}
                    disabled={isLoading}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 4: Validação de Contatos */}
      {currentStep === 4 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckSquare className="h-5 w-5" />
              Validação da Lista de Contatos
            </CardTitle>
            <p className="text-sm text-gray-600">
              Revise, edite ou remova contatos antes de configurar os botões do carrossel
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {!validationResult ? (
              <div className="text-center py-8">
                <p className="text-gray-600 mb-4">
                  Clique no botão abaixo para processar e validar os contatos do arquivo
                </p>
                <Button
                  onClick={validateContacts}
                  disabled={isLoading || !uploadedFile}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      {uploadProgress || 'Processando...'}
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      Processar e Validar Contatos
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <>
                {/* Estatísticas */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="text-2xl font-bold text-blue-700">{contacts.length}</div>
                    <div className="text-sm text-gray-600">Total de Contatos</div>
                  </div>
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="text-2xl font-bold text-green-700">
                      {contacts.filter(c => c.isValid).length}
                    </div>
                    <div className="text-sm text-gray-600">Contatos Válidos</div>
                  </div>
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <div className="text-2xl font-bold text-red-700">
                      {contacts.filter(c => !c.isValid).length}
                    </div>
                    <div className="text-sm text-gray-600">Contatos Inválidos</div>
                  </div>
                </div>

                <Separator />

                {/* Tabela de Contatos */}
                <div className="border rounded-lg overflow-hidden">
                  <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b sticky top-0">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Status
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Nome
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Telefone
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Ações
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {contacts.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                              Nenhum contato encontrado
                            </td>
                          </tr>
                        ) : (
                          contacts.map((contact) => (
                            <tr key={contact.id} className={!contact.isValid ? 'bg-red-50' : ''}>
                              <td className="px-4 py-3">
                                {contact.isValid ? (
                                  <CheckCircle className="h-5 w-5 text-green-600" />
                                ) : (
                                  <div className="relative group">
                                    <AlertCircle className="h-5 w-5 text-red-600" />
                                    {contact.validationError && (
                                      <div className="absolute left-0 top-6 z-10 hidden group-hover:block bg-gray-900 text-white text-xs rounded px-2 py-1 whitespace-nowrap">
                                        {contact.validationError}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                {editingContactId === contact.id ? (
                                  <Input
                                    value={editingValues.name}
                                    onChange={(e) => setEditingValues(prev => ({ ...prev, name: e.target.value }))}
                                    className="max-w-xs"
                                  />
                                ) : (
                                  <span className="text-sm text-gray-900">{contact.name}</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                {editingContactId === contact.id ? (
                                  <Input
                                    value={editingValues.phone}
                                    onChange={(e) => setEditingValues(prev => ({ ...prev, phone: e.target.value }))}
                                    type="tel"
                                    className="max-w-xs"
                                  />
                                ) : (
                                  <span className="text-sm text-gray-900">{contact.phone || '-'}</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  {editingContactId === contact.id ? (
                                    <>
                                      <Button
                                        size="sm"
                                        variant="default"
                                        onClick={() => handleSaveContact(contact.id)}
                                        disabled={isLoading}
                                      >
                                        Salvar
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => setEditingContactId(null)}
                                        disabled={isLoading}
                                      >
                                        Cancelar
                                      </Button>
                                    </>
                                  ) : (
                                    <>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => handleEditContact(contact)}
                                        disabled={isLoading}
                                      >
                                        <Pencil className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => handleDeleteContact(contact.id)}
                                        disabled={isLoading}
                                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Botões de Navegação */}
                <div className="flex gap-3 pt-4">
                  <Button 
                    variant="outline" 
                    onClick={() => setCurrentStep(3)}
                    className="flex-1"
                    disabled={isLoading}
                  >
                    Voltar
                  </Button>
                  <Button 
                    onClick={handleApproveList}
                    disabled={isLoading || contacts.filter(c => c.isValid).length === 0}
                    className="flex-1 bg-gradient-to-r from-[#001A72] to-[#002199] hover:from-[#002199] hover:to-[#001A72]"
                  >
                    <CheckSquare className="h-4 w-4 mr-2" />
                    Aprovar Lista e Continuar
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 5: Configurar Botões */}
      {currentStep === 5 && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Texto Principal</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={mainText}
                onChange={(e) => setMainText(e.target.value)}
                placeholder="Digite o texto principal que aparecerá antes dos botões..."
                rows={3}
                required
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Botões do Carrossel</CardTitle>
                <Button type="button" onClick={addButton} size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Adicionar Botão
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {buttons.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                  <ImageIcon className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600 mb-4">Nenhum botão adicionado</p>
                  <Button type="button" onClick={addButton} variant="outline">
                    <Plus className="mr-2 h-4 w-4" />
                    Adicionar Primeiro Botão
                  </Button>
                </div>
              ) : (
                buttons.map((button, index) => (
                  <Card key={index} className="border-2">
                    <CardHeader className="bg-gray-50">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">Botão {index + 1}</CardTitle>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => removeButton(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-4">
                      {/* Texto da Mensagem */}
                      <div className="space-y-2">
                        <Label>Texto da Mensagem *</Label>
                        <Textarea
                          value={button.messageText}
                          onChange={(e) => updateButton(index, 'messageText', e.target.value)}
                          placeholder="Ex: Confira nossa promoção especial!"
                          rows={2}
                          required
                        />
                      </div>

                      {/* Imagem */}
                      <div className="space-y-2">
                        <Label>Imagem *</Label>
                        {button.image ? (
                          <div className="relative w-full aspect-video rounded-lg overflow-hidden border-2">
                            <Image
                              src={button.image}
                              alt={`Botão ${index + 1}`}
                              fill
                              className="object-cover"
                            />
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              className="absolute top-2 right-2"
                              onClick={() => {
                                const newButtons = [...buttons]
                                newButtons[index].image = ''
                                newButtons[index].imageFile = undefined
                                setButtons(newButtons)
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
                                if (file) handleImageUpload(index, file)
                              }}
                              className="hidden"
                              id={`image-${index}`}
                            />
                            <label htmlFor={`image-${index}`} className="cursor-pointer">
                              <Upload className="h-10 w-10 mx-auto text-gray-400 mb-2" />
                              <p className="text-gray-600">Clique para fazer upload</p>
                              <p className="text-sm text-gray-500">PNG, JPG até 5MB</p>
                            </label>
                          </div>
                        )}
                      </div>

                      {/* Tipo de Botão */}
                      <div className="space-y-2">
                        <Label>Tipo de Botão *</Label>
                        <Select
                          value={button.type}
                          onValueChange={(value) => updateButton(index, 'type', value)}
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
                      </div>

                      {/* Texto do Botão */}
                      <div className="space-y-2">
                        <Label>Texto do Botão *</Label>
                        <Input
                          value={button.text}
                          onChange={(e) => updateButton(index, 'text', e.target.value)}
                          placeholder="Ex: Comprar Agora"
                          required
                        />
                      </div>

                      {/* ID/Valor do Botão */}
                      <div className="space-y-2">
                        <Label>{getButtonLabel(button.type)} *</Label>
                        <Input
                          value={button.id}
                          onChange={(e) => updateButton(index, 'id', e.target.value)}
                          placeholder={getButtonPlaceholder(button.type)}
                          required
                        />
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex justify-between gap-4">
        {currentStep > 1 && (
          <Button
            type="button"
            variant="outline"
            onClick={prevStep}
            disabled={isLoading}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar
          </Button>
        )}
        {currentStep < 5 ? (
          <Button
            type="button"
            onClick={nextStep}
            disabled={isLoading}
            className="ml-auto bg-gradient-to-r from-[#001A72] to-[#002199] hover:from-[#002199] hover:to-[#001A72]"
          >
            Próximo
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        ) : (
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isLoading}
            className="ml-auto bg-gradient-to-r from-[#001A72] to-[#002199] hover:from-[#002199] hover:to-[#001A72]"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Criando...
              </>
            ) : (
              <>
                <Check className="mr-2 h-4 w-4" />
                Criar Carrossel
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  )
}
