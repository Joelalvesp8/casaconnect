
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Edit, Power, PowerOff, MoreHorizontal, Trash2 } from 'lucide-react'
import { User } from '@prisma/client'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

interface UserActionsProps {
  user: User & {
    _count: {
      campaigns: number
    }
  }
}

export function UserActions({ user }: UserActionsProps) {
  const [showToggleDialog, setShowToggleDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleToggleStatus = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/users/${user.id}/toggle`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          isActive: !user.isActive
        })
      })

      if (!response.ok) {
        throw new Error('Falha ao alterar status do usuário')
      }

      toast.success(`Usuário ${user.isActive ? 'desativado' : 'ativado'} com sucesso`)
      router.refresh()
    } catch (error) {
      toast.error('Erro ao alterar status do usuário')
    } finally {
      setIsLoading(false)
      setShowToggleDialog(false)
    }
  }

  const handleEdit = () => {
    router.push(`/users/${user.id}`)
  }

  const handleDelete = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        throw new Error('Falha ao excluir usuário')
      }

      toast.success('Usuário excluído com sucesso')
      router.refresh()
    } catch (error) {
      toast.error('Erro ao excluir usuário')
    } finally {
      setIsLoading(false)
      setShowDeleteDialog(false)
    }
  }

  return (
    <>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={handleEdit}>
          <Edit className="h-4 w-4 mr-1" />
          Editar
        </Button>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setShowToggleDialog(true)}>
              {user.isActive ? (
                <>
                  <PowerOff className="h-4 w-4 mr-2" />
                  Desativar
                </>
              ) : (
                <>
                  <Power className="h-4 w-4 mr-2" />
                  Ativar
                </>
              )}
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => setShowDeleteDialog(true)}
              className="text-red-600"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Toggle Status Dialog */}
      <AlertDialog open={showToggleDialog} onOpenChange={setShowToggleDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {user.isActive ? 'Desativar' : 'Ativar'} usuário
            </AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja {user.isActive ? 'desativar' : 'ativar'} o usuário{' '}
              <strong>{user.name}</strong>?
              {user.isActive && ' O usuário não poderá mais fazer login no sistema.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleToggleStatus} 
              disabled={isLoading}
              className={user.isActive ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}
            >
              {isLoading ? 'Processando...' : (user.isActive ? 'Desativar' : 'Ativar')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir usuário</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir permanentemente o usuário{' '}
              <strong>{user.name}</strong>? Esta ação não pode ser desfeita.
              {user._count.campaigns > 0 && (
                <span className="block mt-2 text-red-600">
                  Atenção: Este usuário tem {user._count.campaigns} campanha(s) associada(s).
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete} 
              disabled={isLoading}
              className="bg-red-600 hover:bg-red-700"
            >
              {isLoading ? 'Excluindo...' : 'Excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
