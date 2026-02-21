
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

    const campaign = await prisma.campaign.findUnique({
      where: { id: params.id },
      include: { contactList: { include: { contacts: true } } }
    })

    if (!campaign) {
      return NextResponse.json({ error: 'Campanha não encontrada' }, { status: 404 })
    }

    if (campaign.status !== 'RASCUNHO' && campaign.status !== 'PAUSADA') {
      return NextResponse.json({ error: 'Campanha não pode ser executada' }, { status: 400 })
    }

    // Atualizar status da campanha
    const updatedCampaign = await prisma.campaign.update({
      where: { id: params.id },
      data: {
        status: 'EM_EXECUCAO',
        startedAt: campaign.startedAt || new Date(),
      }
    })

    // Criar registros de disparo para cada contato se for primeira execução
    if (campaign.contactList?.contacts && campaign.status === 'RASCUNHO') {
      await prisma.dispatch.createMany({
        data: campaign.contactList.contacts.map((contact: any) => ({
          campaignId: campaign.id,
          contactId: contact.id,
          status: 'PENDENTE'
        }))
      })

      // Atualizar contagem de contatos
      await prisma.campaign.update({
        where: { id: params.id },
        data: {
          totalContacts: campaign.contactList.contacts.length,
          pendingCount: campaign.contactList.contacts.length
        }
      })
    }

    return NextResponse.json({ 
      success: true, 
      campaign: updatedCampaign 
    })
  } catch (error) {
    console.error('Erro ao executar campanha:', error)
    return NextResponse.json({ error: 'Erro ao executar campanha' }, { status: 500 })
  }
}
