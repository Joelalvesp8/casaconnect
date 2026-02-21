
'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Building2, Plus, Pencil, Trash2, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Switch } from '@/components/ui/switch'

interface Sector {
  id: string
  name: string
  phone: string
  token: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  _count?: {
    campaigns: number
  }
}

export default function SectorManagement() {
  const [sectors, setSectors] = useState<Sector[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedSector, setSelectedSector] = useState<Sector | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    token: ''
  })

  useEffect(() => {
    loadSectors()
  }, [])

  const loadSectors = async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/sectors')
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Erro ao carregar setores')
      }
      
      setSectors(data.sectors || [])
    } catch (error) {
      console.error('Erro ao carregar setores:', error)
      toast.error(error instanceof Error ? error.message : 'Erro ao carregar setores')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreate = async () => {
    if (!formData.name || !formData.phone || !formData.token) {
      toast.error('Preencha todos os campos')
      return
    }

    try {
      setIsLoading(true)
      const response = await fetch('/api/sectors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao criar setor')
      }

      toast.success('Setor criado com sucesso!')
      setIsCreateDialogOpen(false)
      setFormData({ name: '', phone: '', token: '' })
      loadSectors()
    } catch (error) {
      console.error('Erro ao criar setor:', error)
      toast.error(error instanceof Error ? error.message : 'Erro ao criar setor')
    } finally {
      setIsLoading(false)
    }
  }

  const handleEdit = async () => {
    if (!selectedSector || !formData.name || !formData.phone || !formData.token) {
      toast.error('Preencha todos os campos')
      return
    }

    try {
      setIsLoading(true)
      const response = await fetch(`/api/sectors/${selectedSector.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao atualizar setor')
      }

      toast.success('Setor atualizado com sucesso!')
      setIsEditDialogOpen(false)
      setSelectedSector(null)
      setFormData({ name: '', phone: '', token: '' })
      loadSectors()
    } catch (error) {
      console.error('Erro ao atualizar setor:', error)
      toast.error(error instanceof Error ? error.message : 'Erro ao atualizar setor')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedSector) return

    try {
      setIsLoading(true)
      const response = await fetch(`/api/sectors/${selectedSector.id}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao deletar setor')
      }

      toast.success('Setor deletado com sucesso!')
      setIsDeleteDialogOpen(false)
      setSelectedSector(null)
      loadSectors()
    } catch (error) {
      console.error('Erro ao deletar setor:', error)
      toast.error(error instanceof Error ? error.message : 'Erro ao deletar setor')
    } finally {
      setIsLoading(false)
    }
  }

  const handleToggleActive = async (sector: Sector) => {
    try {
      const response = await fetch(`/api/sectors/${sector.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !sector.isActive })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao atualizar setor')
      }

      toast.success(`Setor ${!sector.isActive ? 'ativado' : 'desativado'} com sucesso!`)
      loadSectors()
    } catch (error) {
      console.error('Erro ao atualizar setor:', error)
      toast.error(error instanceof Error ? error.message : 'Erro ao atualizar setor')
    }
  }

  const openEditDialog = (sector: Sector) => {
    setSelectedSector(sector)
    setFormData({
      name: sector.name,
      phone: sector.phone,
      token: sector.token
    })
    setIsEditDialogOpen(true)
  }

  const openDeleteDialog = (sector: Sector) => {
    setSelectedSector(sector)
    setIsDeleteDialogOpen(true)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Gerenciar Setores
          </CardTitle>
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Setor
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-gray-600 mb-4">
          Configure os setores da sua organização. Cada campanha será associada a um setor específico,
          e os dados do setor (nome, telefone e token) serão enviados no JSON do webhook.
        </p>

        {isLoading && sectors.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            Carregando setores...
          </div>
        ) : sectors.length === 0 ? (
          <div className="text-center py-8">
            <Building2 className="h-12 w-12 mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600 mb-4">Nenhum setor cadastrado</p>
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Criar Primeiro Setor
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {sectors.map((sector) => (
              <div
                key={sector.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-gray-900">{sector.name}</h3>
                    <Badge variant={sector.isActive ? 'default' : 'secondary'}>
                      {sector.isActive ? 'Ativo' : 'Inativo'}
                    </Badge>
                    {sector._count && sector._count.campaigns > 0 && (
                      <Badge variant="outline">
                        {sector._count.campaigns} campanha(s)
                      </Badge>
                    )}
                  </div>
                  <div className="text-sm text-gray-600 space-y-1">
                    <div>📞 Telefone: {sector.phone}</div>
                    <div>🔑 Token: {sector.token.substring(0, 20)}...</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`active-${sector.id}`} className="text-sm">
                      {sector.isActive ? 'Ativo' : 'Inativo'}
                    </Label>
                    <Switch
                      id={`active-${sector.id}`}
                      checked={sector.isActive}
                      onCheckedChange={() => handleToggleActive(sector)}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditDialog(sector)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openDeleteDialog(sector)}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Dialog */}
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Novo Setor</DialogTitle>
              <DialogDescription>
                Preencha os dados do setor. Estes dados serão enviados no JSON do webhook junto com cada campanha.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="create-name">Nome do Setor *</Label>
                <Input
                  id="create-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Setor A, Marketing, Vendas..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-phone">Telefone do Setor *</Label>
                <Input
                  id="create-phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="Ex: 5511999999999"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-token">Token do Setor *</Label>
                <Input
                  id="create-token"
                  value={formData.token}
                  onChange={(e) => setFormData({ ...formData, token: e.target.value })}
                  placeholder="Ex: abc123xyz..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleCreate} disabled={isLoading}>
                {isLoading ? 'Criando...' : 'Criar Setor'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Editar Setor</DialogTitle>
              <DialogDescription>
                Atualize os dados do setor.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Nome do Setor *</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Setor A, Marketing, Vendas..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Telefone do Setor *</Label>
                <Input
                  id="edit-phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="Ex: 5511999999999"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-token">Token do Setor *</Label>
                <Input
                  id="edit-token"
                  value={formData.token}
                  onChange={(e) => setFormData({ ...formData, token: e.target.value })}
                  placeholder="Ex: abc123xyz..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleEdit} disabled={isLoading}>
                {isLoading ? 'Salvando...' : 'Salvar Alterações'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirmar Exclusão</DialogTitle>
              <DialogDescription>
                Tem certeza que deseja deletar o setor "{selectedSector?.name}"?
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <div className="flex items-start gap-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-yellow-800">
                  <p className="font-medium mb-1">Atenção!</p>
                  <p>
                    Esta ação não pode ser desfeita. O setor só poderá ser excluído se não houver campanhas associadas.
                  </p>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={handleDelete} disabled={isLoading}>
                {isLoading ? 'Deletando...' : 'Deletar Setor'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}
