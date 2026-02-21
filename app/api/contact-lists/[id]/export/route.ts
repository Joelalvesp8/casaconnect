
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const contactList = await prisma.contactList.findUnique({
      where: { id: params.id },
      include: { contacts: true }
    })

    if (!contactList) {
      return NextResponse.json({ error: 'Lista não encontrada' }, { status: 404 })
    }

    // Gerar CSV
    const headers = contactList.type === 'EMAIL' 
      ? ['nome', 'email', 'valido']
      : ['nome', 'telefone', 'valido']
    
    const rows = contactList.contacts.map((contact: any) => {
      if (contactList.type === 'EMAIL') {
        return [contact.name, contact.email || '', contact.isValid ? 'sim' : 'não']
      } else {
        return [contact.name, contact.phone || '', contact.isValid ? 'sim' : 'não']
      }
    })

    const csvContent = [
      headers.join(','),
      ...rows.map((row: string[]) => row.join(','))
    ].join('\n')

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="contacts-${contactList.name}.csv"`,
      },
    })
  } catch (error) {
    console.error('Erro ao exportar lista:', error)
    return NextResponse.json({ error: 'Erro ao exportar lista' }, { status: 500 })
  }
}
