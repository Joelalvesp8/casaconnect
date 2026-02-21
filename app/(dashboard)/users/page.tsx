
import { Suspense } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Plus, Users, Shield, Mail, Phone, Edit, Power, PowerOff } from 'lucide-react'
import { prisma } from '@/lib/db'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { UserRole } from '@prisma/client'
import Link from 'next/link'
import { UserActions } from '@/components/users/user-actions'

async function getUsers() {
  return await prisma.user.findMany({
    orderBy: {
      createdAt: 'desc'
    },
    include: {
      sector: {
        select: {
          id: true,
          name: true
        }
      },
      _count: {
        select: {
          campaigns: true
        }
      }
    }
  })
}

function getRoleDisplayName(role: UserRole) {
  const roleNames = {
    'DIRETOR': 'Diretor',
    'COORDENADOR': 'Coordenador',
    'SUPERVISOR': 'Supervisor',
    'AGENTE': 'Agente'
  }
  return roleNames[role] || role
}

function getRoleBadgeColor(role: UserRole) {
  const colors = {
    'DIRETOR': 'bg-red-100 text-red-800',
    'COORDENADOR': 'bg-blue-100 text-blue-800',
    'SUPERVISOR': 'bg-green-100 text-green-800',
    'AGENTE': 'bg-gray-100 text-gray-800'
  }
  return colors[role] || colors.AGENTE
}

export default function UsersPage() {
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Usuários</h1>
          <p className="text-gray-600 mt-2">
            Gerencie usuários e permissões do sistema
          </p>
        </div>
        <Link href="/users/new">
          <Button className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            Novo Usuário
          </Button>
        </Link>
      </div>

      {/* Users List */}
      <Suspense fallback={<div className="animate-pulse bg-gray-200 h-96 rounded-lg" />}>
        <UsersList />
      </Suspense>
    </div>
  )
}

async function UsersList() {
  const users = await getUsers()

  return (
    <div className="grid gap-6">
      {users.map((user) => (
        <Card key={user.id} className="hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={user.profileImage || ''} />
                  <AvatarFallback className="bg-blue-600 text-white">
                    {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {user.name}
                    </h3>
                    <Badge className={`text-xs ${getRoleBadgeColor(user.role)}`}>
                      {getRoleDisplayName(user.role)}
                    </Badge>
                    {user.sector && (
                      <Badge variant="outline" className="text-xs">
                        {user.sector.name}
                      </Badge>
                    )}
                    {!user.isActive && (
                      <Badge variant="destructive" className="text-xs">
                        Inativo
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <Mail className="h-3 w-3" />
                      {user.email}
                    </div>
                    {user.phone && (
                      <div className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {user.phone}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                    <span>
                      {user._count.campaigns} {user._count.campaigns === 1 ? 'campanha' : 'campanhas'}
                    </span>
                    <span>•</span>
                    <span>
                      Criado {formatDistanceToNow(user.createdAt, { addSuffix: true, locale: ptBR })}
                    </span>
                    {user.lastLogin && (
                      <>
                        <span>•</span>
                        <span>
                          Último acesso {formatDistanceToNow(user.lastLogin, { addSuffix: true, locale: ptBR })}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <UserActions user={user} />
            </div>
          </CardContent>
        </Card>
      ))}

      {users.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum usuário encontrado</h3>
            <p className="text-gray-500 text-center mb-4">
              Comece criando o primeiro usuário do sistema.
            </p>
            <Link href="/users/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Criar Primeiro Usuário
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
