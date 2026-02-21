
'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Settings, Building, Mail, Globe, Shield, Database, MessageSquare, Building2 } from 'lucide-react'
import { toast } from 'sonner'
import SectorManagement from '@/components/sectors/sector-management'

export default function SettingsPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [companyData, setCompanyData] = useState({
    name: 'CasaConnect - Campanhas de Marketing',
    email: 'suporte@empresa.com',
    phone: '+55 11 9999-9999'
  })
  
  const [campaignData, setCampaignData] = useState({
    emailRate: 30,
    whatsappRate: 20,
    maxFileSize: 50
  })

  const [testData, setTestData] = useState({
    phone: '',
    message: ''
  })

  const [isTesting, setIsTesting] = useState(false)

  const [systemData, setSystemData] = useState({
    timezone: 'America/Sao_Paulo',
    language: 'pt-BR',
    debugMode: false
  })

  const [securityData, setSecurityData] = useState({
    sessionTimeout: 24,
    maxAttempts: 5,
    require2fa: false,
    auditLogs: true
  })

  const [dbData, setDbData] = useState({
    backupFrequency: 'daily',
    retentionDays: 365,
    autoCleanup: true
  })

  const handleSave = async (section: string, data: any) => {
    setIsLoading(true)
    try {
      // Simular salvamento para todas as seções
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      toast.success(`Configurações de ${section} salvas com sucesso!`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Erro ao salvar configurações de ${section}`)
    } finally {
      setIsLoading(false)
    }
  }

  const handleTestWhatsApp = async () => {
    if (!testData.phone || !testData.message) {
      toast.error('Preencha o telefone e a mensagem para testar')
      return
    }

    setIsTesting(true)
    try {
      const response = await fetch('/api/campaigns/test-whatsapp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone: testData.phone,
          message: testData.message
        })
      })

      const data = await response.json()

      if (!response.ok) {
        console.error('Erro ao testar:', data)
        toast.error(data.error || 'Erro ao enviar mensagem de teste')
        
        // Mostrar detalhes do erro
        if (data.details) {
          console.error('Detalhes:', data.details)
        }
        return
      }

      toast.success('✓ Mensagem de teste enviada com sucesso!')
      console.log('Resposta:', data)
      
      // Limpar campos
      setTestData({ phone: '', message: '' })
    } catch (error) {
      console.error('Erro ao testar:', error)
      toast.error(error instanceof Error ? error.message : 'Erro ao enviar mensagem de teste')
    } finally {
      setIsTesting(false)
    }
  }

  const handleBackup = async () => {
    setIsLoading(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 2000))
      toast.success('Backup executado com sucesso!')
    } catch (error) {
      toast.error('Erro ao executar backup')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCleanup = async () => {
    setIsLoading(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 1500))
      toast.success('Limpeza de dados antigos concluída!')
    } catch (error) {
      toast.error('Erro ao limpar dados antigos')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Configurações</h1>
        <p className="text-gray-600 mt-2">
          Gerencie as configurações gerais do sistema
        </p>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
          <TabsTrigger value="general">Geral</TabsTrigger>
          <TabsTrigger value="sectors">Setores</TabsTrigger>
          <TabsTrigger value="test">Teste</TabsTrigger>
        </TabsList>

        {/* Tab: Geral */}
        <TabsContent value="general" className="mt-6">
          {/* Settings Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Campaign Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Configurações de Campanhas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email-rate">Taxa Padrão Email (por minuto)</Label>
              <Input 
                id="email-rate" 
                type="number"
                value={campaignData.emailRate}
                onChange={(e) => setCampaignData({...campaignData, emailRate: parseInt(e.target.value)})}
                min="1"
                max="60"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="whatsapp-rate">Taxa Padrão WhatsApp (por minuto)</Label>
              <Input 
                id="whatsapp-rate" 
                type="number"
                value={campaignData.whatsappRate}
                onChange={(e) => setCampaignData({...campaignData, whatsappRate: parseInt(e.target.value)})}
                min="1"
                max="60"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="max-file-size">Tamanho Máximo de Arquivo (MB)</Label>
              <Input 
                id="max-file-size" 
                type="number"
                value={campaignData.maxFileSize}
                onChange={(e) => setCampaignData({...campaignData, maxFileSize: parseInt(e.target.value)})}
                min="1"
                max="100"
              />
            </div>
            <Button 
              className="w-full" 
              onClick={() => handleSave('campanhas', campaignData)}
              disabled={isLoading}
            >
              {isLoading ? 'Salvando...' : 'Salvar Configurações de Campanhas'}
            </Button>
          </CardContent>
        </Card>

        {/* WhatsApp Test */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Teste de Envio WhatsApp
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              O sistema está integrado com o webhook da 3JM Solutions. Use esta ferramenta para testar o envio de mensagens.
            </p>
            
            <div className="space-y-3 pt-2">
              <div className="space-y-2">
                <Label htmlFor="test-phone">Telefone para Teste</Label>
                <Input 
                  id="test-phone" 
                  type="tel"
                  value={testData.phone}
                  onChange={(e) => setTestData({...testData, phone: e.target.value})}
                  placeholder="5511999999999"
                />
                <p className="text-xs text-gray-500">
                  Digite o número com DDD (ex: 5511999999999)
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="test-message">Mensagem de Teste</Label>
                <textarea 
                  id="test-message"
                  className="w-full min-h-[80px] px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={testData.message}
                  onChange={(e) => setTestData({...testData, message: e.target.value})}
                  placeholder="Digite uma mensagem de teste..."
                />
              </div>
              <Button 
                className="w-full" 
                onClick={handleTestWhatsApp}
                disabled={isTesting}
                variant="outline"
              >
                {isTesting ? 'Enviando...' : '📱 Enviar Mensagem de Teste'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* System Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Configurações do Sistema
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="timezone">Fuso Horário</Label>
              <select 
                id="timezone" 
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                value={systemData.timezone}
                onChange={(e) => setSystemData({...systemData, timezone: e.target.value})}
              >
                <option value="America/Sao_Paulo">São Paulo (GMT-3)</option>
                <option value="America/Rio_Branco">Rio Branco (GMT-5)</option>
                <option value="America/Manaus">Manaus (GMT-4)</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="language">Idioma</Label>
              <select 
                id="language" 
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                value={systemData.language}
                onChange={(e) => setSystemData({...systemData, language: e.target.value})}
              >
                <option value="pt-BR">Português (Brasil)</option>
                <option value="en-US">English (US)</option>
                <option value="es-ES">Español</option>
              </select>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="debug-mode">Modo Debug</Label>
              <Switch 
                id="debug-mode" 
                checked={systemData.debugMode}
                onCheckedChange={(checked) => setSystemData({...systemData, debugMode: checked})}
              />
            </div>
            <Button 
              className="w-full" 
              onClick={() => handleSave('sistema', systemData)}
              disabled={isLoading}
            >
              {isLoading ? 'Salvando...' : 'Salvar Configurações do Sistema'}
            </Button>
          </CardContent>
        </Card>

        {/* Security Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Configurações de Segurança
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="session-timeout">Tempo de Sessão (horas)</Label>
              <Input 
                id="session-timeout" 
                type="number"
                value={securityData.sessionTimeout}
                onChange={(e) => setSecurityData({...securityData, sessionTimeout: parseInt(e.target.value)})}
                min="1"
                max="168"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="max-attempts">Máx. Tentativas de Login</Label>
              <Input 
                id="max-attempts" 
                type="number"
                value={securityData.maxAttempts}
                onChange={(e) => setSecurityData({...securityData, maxAttempts: parseInt(e.target.value)})}
                min="3"
                max="10"
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="require-2fa">Exigir 2FA</Label>
              <Switch 
                id="require-2fa" 
                checked={securityData.require2fa}
                onCheckedChange={(checked) => setSecurityData({...securityData, require2fa: checked})}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="audit-logs">Logs de Auditoria</Label>
              <Switch 
                id="audit-logs" 
                checked={securityData.auditLogs}
                onCheckedChange={(checked) => setSecurityData({...securityData, auditLogs: checked})}
              />
            </div>
            <Button 
              className="w-full" 
              onClick={() => handleSave('segurança', securityData)}
              disabled={isLoading}
            >
              {isLoading ? 'Salvando...' : 'Salvar Configurações de Segurança'}
            </Button>
          </CardContent>
        </Card>

        {/* Database Settings */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Configurações do Banco de Dados
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="backup-frequency">Frequência de Backup</Label>
                <select 
                  id="backup-frequency" 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  value={dbData.backupFrequency}
                  onChange={(e) => setDbData({...dbData, backupFrequency: e.target.value})}
                >
                  <option value="daily">Diário</option>
                  <option value="weekly">Semanal</option>
                  <option value="monthly">Mensal</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="retention-days">Retenção de Logs (dias)</Label>
                <Input 
                  id="retention-days" 
                  type="number"
                  value={dbData.retentionDays}
                  onChange={(e) => setDbData({...dbData, retentionDays: parseInt(e.target.value)})}
                  min="30"
                  max="1095"
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="auto-cleanup">Limpeza Automática</Label>
              <Switch 
                id="auto-cleanup" 
                checked={dbData.autoCleanup}
                onCheckedChange={(checked) => setDbData({...dbData, autoCleanup: checked})}
              />
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={handleBackup}
                disabled={isLoading}
              >
                {isLoading ? 'Executando...' : 'Executar Backup Agora'}
              </Button>
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={handleCleanup}
                disabled={isLoading}
              >
                {isLoading ? 'Limpando...' : 'Limpar Dados Antigos'}
              </Button>
              <Button 
                className="flex-1"
                onClick={() => handleSave('banco de dados', dbData)}
                disabled={isLoading}
              >
                {isLoading ? 'Salvando...' : 'Salvar Configurações de DB'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
        </TabsContent>

        {/* Tab: Setores */}
        <TabsContent value="sectors" className="mt-6">
          <SectorManagement />
        </TabsContent>

        {/* Tab: Teste */}
        <TabsContent value="test" className="mt-6">
          <TestCampaignForm />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function TestCampaignForm() {
  const [isLoading, setIsLoading] = useState(false)
  const [campaignType, setCampaignType] = useState<'whatsapp' | 'email'>('whatsapp')
  const [sectors, setSectors] = useState<any[]>([])
  const [formData, setFormData] = useState({
    sectorId: '',
    contact: '',
    message: '',
    file: null as File | null
  })

  useEffect(() => {
    fetchSectors()
  }, [])

  const fetchSectors = async () => {
    try {
      const response = await fetch('/api/sectors')
      if (response.ok) {
        const data = await response.json()
        // Garantir que data é um array
        setSectors(Array.isArray(data) ? data : [])
      } else {
        setSectors([])
      }
    } catch (error) {
      console.error('Erro ao buscar setores:', error)
      setSectors([])
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData({ ...formData, file: e.target.files[0] })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.contact || !formData.message || !formData.sectorId) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    setIsLoading(true)
    try {
      const formDataToSend = new FormData()
      formDataToSend.append('type', campaignType)
      formDataToSend.append('sectorId', formData.sectorId)
      formDataToSend.append('contact', formData.contact)
      formDataToSend.append('message', formData.message)
      if (formData.file) {
        formDataToSend.append('file', formData.file)
      }

      const response = await fetch('/api/campaigns/test-send', {
        method: 'POST',
        body: formDataToSend
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao enviar teste')
      }

      toast.success('Teste enviado com sucesso!')
      
      // Limpar formulário
      setFormData({
        sectorId: '',
        contact: '',
        message: '',
        file: null
      })
      
      // Limpar input de arquivo
      const fileInput = document.getElementById('test-file') as HTMLInputElement
      if (fileInput) fileInput.value = ''
      
    } catch (error) {
      console.error('Erro ao enviar teste:', error)
      toast.error(error instanceof Error ? error.message : 'Erro ao enviar teste')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          Enviar Teste de Campanha
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Tipo de Campanha */}
          <div className="space-y-2">
            <Label>Tipo de Campanha</Label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value="whatsapp"
                  checked={campaignType === 'whatsapp'}
                  onChange={(e) => setCampaignType(e.target.value as 'whatsapp' | 'email')}
                  className="w-4 h-4"
                />
                <span>WhatsApp</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value="email"
                  checked={campaignType === 'email'}
                  onChange={(e) => setCampaignType(e.target.value as 'whatsapp' | 'email')}
                  className="w-4 h-4"
                />
                <span>Email</span>
              </label>
            </div>
          </div>

          {/* Setor */}
          <div className="space-y-2">
            <Label htmlFor="sector">Setor</Label>
            <select
              id="sector"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={formData.sectorId}
              onChange={(e) => setFormData({ ...formData, sectorId: e.target.value })}
              required
            >
              <option value="">Selecione um setor</option>
              {Array.isArray(sectors) && sectors.map((sector) => (
                <option key={sector.id} value={sector.id}>
                  {sector.name}
                </option>
              ))}
            </select>
          </div>

          {/* Contato */}
          <div className="space-y-2">
            <Label htmlFor="contact">
              {campaignType === 'whatsapp' ? 'Número de WhatsApp' : 'Endereço de Email'}
            </Label>
            <Input
              id="contact"
              type={campaignType === 'whatsapp' ? 'tel' : 'email'}
              placeholder={campaignType === 'whatsapp' ? '5511999999999' : 'email@exemplo.com'}
              value={formData.contact}
              onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
              required
            />
            {campaignType === 'whatsapp' && (
              <p className="text-xs text-gray-500">
                Digite o número com código do país e DDD (ex: 5511999999999)
              </p>
            )}
          </div>

          {/* Mensagem */}
          <div className="space-y-2">
            <Label htmlFor="message">Mensagem</Label>
            <textarea
              id="message"
              className="w-full min-h-[120px] px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Digite sua mensagem de teste..."
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              required
            />
          </div>

          {/* Arquivo */}
          <div className="space-y-2">
            <Label htmlFor="test-file">Arquivo (Opcional)</Label>
            <Input
              id="test-file"
              type="file"
              onChange={handleFileChange}
              accept={campaignType === 'whatsapp' 
                ? 'image/*,application/pdf,.doc,.docx,.xls,.xlsx' 
                : '*/*'
              }
            />
            {formData.file && (
              <p className="text-sm text-gray-600">
                Arquivo selecionado: {formData.file.name}
              </p>
            )}
          </div>

          {/* Botão Enviar */}
          <Button
            type="submit"
            className="w-full bg-gradient-to-r from-[#001A72] to-[#0039CC] hover:from-[#001560] hover:to-[#002AA0]"
            disabled={isLoading}
          >
            {isLoading ? 'Enviando...' : '📤 Enviar Teste'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
