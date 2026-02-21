
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const contactListId = params.id

    // Buscar a lista de contatos com um contato de exemplo
    const contactList = await prisma.contactList.findUnique({
      where: { id: contactListId },
      include: {
        contacts: {
          take: 1 // Pegar apenas 1 contato para análise
        }
      }
    })

    if (!contactList) {
      return NextResponse.json({ error: 'Lista de contatos não encontrada' }, { status: 404 })
    }

    if (contactList.contacts.length === 0) {
      return NextResponse.json({ 
        variables: [],
        descriptions: {}
      })
    }

    const sampleContact = contactList.contacts[0]
    const variables: string[] = []
    const descriptions: Record<string, string> = {}

    // Variáveis padrão
    if (sampleContact.name) {
      variables.push('nome')
      descriptions['nome'] = `Nome do contato (ex: ${sampleContact.name})`
    }

    if (sampleContact.phone) {
      variables.push('telefone')
      descriptions['telefone'] = `Telefone do contato (ex: ${sampleContact.phone})`
    }

    if (sampleContact.email) {
      variables.push('email')
      descriptions['email'] = `Email do contato (ex: ${sampleContact.email})`
    }

    // Variáveis customizadas do metadata
    if (sampleContact.metadata && typeof sampleContact.metadata === 'object') {
      for (const [key, value] of Object.entries(sampleContact.metadata)) {
        if (key && value) {
          variables.push(key)
          descriptions[key] = `${key} (ex: ${value})`
        }
      }
    }

    return NextResponse.json({
      variables,
      descriptions
    })
  } catch (error) {
    console.error('Erro ao buscar variáveis:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Erro ao buscar variáveis' 
    }, { status: 500 })
  }
}
