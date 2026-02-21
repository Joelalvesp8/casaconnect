
'use client'

import { useState, useEffect } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { Clock, LogOut, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export function HeaderClock() {
  const [currentTime, setCurrentTime] = useState<string>('')
  const { data: session } = useSession() || {}

  useEffect(() => {
    // Função para formatar a data/hora no timezone de São Paulo
    const updateTime = () => {
      const now = new Date()
      
      // Formatar para timezone de São Paulo (America/Sao_Paulo)
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'America/Sao_Paulo',
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }
      
      const formatter = new Intl.DateTimeFormat('pt-BR', options)
      setCurrentTime(formatter.format(now))
    }

    // Atualizar imediatamente
    updateTime()

    // Atualizar a cada segundo
    const interval = setInterval(updateTime, 1000)

    return () => clearInterval(interval)
  }, [])

  const handleSignOut = () => {
    signOut({ callbackUrl: '/auth/login' })
  }

  const getRoleDisplayName = (role: string) => {
    const roleNames = {
      'DIRETOR': 'Diretor',
      'COORDENADOR': 'Coordenador', 
      'SUPERVISOR': 'Supervisor',
      'AGENTE': 'Agente'
    }
    return roleNames[role as keyof typeof roleNames] || role
  }

  if (!currentTime) {
    return null // Evitar hydration mismatch
  }

  return (
    <div className="bg-white border-b border-gray-200 shadow-sm">
      <div className="px-4 lg:px-6 py-3">
        <div className="flex items-center justify-between gap-4">
          {/* Logo e Título (visível em telas grandes) */}
          <div className="hidden lg:flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#E87722] to-[#FF9944] rounded-lg flex items-center justify-center shadow-md">
              <span className="text-white text-lg font-bold">C</span>
            </div>
            <div>
              <h1 className="font-bold text-[#001A72] text-lg">CasaConnect</h1>
              <p className="text-xs text-gray-500">Sistema de Campanhas</p>
            </div>
          </div>

          {/* Relógio em Tempo Real */}
          <div className="flex items-center gap-3 ml-auto">
            <div className="hidden md:flex items-center gap-2 bg-gradient-to-r from-[#001A72]/5 to-[#E87722]/5 px-4 py-2 rounded-lg border border-[#001A72]/10">
              <Clock className="w-5 h-5 text-[#E87722] animate-pulse" />
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-[#001A72]">
                  {currentTime.split(',')[1]?.trim() || currentTime}
                </span>
                <span className="text-xs text-gray-600 hidden lg:block">
                  {currentTime.split(',')[0]} - São Paulo (GMT-3)
                </span>
              </div>
            </div>

            {/* User Menu com Botão de Sair em Destaque */}
            <div className="flex items-center gap-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2 hover:bg-gray-100">
                    <Avatar className="h-8 w-8 ring-2 ring-[#001A72]/20">
                      <AvatarImage src={session?.user?.image || ''} />
                      <AvatarFallback className="bg-gradient-to-br from-[#E87722] to-[#FF9944] text-white text-xs font-semibold">
                        {session?.user?.name?.split(' ')?.map(n => n[0])?.join('')?.toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="hidden lg:flex flex-col items-start">
                      <span className="text-sm font-medium text-[#001A72]">
                        {session?.user?.name}
                      </span>
                      <span className="text-xs text-gray-500">
                        {getRoleDisplayName(session?.user?.role || '')}
                      </span>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium">{session?.user?.name}</p>
                      <p className="text-xs text-gray-500">{session?.user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Sair da Conta</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Botão de Sair Destacado (sempre visível) */}
              <Button 
                onClick={handleSignOut}
                variant="outline"
                size="sm"
                className="hidden sm:flex items-center gap-2 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300 font-medium shadow-sm"
              >
                <LogOut className="h-4 w-4" />
                <span>Sair</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
