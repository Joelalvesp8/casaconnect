
'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { 
  ArrowLeft, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Send, 
  Download,
  Search,
  RefreshCw
} from 'lucide-react'
import { toast } from 'sonner'

type Dispatch = {
  id: string
  status: 'PENDENTE' | 'ENVIADO' | 'ENTREGUE' | 'FALHADA'
  contactName: string
  contactPhone: string
  sentAt?: string
  deliveredAt?: string
  errorMessage?: string
}

type ReportData = {
  campaign: {
    id: string
    title: string
    type: string
    status: string
    startedAt?: string
    completedAt?: string
  }
  stats: {
    total: number
    enviados: number
    entregues: number
    falhas: number
    pendentes: number
    taxaSucesso: number
  }
  dispatches: Dispatch[]
}

export default function CampaignReportPage() {
  const router = useRouter()
  const params = useParams()
  const [report, setReport] = useState<ReportData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  useEffect(() => {
    fetchReport()
  }, [params.id])

  const fetchReport = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/campaigns/${params.id}/report`)
      if (!response.ok) throw new Error('Falha ao buscar relatório')
      const data = await response.json()
      setReport(data)
    } catch (error) {
      toast.error('Erro ao carregar relatório')
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      ENVIADO: { label: 'Enviado', className: 'bg-blue-100 text-blue-800' },
      ENTREGUE: { label: 'Entregue', className: 'bg-green-100 text-green-800' },
      FALHADA: { label: 'Falha', className: 'bg-red-100 text-red-800' },
      PENDENTE: { label: 'Pendente', className: 'bg-yellow-100 text-yellow-800' },
    }
    const config = statusConfig[status as keyof typeof statusConfig]
    return (
      <Badge className={config?.className || ''}>
        {config?.label || status}
      </Badge>
    )
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ENVIADO':
        return <Send className="h-4 w-4 text-blue-600" />
      case 'ENTREGUE':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'FALHADA':
        return <XCircle className="h-4 w-4 text-red-600" />
      case 'PENDENTE':
        return <Clock className="h-4 w-4 text-yellow-600" />
      default:
        return null
    }
  }

  const exportToCSV = () => {
    if (!report) return

    const headers = ['Nome', 'Telefone', 'Status', 'Data de Envio', 'Erro']
    const rows = filteredDispatches.map(d => [
      d.contactName,
      d.contactPhone || '',
      d.status,
      d.sentAt ? new Date(d.sentAt).toLocaleString('pt-BR') : '',
      d.errorMessage || ''
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `relatorio-${report.campaign.title}-${Date.now()}.csv`
    link.click()

    toast.success('Relatório exportado com sucesso')
  }

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  if (!report) {
    return (
      <div className="p-6">
        <div className="text-center">
          <p className="text-gray-600">Nenhum relatório encontrado</p>
          <Button onClick={() => router.back()} variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
        </div>
      </div>
    )
  }

  const filteredDispatches = report.dispatches.filter(d => {
    const matchesSearch = 
      d.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (d.contactPhone || '').includes(searchTerm)
    
    const matchesFilter = filterStatus === 'all' || d.status === filterStatus

    return matchesSearch && matchesFilter
  })

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Button 
            variant="ghost" 
            onClick={() => router.back()}
            className="mb-2"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">
            Relatório de Disparos
          </h1>
          <p className="text-gray-600 mt-1">
            {report.campaign.title}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchReport}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
          <Button onClick={exportToCSV}>
            <Download className="h-4 w-4 mr-2" />
            Exportar CSV
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{report.stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Enviados</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-600">{report.stats.enviados}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Entregues</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{report.stats.entregues}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Falhas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-red-600">{report.stats.falhas}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Taxa de Sucesso</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{report.stats.taxaSucesso.toFixed(1)}%</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Buscar por nome ou telefone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={filterStatus === 'all' ? 'default' : 'outline'}
                onClick={() => setFilterStatus('all')}
                size="sm"
              >
                Todos ({report.stats.total})
              </Button>
              <Button
                variant={filterStatus === 'ENVIADO' ? 'default' : 'outline'}
                onClick={() => setFilterStatus('ENVIADO')}
                size="sm"
              >
                Enviados ({report.stats.enviados})
              </Button>
              <Button
                variant={filterStatus === 'ENTREGUE' ? 'default' : 'outline'}
                onClick={() => setFilterStatus('ENTREGUE')}
                size="sm"
              >
                Entregues ({report.stats.entregues})
              </Button>
              <Button
                variant={filterStatus === 'FALHADA' ? 'default' : 'outline'}
                onClick={() => setFilterStatus('FALHADA')}
                size="sm"
              >
                Falhas ({report.stats.falhas})
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dispatches Table */}
      <Card>
        <CardHeader>
          <CardTitle>Disparos ({filteredDispatches.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3">Status</th>
                  <th className="text-left p-3">Nome</th>
                  <th className="text-left p-3">Telefone</th>
                  <th className="text-left p-3">Data de Envio</th>
                  <th className="text-left p-3">Erro</th>
                </tr>
              </thead>
              <tbody>
                {filteredDispatches.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center p-8 text-gray-500">
                      Nenhum disparo encontrado
                    </td>
                  </tr>
                ) : (
                  filteredDispatches.map((dispatch) => (
                    <tr key={dispatch.id} className="border-b hover:bg-gray-50">
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(dispatch.status)}
                          {getStatusBadge(dispatch.status)}
                        </div>
                      </td>
                      <td className="p-3">{dispatch.contactName}</td>
                      <td className="p-3">{dispatch.contactPhone || '-'}</td>
                      <td className="p-3">
                        {dispatch.sentAt 
                          ? new Date(dispatch.sentAt).toLocaleString('pt-BR')
                          : '-'
                        }
                      </td>
                      <td className="p-3">
                        {dispatch.errorMessage ? (
                          <span className="text-red-600 text-sm">
                            {dispatch.errorMessage}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
