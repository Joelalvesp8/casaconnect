
'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { UserRole } from '@prisma/client'
import { hasPermission } from '@/lib/permissions'

interface AuthGuardProps {
  children: React.ReactNode
  requiredPermission?: string
  fallbackUrl?: string
}

export function AuthGuard({ children, requiredPermission, fallbackUrl = '/dashboard' }: AuthGuardProps) {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === 'loading') return

    if (!session) {
      router.replace('/auth/login')
      return
    }

    if (requiredPermission && session.user && !hasPermission(session.user.role as UserRole, requiredPermission)) {
      router.replace(fallbackUrl)
      return
    }
  }, [session, status, router, requiredPermission, fallbackUrl])

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  if (requiredPermission && session.user && !hasPermission(session.user.role as UserRole, requiredPermission)) {
    return null
  }

  return <>{children}</>
}
