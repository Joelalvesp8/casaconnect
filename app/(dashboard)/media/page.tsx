
'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { toast } from 'react-hot-toast'
import { 
  Image as ImageIcon, 
  FileVideo, 
  FileText, 
  Trash2, 
  Download, 
  Search, 
  Filter,
  HardDrive,
  Files,
  AlertTriangle
} from 'lucide-react'
import Image from 'next/image'

interface Media {
  id: string
  fileName: string
  s3Key: string
  fileType: string
  mimeType: string
  fileSize: number
  uploadedBy: string
  uploadedAt: string
  usageCount: number
  lastUsedAt: string | null
  tags: string[]
  description: string | null
  uploadedByUser: {
    name: string
    email: string
  }
}

interface Stats {
  totalFiles: number
  totalSize: number
  unusedFiles: number
}

export default function MediaLibraryPage() {
  const { data: session } = useSession()
  const [medias, setMedias] = useState<Media[]>([])
  const [stats, setStats] = useState<Stats>({ totalFiles: 0, totalSize: 0, unusedFiles: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [showUnusedOnly, setShowUnusedOnly] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false)
  const [selectedMedia, setSelectedMedia] = useState<Media | null>(null)

  useEffect(() => {
    loadMedias()
  }, [filterType, showUnusedOnly])

  const loadMedias = async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      
      if (filterType !== 'all') {
        params.append('fileType', filterType)
      }
      
      if (searchTerm) {
        params.append('search', searchTerm)
      }
      
      if (showUnusedOnly) {
        params.append('unusedOnly', 'true')
      }

      const queryString = params.toString()
      const url = queryString ? '/api/media?' + queryString : '/api/media'
      const response = await fetch(url)
      const data = await response.json()

      if (response.ok) {
        setMedias(data.medias)
        setStats(data.stats)
      } else {
        toast.error('Erro ao carregar mídias')
      }
    } catch (error) {
      console.error('Erro:', error)
      toast.error('Erro ao carregar mídias')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSearch = () => {
    loadMedias()
  }

  const handleDelete = async () => {
    if (!selectedMedia) return

    try {
      const response = await fetch('/api/media?id=' + selectedMedia.id, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('Mídia excluída com sucesso')
        loadMedias()
        setDeleteDialogOpen(false)
        setSelectedMedia(null)
      } else {
        toast.error(data.error || 'Erro ao excluir mídia')
      }
    } catch (error) {
      console.error('Erro:', error)
      toast.error('Erro ao excluir mídia')
    }
  }

  const handleBulkDelete = async () => {
    try {
      const response = await fetch('/api/media/bulk-delete', {
        method: 'DELETE'
      })

      const data = await response.json()

      if (response.ok) {
        toast.success(data.message)
        loadMedias()
        setBulkDeleteDialogOpen(false)
      } else {
        toast.error(data.error || 'Erro ao excluir mídias')
      }
    } catch (error) {
      console.error('Erro:', error)
      toast.error('Erro ao excluir mídias')
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
  }

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleDateString('pt-BR') + ' ' + date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  }

  const getFileIcon = (fileType: string) => {
    switch (fileType) {
      case 'image':
        return <ImageIcon className="h-5 w-5" />
      case 'video':
        return <FileVideo className="h-5 w-5" />
      case 'document':
        return <FileText className="h-5 w-5" />
      default:
        return <Files className="h-5 w-5" />
    }
  }

  const downloadFile = async (media: Media) => {
    try {
      const s3KeyEncoded = encodeURIComponent(media.s3Key)
      const response = await fetch('/api/media/download?s3Key=' + s3KeyEncoded)
      const data = await response.json()

      if (response.ok && data.url) {
        window.open(data.url, '_blank')
        toast.success('Download iniciado')
      } else {
        toast.error('Erro ao gerar link de download')
      }
    } catch (error) {
      console.error('Erro:', error)
      toast.error('Erro ao fazer download')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Biblioteca de Mídia</h1>
        <p className="text-muted-foreground mt-2">
          Gerencie todos os arquivos armazenados no sistema
        </p>
      </div>

      {/* Estatísticas */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Arquivos</CardTitle>
            <Files className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalFiles}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Espaço Utilizado</CardTitle>
            <HardDrive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatFileSize(stats.totalSize)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Arquivos Não Utilizados</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.unusedFiles}</div>
            {stats.unusedFiles > 0 && (
              <Button
                variant="destructive"
                size="sm"
                className="mt-2"
                onClick={() => setBulkDeleteDialogOpen(true)}
              >
                Limpar Não Utilizados
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filtros e Busca */}
      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 flex gap-2">
              <Input
                placeholder="Buscar por nome..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              <Button onClick={handleSearch} variant="secondary">
                <Search className="h-4 w-4" />
              </Button>
            </div>

            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="Tipo de arquivo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                <SelectItem value="image">Imagens</SelectItem>
                <SelectItem value="video">Vídeos</SelectItem>
                <SelectItem value="document">Documentos</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant={showUnusedOnly ? "default" : "outline"}
              onClick={() => setShowUnusedOnly(!showUnusedOnly)}
            >
              <Filter className="h-4 w-4 mr-2" />
              {showUnusedOnly ? 'Mostrando não utilizados' : 'Mostrar não utilizados'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Grid de Mídias */}
      <Card>
        <CardHeader>
          <CardTitle>Arquivos ({medias.length})</CardTitle>
          <CardDescription>
            Clique em um arquivo para visualizar detalhes e ações
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-12 text-muted-foreground">
              Carregando...
            </div>
          ) : medias.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              Nenhum arquivo encontrado
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {medias.map((media) => {
                const thumbnailUrl = '/api/media/thumbnail?s3Key=' + encodeURIComponent(media.s3Key)
                return (
                  <Card key={media.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                    <div className="aspect-square bg-muted relative">
                      {media.fileType === 'image' ? (
                        <Image
                          src={thumbnailUrl}
                          alt={media.fileName}
                          fill
                          className="object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement
                            target.style.display = 'none'
                          }}
                        />
                      ) : (
                        <div className="h-full flex items-center justify-center text-muted-foreground">
                          {getFileIcon(media.fileType)}
                        </div>
                      )}
                      {media.usageCount > 0 && (
                        <Badge className="absolute top-2 right-2" variant="secondary">
                          Em uso
                        </Badge>
                      )}
                    </div>
                    <CardContent className="p-3">
                      <div className="space-y-2">
                        <p className="text-sm font-medium truncate" title={media.fileName}>
                          {media.fileName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(media.fileSize)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(media.uploadedAt)}
                        </p>
                        {media.usageCount > 0 && (
                          <p className="text-xs text-blue-600">
                            Usado {media.usageCount}x
                          </p>
                        )}
                        <div className="flex gap-2 pt-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1"
                            onClick={() => downloadFile(media)}
                          >
                            <Download className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              setSelectedMedia(media)
                              setDeleteDialogOpen(true)
                            }}
                            disabled={media.usageCount > 0}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog de Confirmação de Exclusão */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o arquivo <strong>{selectedMedia?.fileName}</strong>?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSelectedMedia(null)}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog de Exclusão em Massa */}
      <AlertDialog open={bulkDeleteDialogOpen} onOpenChange={setBulkDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Limpar Arquivos Não Utilizados</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir todos os <strong>{stats.unusedFiles} arquivo(s)</strong> não utilizados?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkDelete} className="bg-destructive hover:bg-destructive/90">
              Excluir Todos
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
