
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const campaign = await prisma.campaign.update({
      where: { id: params.id },
      data: { 
        status: 'CANCELADA',
        completedAt: new Date()
      }
    })

    return NextResponse.json({ success: true, campaign })
  } catch (error) {
    console.error('Erro ao cancelar campanha:', error)
    return NextResponse.json({ error: 'Erro ao cancelar campanha' }, { status: 500 })
  }
}
