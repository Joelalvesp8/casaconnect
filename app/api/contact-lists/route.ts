
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const contactLists = await prisma.contactList.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { contacts: true }
        }
      }
    })

    return NextResponse.json({ contactLists })
  } catch (error) {
    console.error('Erro ao buscar listas de contatos:', error)
    return NextResponse.json({ error: 'Erro ao buscar listas' }, { status: 500 })
  }
}
