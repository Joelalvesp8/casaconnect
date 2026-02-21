

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { UserRole } from '@prisma/client'
import { hasPermission } from '@/lib/permissions'

export const dynamic = 'force-dynamic'

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    // Verificar permissão
    if (!hasPermission(session.user.role as UserRole, 'create_campaign')) {
      return NextResponse.json({ error: 'Sem permissão para duplicar campanhas' }, { status: 403 })
    }

    // Buscar campanha original
    const originalCampaign = await prisma.campaign.findUnique({
      where: { id: params.id },
      include: {
        contactList: {
          include: {
            contacts: true
          }
        }
      }
    })

    if (!originalCampaign) {
      return NextResponse.json({ error: 'Campanha não encontrada' }, { status: 404 })
    }

    // Duplicar lista de contatos se existir
    let newContactListId = null
    if (originalCampaign.contactList) {
      const originalList = originalCampaign.contactList
      
      // Criar nova lista de contatos
      const newContactList = await prisma.contactList.create({
        data: {
          name: `${originalList.name} (Cópia)`,
          description: originalList.description,
          type: originalList.type,
          totalCount: originalList.totalCount,
          validCount: originalList.validCount,
          fileName: originalList.fileName,
          cloudStoragePath: originalList.cloudStoragePath,
        }
      })
      
      newContactListId = newContactList.id

      // Duplicar contatos
      if (originalList.contacts && originalList.contacts.length > 0) {
        await prisma.contact.createMany({
          data: originalList.contacts.map(contact => ({
            name: contact.name,
            email: contact.email,
            phone: contact.phone,
            isValid: contact.isValid,
            validationError: contact.validationError,
            metadata: contact.metadata as any,
            contactListId: newContactList.id
          }))
        })
      }
    }

    // Criar campanha duplicada com status RASCUNHO
    const duplicatedCampaign = await prisma.campaign.create({
      data: {
        title: `${originalCampaign.title} (Cópia)`,
        publicoAlvo: originalCampaign.publicoAlvo,
        description: originalCampaign.description,
        type: originalCampaign.type,
        status: 'RASCUNHO',
        isActive: false,
        
        // Campos de email
        emailSubject: originalCampaign.emailSubject,
        emailBody: originalCampaign.emailBody,
        emailAttachments: originalCampaign.emailAttachments,
        senderName: originalCampaign.senderName,
        
        // Campos de WhatsApp
        whatsappMessage: originalCampaign.whatsappMessage,
        whatsappImage: originalCampaign.whatsappImage,
        
        // Configurações de agendamento (resetar datas)
        scheduleType: originalCampaign.scheduleType,
        scheduledDate: null, // Remover agendamento
        recurrenceConfig: originalCampaign.recurrenceConfig as any,
        
        // Configurações de disparo
        dispatchRate: originalCampaign.dispatchRate,
        maxRetries: originalCampaign.maxRetries,
        
        // Métricas zeradas
        totalContacts: originalCampaign.totalContacts,
        sentCount: 0,
        deliveredCount: 0,
        failedCount: 0,
        pendingCount: originalCampaign.totalContacts,
        successRate: 0,
        
        // Relacionamentos
        createdById: session.user.id,
        contactListId: newContactListId
      },
      include: {
        createdBy: {
          select: {
            name: true,
            email: true
          }
        },
        contactList: {
          select: {
            name: true,
            totalCount: true
          }
        }
      }
    })

    // Criar log de auditoria
    await prisma.auditLog.create({
      data: {
        action: 'DUPLICATE',
        resource: 'Campaign',
        resourceId: duplicatedCampaign.id,
        userId: session.user.id,
        details: {
          originalCampaignId: originalCampaign.id,
          originalTitle: originalCampaign.title,
          newTitle: duplicatedCampaign.title,
          timestamp: new Date()
        }
      }
    })

    return NextResponse.json({
      message: 'Campanha duplicada com sucesso',
      campaign: duplicatedCampaign
    })

  } catch (error) {
    console.error('Erro ao duplicar campanha:', error)
    return NextResponse.json(
      { error: 'Erro ao duplicar campanha' },
      { status: 500 }
    )
  }
}
