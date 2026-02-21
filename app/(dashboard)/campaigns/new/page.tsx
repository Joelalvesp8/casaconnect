
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Mail, MessageSquare, ArrowLeft, Send, Calendar, Zap, Upload, FileSpreadsheet, X, CheckCircle, AlertCircle, Pencil, Trash2, CheckSquare, Repeat } from 'lucide-react'
import { toast } from 'sonner'
import { CampaignType, ScheduleType } from '@prisma/client'

interface Contact {
  id: string
  name: string
  email?: string | null
  phone?: string | null
  isValid: boolean
  validationError?: string | null
  metadata?: any
}

export default function NewCampaignPage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [uploadedMedia, setUploadedMedia] = useState<File | null>(null)
  const [mediaPreview, setMediaPreview] = useState<string>('')
  const [mediaType, setMediaType] = useState<'image' | 'video' | 'document' | null>(null)
  const [uploadProgress, setUploadProgress] = useState<string>('')
  const [availableVariables, setAvailableVariables] = useState<string[]>([])
  const [variableDescriptions, setVariableDescriptions] = useState<Record<string, string>>({})
  
  // Estado para lista de contatos
  const [campaignId, setCampaignId] = useState<string>('')
  const [contactListId, setContactListId] = useState<string>('')
  const [contacts, setContacts] = useState<Contact[]>([])
  const [editingContactId, setEditingContactId] = useState<string | null>(null)
  const [editingValues, setEditingValues] = useState<{ name: string; email?: string; phone?: string }>({ name: '' })
  const [isListApproved, setIsListApproved] = useState(false)
  
  // Estados para setores
  const [sectors, setSectors] = useState<Array<{ id: string; name: string; isActive: boolean }>>([])
  const [isLoadingSectors, setIsLoadingSectors] = useState(true)
  
  const [formData, setFormData] = useState({
    title: '',
    publicoAlvo: '',
    description: '',
    type: '' as CampaignType,
    sectorId: '',
    scheduleType: 'IMEDIATO' as ScheduleType,
    scheduledDate: '',
    
    // Recurring fields
    isRecurring: false,
    recurrenceFrequency: 'DIARIO',
    recurrenceDaysOfWeek: [] as number[],
    recurrenceDayOfMonth: 1,
    recurrenceEndDate: '',
    
    // Email fields
    emailSubject: '',
    emailBody: '',
    senderName: '',
    
    // WhatsApp fields
    whatsappMessage: '',
    whatsappImageBase64: '', // Deprecated
    whatsappMediaBase64: '',
    whatsappMediaType: '',
    whatsappMediaName: ''
  })

  // Carregar setores ativos
  useEffect(() => {
    const loadSectors = async () => {
      try {
        setIsLoadingSectors(true)
        const response = await fetch('/api/sectors')
        const data = await response.json()
        
        if (response.ok) {
          // Filtrar apenas setores ativos
          const activeSectors = data.sectors.filter((s: any) => s.isActive)
          setSectors(activeSectors)
        } else {
          console.error('Erro ao carregar setores:', data.error)
        }
      } catch (error) {
        console.error('Erro ao carregar setores:', error)
      } finally {
        setIsLoadingSectors(false)
      }
    }
    
    loadSectors()
  }, [])

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  // Função para processar upload e criar lista temporária
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validar tipo de arquivo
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
      toast.success(`Arquivo "${file.name}" selecionado`)
      
      // Enviar arquivo para API que retorna as variáveis
      try {
        const formDataPreview = new FormData()
        formDataPreview.append('file', file)
        formDataPreview.append('type', formData.type)
        
        const response = await fetch('/api/contact-lists/preview', {
          method: 'POST',
          body: formDataPreview,
        })
        
        if (response.ok) {
          const data = await response.json()
          setAvailableVariables(data.variables || [])
          setVariableDescriptions(data.descriptions || {})
          toast.success(`${data.variables?.length || 0} variáveis encontradas!`)
        } else {
          console.error('Erro ao processar arquivo')
        }
      } catch (error) {
        console.error('Erro ao extrair variáveis:', error)
      }
    }
  }

  // Função para processar a lista ao avançar para etapa 2
  const processContactList = async () => {
    if (!uploadedFile) {
      toast.error('Por favor, selecione um arquivo de contatos')
      return false
    }

    setIsLoading(true)
    setUploadProgress('Criando campanha...')

    try {
      // Preparar dados de recorrência
      let recurrenceConfig = null
      if (formData.isRecurring) {
        recurrenceConfig = {
          frequency: formData.recurrenceFrequency,
          daysOfWeek: formData.recurrenceDaysOfWeek,
          dayOfMonth: formData.recurrenceDayOfMonth,
          endDate: formData.recurrenceEndDate || null
        }
      }

      // 1. Criar campanha
      const campaignResponse = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          scheduleType: formData.isRecurring ? 'RECORRENTE' : formData.scheduleType,
          recurrenceConfig
        }),
      })

      if (!campaignResponse.ok) {
        throw new Error('Falha ao criar campanha')
      }

      const campaignData = await campaignResponse.json()
      const newCampaignId = campaignData.campaign.id
      setCampaignId(newCampaignId)

      // 2. Processar lista de contatos
      setUploadProgress('Processando lista de contatos...')
      
      const formDataUpload = new FormData()
      formDataUpload.append('file', uploadedFile)
      formDataUpload.append('campaignId', newCampaignId)
      formDataUpload.append('type', formData.type)

      const uploadResponse = await fetch('/api/contact-lists/upload', {
        method: 'POST',
        body: formDataUpload,
      })

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json()
        throw new Error(errorData.error || 'Falha ao processar lista')
      }

      const uploadData = await uploadResponse.json()
      setContactListId(uploadData.contactList.id)
      setUploadProgress(`${uploadData.validCount} contatos válidos processados`)

      // 3. Buscar contatos para exibir na etapa 2
      const contactsResponse = await fetch(`/api/contact-lists/${uploadData.contactList.id}/contacts`)
      
      if (contactsResponse.ok) {
        const contactsData = await contactsResponse.json()
        setContacts(contactsData.contacts || [])
        toast.success('Lista processada! Valide os contatos antes de continuar.')
        setCurrentStep(2)
        return true
      } else {
        throw new Error('Falha ao buscar contatos')
      }

    } catch (error) {
      console.error('Erro ao processar lista:', error)
      toast.error(error instanceof Error ? error.message : 'Erro ao processar lista')
      return false
    } finally {
      setIsLoading(false)
    }
  }

  // Função para editar contato
  const handleEditContact = (contact: Contact) => {
    setEditingContactId(contact.id)
    setEditingValues({
      name: contact.name,
      email: contact.email || '',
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
    setCurrentStep(3)
  }

  const removeFile = () => {
    setUploadedFile(null)
    setUploadProgress('')
    setAvailableVariables([])
    setVariableDescriptions({})
  }

  const handleMediaChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Determinar tipo de mídia
      let detectedMediaType: 'image' | 'video' | 'document' | null = null
      
      // Validar tipo de arquivo e determinar categoria
      const imageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
      const videoTypes = ['video/mp4', 'video/3gpp', 'video/quicktime', 'video/x-msvideo', 'video/x-ms-wmv']
      const documentTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'text/plain'
      ]
      
      if (imageTypes.includes(file.type)) {
        detectedMediaType = 'image'
      } else if (videoTypes.includes(file.type)) {
        detectedMediaType = 'video'
      } else if (documentTypes.includes(file.type)) {
        detectedMediaType = 'document'
      } else {
        toast.error('Tipo de arquivo não suportado. Por favor, selecione uma imagem, vídeo ou documento válido.')
        return
      }

      // Validar tamanho (máximo 16MB para WhatsApp)
      const maxSize = 16 * 1024 * 1024
      if (file.size > maxSize) {
        toast.error('O arquivo deve ter no máximo 16MB')
        return
      }
      
      // Converter para base64
      const reader = new FileReader()
      reader.onloadend = () => {
        const base64String = reader.result as string
        setMediaPreview(base64String)
        setUploadedMedia(file)
        setMediaType(detectedMediaType)
        handleInputChange('whatsappMediaBase64', base64String)
        handleInputChange('whatsappMediaType', detectedMediaType)
        handleInputChange('whatsappMediaName', file.name)
        
        const typeLabel = detectedMediaType === 'image' ? 'Imagem' : 
                         detectedMediaType === 'video' ? 'Vídeo' : 'Documento'
        toast.success(`${typeLabel} "${file.name}" selecionado(a)`)
      }
      reader.readAsDataURL(file)
    }
  }

  const removeMedia = () => {
    setUploadedMedia(null)
    setMediaPreview('')
    setMediaType(null)
    handleInputChange('whatsappMediaBase64', '')
    handleInputChange('whatsappMediaType', '')
    handleInputChange('whatsappMediaName', '')
  }

  // Função final para salvar e ativar a campanha
  const handleSubmit = async () => {
    if (!campaignId) {
      toast.error('Erro: Campanha não encontrada')
      return
    }

    setIsLoading(true)
    try {
      // Atualizar campanha com conteúdo e ativar
      const response = await fetch(`/api/campaigns/${campaignId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailSubject: formData.emailSubject,
          emailBody: formData.emailBody,
          senderName: formData.senderName,
          whatsappMessage: formData.whatsappMessage,
          whatsappMedia: formData.whatsappMediaBase64,
          whatsappMediaType: formData.whatsappMediaType,
          whatsappMediaName: formData.whatsappMediaName,
          isActive: true,
          status: 'AGENDADA'
        })
      })

      if (!response.ok) {
        throw new Error('Falha ao finalizar campanha')
      }

      toast.success('Campanha criada e ativada com sucesso!')
      router.push(`/campaigns/${campaignId}`)
    } catch (error) {
      console.error('Erro ao finalizar campanha:', error)
      toast.error(error instanceof Error ? error.message : 'Erro ao finalizar campanha')
    } finally {
      setIsLoading(false)
    }
  }

  const canProceedToStep2 = formData.title && formData.publicoAlvo && formData.type && formData.sectorId && uploadedFile
  const canProceedToStep3 = isListApproved
  const canSubmit = canProceedToStep3 && (
    (formData.type === 'EMAIL' && formData.emailSubject && formData.emailBody) ||
    (formData.type === 'WHATSAPP' && formData.whatsappMessage)
  )

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Nova Campanha</h1>
          <p className="text-gray-600 mt-1">
            Crie uma nova campanha de email ou WhatsApp
          </p>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center space-x-4">
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
          currentStep >= 1 ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'
        }`}>
          <span className={`w-5 h-5 rounded-full text-xs flex items-center justify-center ${
            currentStep >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-600'
          }`}>1</span>
          Configuração
        </div>
        <div className={`w-8 h-0.5 ${currentStep >= 2 ? 'bg-blue-600' : 'bg-gray-300'}`} />
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
          currentStep >= 2 ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'
        }`}>
          <span className={`w-5 h-5 rounded-full text-xs flex items-center justify-center ${
            currentStep >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-600'
          }`}>2</span>
          Validação da Lista
        </div>
        <div className={`w-8 h-0.5 ${currentStep >= 3 ? 'bg-blue-600' : 'bg-gray-300'}`} />
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
          currentStep >= 3 ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'
        }`}>
          <span className={`w-5 h-5 rounded-full text-xs flex items-center justify-center ${
            currentStep >= 3 ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-600'
          }`}>3</span>
          Conteúdo
        </div>
      </div>

      {currentStep === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Configuração da Campanha</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Título da Campanha *</Label>
              <Input
                id="title"
                placeholder="Ex: Promoção Black Friday 2025"
                value={formData.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="publicoAlvo">Público Alvo *</Label>
              <Input
                id="publicoAlvo"
                placeholder="Ex: Clientes Premium, Prospects Qualificados"
                value={formData.publicoAlvo}
                onChange={(e) => handleInputChange('publicoAlvo', e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrição (Opcional)</Label>
              <Textarea
                id="description"
                placeholder="Descreva o objetivo desta campanha..."
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>Tipo de Campanha *</Label>
              <div className="grid grid-cols-2 gap-4">
                <Button
                  type="button"
                  variant={formData.type === 'EMAIL' ? 'default' : 'outline'}
                  className="h-20 flex-col gap-2"
                  onClick={() => handleInputChange('type', 'EMAIL')}
                >
                  <Mail className="h-6 w-6" />
                  <div>
                    <div className="font-medium">Email</div>
                    <div className="text-xs opacity-70">Via Gmail</div>
                  </div>
                </Button>
                <Button
                  type="button"
                  variant={formData.type === 'WHATSAPP' ? 'default' : 'outline'}
                  className="h-20 flex-col gap-2"
                  onClick={() => handleInputChange('type', 'WHATSAPP')}
                >
                  <MessageSquare className="h-6 w-6" />
                  <div>
                    <div className="font-medium">WhatsApp</div>
                    <div className="text-xs opacity-70">Via Uazapi</div>
                  </div>
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="sector">Setor *</Label>
              <Select 
                value={formData.sectorId} 
                onValueChange={(value) => handleInputChange('sectorId', value)}
              >
                <SelectTrigger id="sector">
                  <SelectValue placeholder={isLoadingSectors ? "Carregando setores..." : "Selecione um setor"} />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingSectors ? (
                    <SelectItem value="loading" disabled>Carregando...</SelectItem>
                  ) : sectors.length === 0 ? (
                    <SelectItem value="none" disabled>Nenhum setor disponível</SelectItem>
                  ) : (
                    sectors.map((sector) => (
                      <SelectItem key={sector.id} value={sector.id}>
                        {sector.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {!isLoadingSectors && sectors.length === 0 && (
                <p className="text-sm text-yellow-600">
                  ⚠️ Nenhum setor cadastrado. <a href="/settings" className="underline">Cadastre setores nas configurações</a>.
                </p>
              )}
            </div>

            <Separator />

            <div className="space-y-4">
              <h3 className="font-medium">Agendamento</h3>
              
              <div className="space-y-2">
                <Label>Tipo de Agendamento</Label>
                <div className="flex items-center gap-4">
                  <Button
                    type="button"
                    variant={!formData.isRecurring && formData.scheduleType === 'IMEDIATO' ? 'default' : 'outline'}
                    onClick={() => {
                      handleInputChange('isRecurring', false)
                      handleInputChange('scheduleType', 'IMEDIATO')
                    }}
                    className="flex-1"
                  >
                    <Zap className="h-4 w-4 mr-2" />
                    Imediato
                  </Button>
                  <Button
                    type="button"
                    variant={!formData.isRecurring && formData.scheduleType === 'AGENDADO_UNICO' ? 'default' : 'outline'}
                    onClick={() => {
                      handleInputChange('isRecurring', false)
                      handleInputChange('scheduleType', 'AGENDADO_UNICO')
                    }}
                    className="flex-1"
                  >
                    <Calendar className="h-4 w-4 mr-2" />
                    Agendado
                  </Button>
                  <Button
                    type="button"
                    variant={formData.isRecurring ? 'default' : 'outline'}
                    onClick={() => handleInputChange('isRecurring', true)}
                    className="flex-1"
                  >
                    <Repeat className="h-4 w-4 mr-2" />
                    Recorrente
                  </Button>
                </div>
              </div>

              {!formData.isRecurring && formData.scheduleType === 'AGENDADO_UNICO' && (
                <div className="space-y-2">
                  <Label htmlFor="scheduledDate">Data e Hora</Label>
                  <Input
                    id="scheduledDate"
                    type="datetime-local"
                    value={formData.scheduledDate}
                    onChange={(e) => handleInputChange('scheduledDate', e.target.value)}
                  />
                </div>
              )}

              {formData.isRecurring && (
                <>
                  <div className="space-y-2">
                    <Label>Frequência</Label>
                    <Select 
                      value={formData.recurrenceFrequency} 
                      onValueChange={(value) => handleInputChange('recurrenceFrequency', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="DIARIO">Diário</SelectItem>
                        <SelectItem value="SEMANAL">Semanal</SelectItem>
                        <SelectItem value="MENSAL">Mensal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {formData.recurrenceFrequency === 'SEMANAL' && (
                    <div className="space-y-2">
                      <Label>Dias da Semana</Label>
                      <div className="flex flex-wrap gap-2">
                        {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day, index) => (
                          <Button
                            key={index}
                            type="button"
                            size="sm"
                            variant={formData.recurrenceDaysOfWeek.includes(index) ? 'default' : 'outline'}
                            onClick={() => {
                              const days = formData.recurrenceDaysOfWeek
                              if (days.includes(index)) {
                                handleInputChange('recurrenceDaysOfWeek', days.filter(d => d !== index))
                              } else {
                                handleInputChange('recurrenceDaysOfWeek', [...days, index])
                              }
                            }}
                          >
                            {day}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {formData.recurrenceFrequency === 'MENSAL' && (
                    <div className="space-y-2">
                      <Label htmlFor="dayOfMonth">Dia do Mês</Label>
                      <Input
                        id="dayOfMonth"
                        type="number"
                        min="1"
                        max="31"
                        value={formData.recurrenceDayOfMonth}
                        onChange={(e) => handleInputChange('recurrenceDayOfMonth', parseInt(e.target.value))}
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="scheduledDate">Data/Hora da Primeira Execução</Label>
                    <Input
                      id="scheduledDate"
                      type="datetime-local"
                      value={formData.scheduledDate}
                      onChange={(e) => handleInputChange('scheduledDate', e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="recurrenceEndDate">Data Final (Opcional)</Label>
                    <Input
                      id="recurrenceEndDate"
                      type="date"
                      value={formData.recurrenceEndDate}
                      onChange={(e) => handleInputChange('recurrenceEndDate', e.target.value)}
                    />
                    <p className="text-xs text-gray-500">
                      Deixe em branco para recorrência indefinida
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-900">
                ⚡ <strong>Intervalo Automático:</strong> O sistema enviará mensagens com intervalos randômicos entre 5 e 10 segundos para maior naturalidade.
              </p>
            </div>

            <Separator />

            {/* Upload de Lista de Contatos */}
            <div className="space-y-4">
              <div>
                <h3 className="font-medium mb-2">Lista de Contatos</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Faça upload de um arquivo Excel (.xlsx, .xls) ou CSV com a lista de contatos.
                  {formData.type === 'EMAIL' && ' O arquivo deve conter as colunas: nome e email.'}
                  {formData.type === 'WHATSAPP' && ' O arquivo deve conter as colunas: nome e telefone.'}
                </p>
              </div>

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
            </div>

            <div className="pt-4">
              <Button 
                onClick={processContactList}
                disabled={!canProceedToStep2 || isLoading}
                className="w-full"
              >
                {isLoading ? uploadProgress || 'Processando...' : 'Próximo: Validar Lista de Contatos'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {currentStep === 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckSquare className="h-5 w-5" />
              Validação da Lista de Contatos
            </CardTitle>
            <p className="text-sm text-gray-600">
              Revise, edite ou remova contatos antes de criar o conteúdo da campanha
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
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
                      {formData.type === 'EMAIL' && (
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Email
                        </th>
                      )}
                      {formData.type === 'WHATSAPP' && (
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Telefone
                        </th>
                      )}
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
                          {formData.type === 'EMAIL' && (
                            <td className="px-4 py-3">
                              {editingContactId === contact.id ? (
                                <Input
                                  value={editingValues.email}
                                  onChange={(e) => setEditingValues(prev => ({ ...prev, email: e.target.value }))}
                                  type="email"
                                  className="max-w-xs"
                                />
                              ) : (
                                <span className="text-sm text-gray-900">{contact.email || '-'}</span>
                              )}
                            </td>
                          )}
                          {formData.type === 'WHATSAPP' && (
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
                          )}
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
                onClick={() => setCurrentStep(1)}
                className="flex-1"
                disabled={isLoading}
              >
                Voltar
              </Button>
              <Button 
                onClick={handleApproveList}
                disabled={isLoading || contacts.filter(c => c.isValid).length === 0}
                className="flex-1"
              >
                <CheckSquare className="h-4 w-4 mr-2" />
                Aprovar Lista e Continuar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {currentStep === 3 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {formData.type === 'EMAIL' ? <Mail className="h-5 w-5" /> : <MessageSquare className="h-5 w-5" />}
              Conteúdo da {formData.type === 'EMAIL' ? 'Mensagem de Email' : 'Mensagem WhatsApp'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {formData.type === 'EMAIL' && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="senderName">Nome do Remetente</Label>
                  <Input
                    id="senderName"
                    placeholder="Marketing Empresa"
                    value={formData.senderName}
                    onChange={(e) => handleInputChange('senderName', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="emailSubject">Assunto do Email *</Label>
                  <Input
                    id="emailSubject"
                    placeholder="🔥 Oferta especial só para você!"
                    value={formData.emailSubject}
                    onChange={(e) => handleInputChange('emailSubject', e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="emailBody">Corpo do Email *</Label>
                  <Textarea
                    id="emailBody"
                    placeholder="Olá {{nome}},&#10;&#10;Temos uma oferta especial para você!&#10;&#10;Atenciosamente,&#10;Equipe de Marketing"
                    value={formData.emailBody}
                    onChange={(e) => handleInputChange('emailBody', e.target.value)}
                    rows={8}
                    required
                  />
                  <p className="text-xs text-gray-500">
                    Use <code>{'{{nome}}'}</code> e <code>{'{{email}}'}</code> para personalização
                  </p>

                  {/* Mostrar variáveis disponíveis se houver lista carregada */}
                  {availableVariables.length > 0 && (
                    <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-sm font-medium text-blue-900 mb-2">
                        📋 Variáveis Disponíveis da Lista:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {availableVariables.map((variable) => (
                          <button
                            key={variable}
                            type="button"
                            onClick={() => {
                              const cursorPos = document.getElementById('emailBody') as HTMLTextAreaElement
                              const startPos = cursorPos?.selectionStart || 0
                              const endPos = cursorPos?.selectionEnd || 0
                              const text = formData.emailBody
                              const before = text.substring(0, startPos)
                              const after = text.substring(endPos)
                              const newText = before + `{{${variable}}}` + after
                              handleInputChange('emailBody', newText)
                              
                              // Reposicionar cursor
                              setTimeout(() => {
                                if (cursorPos) {
                                  cursorPos.focus()
                                  cursorPos.setSelectionRange(
                                    startPos + variable.length + 4,
                                    startPos + variable.length + 4
                                  )
                                }
                              }, 0)
                            }}
                            className="px-2 py-1 bg-white border border-blue-300 rounded text-xs hover:bg-blue-100 transition-colors"
                            title={variableDescriptions[variable] || variable}
                          >
                            <code className="text-blue-700">{'{{' + variable + '}}'}</code>
                          </button>
                        ))}
                      </div>
                      <p className="text-xs text-blue-700 mt-2">
                        💡 Clique em uma variável para inseri-la na mensagem
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}

            {formData.type === 'WHATSAPP' && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="whatsappMessage">Mensagem WhatsApp *</Label>
                  <Textarea
                    id="whatsappMessage"
                    placeholder="Olá {{nome}}! 👋 Temos uma novidade especial para você..."
                    value={formData.whatsappMessage}
                    onChange={(e) => handleInputChange('whatsappMessage', e.target.value)}
                    rows={6}
                    maxLength={4096}
                    required
                  />
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Use <code>{'{{nome}}'}</code> e <code>{'{{telefone}}'}</code> para personalização</span>
                    <span>{formData.whatsappMessage.length}/4096</span>
                  </div>
                  
                  {/* Mostrar variáveis disponíveis se houver lista carregada */}
                  {availableVariables.length > 0 && (
                    <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-sm font-medium text-blue-900 mb-2">
                        📋 Variáveis Disponíveis da Lista:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {availableVariables.map((variable) => (
                          <button
                            key={variable}
                            type="button"
                            onClick={() => {
                              const cursorPos = document.getElementById('whatsappMessage') as HTMLTextAreaElement
                              const startPos = cursorPos?.selectionStart || 0
                              const endPos = cursorPos?.selectionEnd || 0
                              const text = formData.whatsappMessage
                              const before = text.substring(0, startPos)
                              const after = text.substring(endPos)
                              const newText = before + `{{${variable}}}` + after
                              handleInputChange('whatsappMessage', newText)
                              
                              // Reposicionar cursor
                              setTimeout(() => {
                                if (cursorPos) {
                                  cursorPos.focus()
                                  cursorPos.setSelectionRange(
                                    startPos + variable.length + 4,
                                    startPos + variable.length + 4
                                  )
                                }
                              }, 0)
                            }}
                            className="px-2 py-1 bg-white border border-blue-300 rounded text-xs hover:bg-blue-100 transition-colors"
                            title={variableDescriptions[variable] || variable}
                          >
                            <code className="text-blue-700">{'{{' + variable + '}}'}</code>
                          </button>
                        ))}
                      </div>
                      <p className="text-xs text-blue-700 mt-2">
                        💡 Clique em uma variável para inseri-la na mensagem
                      </p>
                    </div>
                  )}
                </div>

                <Separator />

                {/* Upload de Mídia para WhatsApp */}
                <div className="space-y-2">
                  <Label>Mídia (Opcional)</Label>
                  <p className="text-xs text-gray-500 mb-2">
                    Adicione uma imagem, vídeo ou documento à mensagem do WhatsApp (máximo 16MB)
                  </p>
                  
                  {!uploadedMedia ? (
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
                      <label htmlFor="media-upload" className="cursor-pointer">
                        <div className="flex flex-col items-center gap-2">
                          <div className="p-2 bg-blue-50 rounded-full">
                            <Upload className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-700">
                              Clique para selecionar um arquivo
                            </p>
                            <div className="text-xs text-gray-500 mt-2 space-y-1">
                              <p><strong>Imagens:</strong> JPG, PNG, GIF, WEBP</p>
                              <p><strong>Vídeos:</strong> MP4, 3GP, MOV, AVI</p>
                              <p><strong>Documentos:</strong> PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT</p>
                              <p className="mt-1">Tamanho máximo: 16MB</p>
                            </div>
                          </div>
                        </div>
                        <input
                          id="media-upload"
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,video/mp4,video/3gpp,video/quicktime,video/x-msvideo,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/plain"
                          onChange={handleMediaChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                  ) : (
                    <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                      <div className="flex items-start gap-4">
                        {/* Preview para imagens */}
                        {mediaType === 'image' && mediaPreview && (
                          <div className="relative w-32 h-32 rounded-lg overflow-hidden border border-gray-200">
                            <img 
                              src={mediaPreview} 
                              alt="Preview" 
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        
                        {/* Preview para vídeos */}
                        {mediaType === 'video' && mediaPreview && (
                          <div className="relative w-32 h-32 rounded-lg overflow-hidden border border-gray-200">
                            <video 
                              src={mediaPreview} 
                              className="w-full h-full object-cover"
                              controls
                            />
                          </div>
                        )}
                        
                        {/* Ícone para documentos */}
                        {mediaType === 'document' && (
                          <div className="w-32 h-32 rounded-lg border border-gray-200 bg-gray-100 flex items-center justify-center">
                            <FileSpreadsheet className="h-12 w-12 text-gray-400" />
                          </div>
                        )}
                        
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="secondary" className="text-xs">
                              {mediaType === 'image' ? '📷 Imagem' : 
                               mediaType === 'video' ? '🎥 Vídeo' : 
                               '📄 Documento'}
                            </Badge>
                          </div>
                          <p className="text-sm font-medium text-gray-900">{uploadedMedia.name}</p>
                          <p className="text-xs text-gray-500">
                            {(uploadedMedia.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={removeMedia}
                            disabled={isLoading}
                            className="mt-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <X className="h-4 w-4 mr-1" />
                            Remover arquivo
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="flex gap-3 pt-4">
              <Button 
                variant="outline" 
                onClick={() => setCurrentStep(2)}
                className="flex-1"
                disabled={isLoading}
              >
                Voltar
              </Button>
              <Button 
                onClick={handleSubmit}
                disabled={!canSubmit || isLoading}
                className="flex-1"
              >
                <Send className="h-4 w-4 mr-2" />
                {isLoading ? 'Criando...' : 'Criar e Ativar Campanha'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
