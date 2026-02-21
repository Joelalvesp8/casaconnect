
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { 
  BarChart3, 
  Megaphone, 
  Users, 
  Settings, 
  LogOut, 
  Menu,
  MessageSquare,
  FileSpreadsheet,
  Monitor,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  HardDrive
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { hasPermission } from '@/lib/permissions'
import { UserRole } from '@prisma/client'

interface SidebarProps {
  className?: string
}

const navigation = [
  {
    name: 'Dashboard',
    href: '/dashboard',
    icon: BarChart3,
    permission: 'view_campaigns'
  },
  {
    name: 'Campanhas',
    href: '/campaigns',
    icon: Megaphone,
    permission: 'view_campaigns'
  },
  {
    name: 'Carrosséis',
    href: '/carousels',
    icon: ImagePlus,
    permission: 'view_campaigns'
  },
  {
    name: 'Monitoramento',
    href: '/campaigns/monitor',
    icon: Monitor,
    permission: 'monitor_campaigns'
  },
  {
    name: 'Listas de Contatos',
    href: '/contacts',
    icon: FileSpreadsheet,
    permission: 'manage_contact_lists'
  },
  {
    name: 'Relatórios',
    href: '/reports',
    icon: BarChart3,
    permission: 'view_reports'
  },
  {
    name: 'Usuários',
    href: '/users',
    icon: Users,
    permission: 'view_users'
  },
  {
    name: 'Biblioteca de Mídia',
    href: '/media',
    icon: HardDrive,
    permission: 'manage_campaigns'
  },
  {
    name: 'Configurações',
    href: '/settings',
    icon: Settings,
    permission: 'manage_system_configs'
  }
]

function SidebarContent({ onNavigate, isCollapsed = false, onToggleCollapse }: { 
  onNavigate?: () => void
  isCollapsed?: boolean 
  onToggleCollapse?: () => void
}) {
  const pathname = usePathname()
  const { data: session } = useSession()

  const userRole = session?.user?.role as UserRole
  const filteredNavigation = navigation.filter(item => 
    hasPermission(userRole, item.permission)
  )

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

  return (
    <div className={cn(
      "flex h-full flex-col bg-gradient-to-b from-[#001A72] to-[#002199] shadow-xl transition-all duration-300",
      isCollapsed ? "w-20" : "w-64"
    )}>
      {/* Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-white/10">
        {!isCollapsed && (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-[#E87722] to-[#FF9944] rounded-xl flex items-center justify-center shadow-lg">
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-white text-lg">CasaConnect</span>
          </div>
        )}
        {isCollapsed && (
          <div className="w-9 h-9 mx-auto bg-gradient-to-br from-[#E87722] to-[#FF9944] rounded-xl flex items-center justify-center shadow-lg">
            <MessageSquare className="w-5 h-5 text-white" />
          </div>
        )}
        {onToggleCollapse && !isCollapsed && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            className="h-8 w-8 text-white/70 hover:text-white hover:bg-white/10"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {onToggleCollapse && isCollapsed && (
        <div className="px-4 py-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            className="w-full h-10 text-white/70 hover:text-white hover:bg-white/10"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {filteredNavigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onNavigate}
              title={isCollapsed ? item.name : undefined}
              className={cn(
                'group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200',
                isCollapsed && 'justify-center',
                isActive
                  ? 'bg-gradient-to-r from-[#E87722] to-[#FF9944] text-white shadow-lg shadow-orange-500/20'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              )}
            >
              <item.icon className={cn(
                'h-5 w-5 shrink-0 transition-transform',
                isActive && 'scale-110'
              )} />
              {!isCollapsed && item.name}
            </Link>
          )
        })}
      </nav>

      {/* User Profile */}
      <div className="border-t border-white/10 p-4">
        {!isCollapsed ? (
          <>
            <div className="flex items-center gap-3 mb-3 px-2">
              <Avatar className="h-10 w-10 ring-2 ring-white/20">
                <AvatarImage src={session?.user?.image || ''} />
                <AvatarFallback className="bg-gradient-to-br from-[#E87722] to-[#FF9944] text-white text-sm font-semibold">
                  {session?.user?.name?.split(' ')?.map(n => n[0])?.join('')?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {session?.user?.name}
                </p>
                <p className="text-xs text-white/60">
                  {getRoleDisplayName(session?.user?.role || '')}
                </p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleSignOut}
              className="w-full justify-start gap-2 text-red-200 hover:text-white hover:bg-red-500/20 border border-red-400/20 hover:border-red-400/40 font-medium"
            >
              <LogOut className="h-4 w-4" />
              Sair da Conta
            </Button>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Avatar className="h-10 w-10 ring-2 ring-white/20">
              <AvatarImage src={session?.user?.image || ''} />
              <AvatarFallback className="bg-gradient-to-br from-[#E87722] to-[#FF9944] text-white text-sm font-semibold">
                {session?.user?.name?.split(' ')?.map(n => n[0])?.join('')?.toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleSignOut}
              title="Sair da Conta"
              className="h-10 w-10 text-red-200 hover:text-white hover:bg-red-500/20 border border-red-400/20 hover:border-red-400/40"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

export function Sidebar({ className }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)

  return (
    <div className={cn(
      'hidden lg:block transition-all duration-300',
      isCollapsed ? 'lg:w-20' : 'lg:w-64',
      className
    )}>
      <SidebarContent 
        isCollapsed={isCollapsed} 
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)} 
      />
    </div>
  )
}

export function MobileSidebar() {
  const [open, setOpen] = useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden text-[#001A72]">
          <Menu className="h-6 w-6" />
          <span className="sr-only">Abrir menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 p-0">
        <SidebarContent onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  )
}
