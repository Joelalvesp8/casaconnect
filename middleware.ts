
import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'
import { UserRole } from '@prisma/client'

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const { pathname } = req.nextUrl

    // Rotas públicas
    if (pathname.startsWith('/auth/')) {
      return NextResponse.next()
    }

    // Verificar autenticação
    if (!token) {
      return NextResponse.redirect(new URL('/auth/login', req.url))
    }

    const userRole = token.role as UserRole

    // Verificar permissões por rota
    const adminRoutes = ['/users', '/settings', '/credentials']
    const coordinatorRoutes = ['/campaigns/new', '/campaigns/edit']
    const supervisorRoutes = ['/campaigns/monitor']

    if (adminRoutes.some(route => pathname.startsWith(route))) {
      if (userRole !== 'DIRETOR') {
        return NextResponse.redirect(new URL('/dashboard', req.url))
      }
    }

    if (coordinatorRoutes.some(route => pathname.startsWith(route))) {
      if (!['DIRETOR', 'COORDENADOR'].includes(userRole)) {
        return NextResponse.redirect(new URL('/dashboard', req.url))
      }
    }

    if (supervisorRoutes.some(route => pathname.startsWith(route))) {
      if (userRole === 'AGENTE') {
        return NextResponse.redirect(new URL('/dashboard', req.url))
      }
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl
        
        // Permitir rotas de autenticação sempre
        if (pathname.startsWith('/auth/')) {
          return true
        }

        // Exigir token para outras rotas
        return !!token
      },
    },
  }
)

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|favicon.svg|logo.png).*)',
  ],
}
