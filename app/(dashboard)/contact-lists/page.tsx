'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Search, Upload, Eye, Copy, Trash2, Download, MoreVertical, Mail, MessageSquare } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

type ContactList = {
  id: string
  name: string
  description?: string
  type: 'EMAIL' | 'WHATSAPP'
  totalCount: number
  validCount: number
  fileName?: string
  createdAt: string
}

export default function ContactListsPage() {
  const router = useRouter()
  const [contactLists, setContactLists] = useState<ContactList[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [uploadData, setUploadData] = useState({
    name: '',
    description: '',
    type: 'EMAIL' as 'EMAIL' | 'WHATSAPP',
    file: null as File | null
  })

  useEffect(() => {
    fetchContactLists()
  }, [])

  const fetchContactLists = async () => {
    try {
      const response = await fetch('/api/contact-lists')
      if (!response.ok) throw new Error('Falha ao buscar listas')
      const data = await response.json()
      setContactLists(data.contactLists || [])
    } catch (error) {
      toast.error('Erro ao carregar listas de contatos')
    } finally {
      setIsLoading(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploadData(prev => ({ ...prev, file }))
    }
  }

  const handleUpload = async () => {
    if (!uploadData.name || !uploadData.file) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }

    const formData = new FormData()
    formData.append('name', uploadData.name)
    formData.append('description', uploadData.description)
    formData.append('type', uploadData.type)
    formData.append('file', uploadData.file)

    try {
      const response = await fetch('/api/contact-lists/upload', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) throw new Error('Falha ao fazer upload')
      
      toast.success('Lista carregada com sucesso')
      setIsUploadOpen(false)
      setUploadData({ name: '', description: '', type: 'EMAIL', file: null })
      fetchContactLists()
    } catch (error) {
      toast.error('Erro ao fazer upload da lista')
    }
  }

  const handleDelete = async (listId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta lista?')) return
    
    try {
      const response = await fetch(`/api/contact-lists/${listId}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error('Falha ao excluir lista')
      toast.success('Lista excluída com sucesso')
      fetchContactLists()
    } catch (error) {
      toast.error('Erro ao excluir lista')
    }
  }

  const handleExport = async (listId: string) => {
    try {
      const response = await fetch(`/api/contact-lists/${listId}/export`)
      if (!response.ok) throw new Error('Falha ao exportar lista')
      
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `contacts-${listId}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
      
      toast.success('Lista exportada com sucesso')
    } catch (error) {
      toast.error('Erro ao exportar lista')
    }
  }

  const filteredLists = contactLists.filter(list =>
    list.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Listas de Contatos</h1>
          <p className="text-gray-600 mt-1">
            Gerencie suas listas de contatos
          </p>
        </div>
        <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
          <DialogTrigger asChild>
            <Button>
              <Upload className="h-4 w-4 mr-2" />
              Carregar Lista
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Carregar Nova Lista de Contatos</DialogTitle>
              <DialogDescription>
                Faça upload de um arquivo CSV ou XLSX com seus contatos
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Nome da Lista *</Label>
                <Input
                  id="name"
                  value={uploadData.name}
                  onChange={(e) => setUploadData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ex: Clientes Premium"
                />
              </div>
              <div>
                <Label htmlFor="description">Descrição</Label>
                <Input
                  id="description"
                  value={uploadData.description}
                  onChange={(e) => setUploadData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Opcional"
                />
              </div>
              <div>
                <Label htmlFor="type">Tipo de Contato *</Label>
                <Select value={uploadData.type} onValueChange={(value: 'EMAIL' | 'WHATSAPP') => setUploadData(prev => ({ ...prev, type: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EMAIL">Email</SelectItem>
                    <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="file">Arquivo CSV/XLSX *</Label>
                <Input
                  id="file"
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileChange}
                />
                <p className="text-sm text-gray-500 mt-1">
                  O arquivo deve conter colunas: nome, {uploadData.type === 'EMAIL' ? 'email' : 'telefone'}
                </p>
              </div>
              <Button onClick={handleUpload} className="w-full">
                Carregar Lista
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Buscar listas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Contact Lists Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            {filteredLists.length} {filteredLists.length === 1 ? 'lista' : 'listas'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Carregando listas...</div>
          ) : filteredLists.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              Nenhuma lista encontrada
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Total de Contatos</TableHead>
                  <TableHead>Contatos Válidos</TableHead>
                  <TableHead>Taxa de Validade</TableHead>
                  <TableHead>Data de Criação</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLists.map((list) => {
                  const validityRate = list.totalCount > 0 
                    ? (list.validCount / list.totalCount) * 100 
                    : 0

                  return (
                    <TableRow key={list.id}>
                      <TableCell className="font-medium">
                        <div>
                          <p>{list.name}</p>
                          {list.description && (
                            <p className="text-sm text-gray-500">{list.description}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {list.type === 'EMAIL' ? (
                            <>
                              <Mail className="h-4 w-4 text-blue-600" />
                              <span>Email</span>
                            </>
                          ) : (
                            <>
                              <MessageSquare className="h-4 w-4 text-green-600" />
                              <span>WhatsApp</span>
                            </>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{list.totalCount}</TableCell>
                      <TableCell>{list.validCount}</TableCell>
                      <TableCell>
                        <Badge variant={validityRate >= 90 ? 'default' : validityRate >= 70 ? 'secondary' : 'destructive'}>
                          {validityRate.toFixed(1)}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(list.createdAt).toLocaleDateString('pt-BR')}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleExport(list.id)}>
                              <Download className="h-4 w-4 mr-2" />
                              Exportar
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleDelete(list.id)}
                              className="text-red-600"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Excluir
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
