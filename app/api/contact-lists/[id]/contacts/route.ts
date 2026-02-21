
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET - Buscar contatos de uma lista
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { id } = params

    // Buscar lista de contatos
    const contactList = await prisma.contactList.findUnique({
      where: { id },
      include: {
        contacts: {
          orderBy: {
            createdAt: 'asc'
          }
        }
      }
    })

    if (!contactList) {
      return NextResponse.json({ error: 'Lista não encontrada' }, { status: 404 })
    }

    return NextResponse.json({
      contactList,
      contacts: contactList.contacts
    })

  } catch (error) {
    console.error('Erro ao buscar contatos:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
