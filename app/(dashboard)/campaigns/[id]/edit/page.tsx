

'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Mail, MessageSquare, ArrowLeft, Save, Calendar, Zap, Upload, X, Repeat } from 'lucide-react'
import { toast } from 'sonner'
import { CampaignType, ScheduleType } from '@prisma/client'

export default function EditCampaignPage() {
  const router = useRouter()
  const params = useParams()
  const campaignId = params?.id as string
  const [isLoading, setIsLoading] = useState(false)
  const [isFetching, setIsFetching] = useState(true)
  const [uploadedImage, setUploadedImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string>('')
  
  const [formData, setFormData] = useState({
    title: '',
    publicoAlvo: '',
    description: '',
    type: '' as CampaignType,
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
    whatsappImageBase64: ''
  })

  useEffect(() => {
    if (campaignId) {
      fetchCampaign()
    }
  }, [campaignId])

  const fetchCampaign = async () => {
    try {
      setIsFetching(true)
      const response = await fetch(`/api/campaigns/${campaignId}`)
      if (!response.ok) throw new Error('Falha ao buscar campanha')
      
      const data = await response.json()
      const campaign = data.campaign
      
      // Verificar se pode editar
      if (campaign.status !== 'RASCUNHO') {
        toast.error('Apenas campanhas em rascunho podem ser editadas')
        router.push(`/campaigns/${campaignId}`)
        return
      }

      // Converter data UTC para formato datetime-local
      let scheduledDateLocal = ''
      if (campaign.scheduledDate) {
        const date = new Date(campaign.scheduledDate)
        scheduledDateLocal = new Date(date.getTime() - (date.getTimezoneOffset() * 60000))
          .toISOString()
          .slice(0, 16)
      }

      // Parse recurrence config
      const recurrenceConfig = campaign.recurrenceConfig || {}
      
      setFormData({
        title: campaign.title || '',
        publicoAlvo: campaign.publicoAlvo || '',
        description: campaign.description || '',
        type: campaign.type,
        scheduleType: campaign.scheduleType,
        scheduledDate: scheduledDateLocal,
        
        // Recurring
        isRecurring: campaign.scheduleType === 'RECORRENTE',
        recurrenceFrequency: recurrenceConfig.frequency || 'DIARIO',
        recurrenceDaysOfWeek: recurrenceConfig.daysOfWeek || [],
        recurrenceDayOfMonth: recurrenceConfig.dayOfMonth || 1,
        recurrenceEndDate: recurrenceConfig.endDate || '',
        
        emailSubject: campaign.emailSubject || '',
        emailBody: campaign.emailBody || '',
        senderName: campaign.senderName || '',
        
        whatsappMessage: campaign.whatsappMessage || '',
        whatsappImageBase64: campaign.whatsappImage || ''
      })
      
      if (campaign.whatsappImage) {
        setImagePreview(campaign.whatsappImage)
      }
    } catch (error) {
      console.error('Erro ao buscar campanha:', error)
      toast.error('Erro ao carregar campanha')
      router.push('/campaigns')
    } finally {
      setIsFetching(false)
    }
  }

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
      
      if (!validTypes.includes(file.type)) {
        toast.error('Por favor, selecione uma imagem válida (JPG, PNG, GIF, WEBP)')
        return
      }

      if (file.size > 5 * 1024 * 1024) {
        toast.error('A imagem deve ter no máximo 5MB')
        return
      }
      
      const reader = new FileReader()
      reader.onloadend = () => {
        const base64String = reader.result as string
        setImagePreview(base64String)
        setUploadedImage(file)
        handleInputChange('whatsappImageBase64', base64String)
        toast.success(`Imagem "${file.name}" selecionada`)
      }
      reader.readAsDataURL(file)
    }
  }

  const removeImage = () => {
    setUploadedImage(null)
    setImagePreview('')
    handleInputChange('whatsappImageBase64', '')
  }

  const handleSubmit = async () => {
    if (!formData.title || !formData.publicoAlvo) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    // Validar conteúdo
    if (formData.type === 'EMAIL' && (!formData.emailSubject || !formData.emailBody)) {
      toast.error('Preencha o assunto e corpo do email')
      return
    }

    if (formData.type === 'WHATSAPP' && !formData.whatsappMessage) {
      toast.error('Preencha a mensagem do WhatsApp')
      return
    }

    setIsLoading(true)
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

      const response = await fetch(`/api/campaigns/${campaignId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title,
          publicoAlvo: formData.publicoAlvo,
          description: formData.description,
          scheduleType: formData.isRecurring ? 'RECORRENTE' : formData.scheduleType,
          scheduledDate: formData.scheduledDate || null,
          recurrenceConfig,
          
          emailSubject: formData.emailSubject,
          emailBody: formData.emailBody,
          senderName: formData.senderName,
          
          whatsappMessage: formData.whatsappMessage,
          whatsappImage: formData.whatsappImageBase64
        })
      })

      if (!response.ok) {
        throw new Error('Falha ao atualizar campanha')
      }

      toast.success('Campanha atualizada com sucesso!')
      router.push(`/campaigns/${campaignId}`)
    } catch (error) {
      console.error('Erro ao atualizar campanha:', error)
      toast.error(error instanceof Error ? error.message : 'Erro ao atualizar campanha')
    } finally {
      setIsLoading(false)
    }
  }

  if (isFetching) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#001A72] mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando campanha...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Editar Campanha</h1>
          <p className="text-gray-600 mt-1">
            Edite os detalhes da sua campanha em rascunho
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {formData.type === 'EMAIL' ? <Mail className="h-5 w-5" /> : <MessageSquare className="h-5 w-5" />}
            Configurações da Campanha
          </CardTitle>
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

          <Separator />

          {/* Agendamento */}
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

          {/* Conteúdo */}
          <h3 className="font-medium">Conteúdo da Mensagem</h3>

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
              </div>

              <Separator />

              <div className="space-y-2">
                <Label>Imagem (Opcional)</Label>
                <p className="text-xs text-gray-500 mb-2">
                  Adicione uma imagem à mensagem do WhatsApp (máximo 5MB)
                </p>
                
                {!imagePreview ? (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
                    <label htmlFor="image-upload" className="cursor-pointer">
                      <div className="flex flex-col items-center gap-2">
                        <div className="p-2 bg-blue-50 rounded-full">
                          <Upload className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">
                            Clique para selecionar uma imagem
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            JPG, PNG, GIF, WEBP (máx. 5MB)
                          </p>
                        </div>
                      </div>
                      <input
                        id="image-upload"
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                        onChange={handleImageChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                ) : (
                  <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                    <div className="flex items-start gap-4">
                      <div className="relative w-32 h-32 rounded-lg overflow-hidden border border-gray-200">
                        <img 
                          src={imagePreview} 
                          alt="Preview" 
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">
                          {uploadedImage?.name || 'Imagem atual'}
                        </p>
                        {uploadedImage && (
                          <p className="text-xs text-gray-500">
                            {(uploadedImage.size / 1024).toFixed(2)} KB
                          </p>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={removeImage}
                          disabled={isLoading}
                          className="mt-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <X className="h-4 w-4 mr-1" />
                          Remover imagem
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
              onClick={() => router.back()}
              className="flex-1"
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={isLoading}
              className="flex-1"
            >
              <Save className="h-4 w-4 mr-2" />
              {isLoading ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
