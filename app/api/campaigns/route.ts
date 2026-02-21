
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { UserRole, CampaignType, ScheduleType } from '@prisma/client'
import { hasPermission } from '@/lib/permissions'
import { saoPauloToUTC } from '@/lib/timezone'
import { uploadFileToS3 } from '@/lib/s3-utils'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    // Verificar permissão
    if (!hasPermission(session.user.role as UserRole, 'create_campaign')) {
      return NextResponse.json({ error: 'Sem permissão para criar campanhas' }, { status: 403 })
    }

    const body = await request.json()
    
    const {
      title,
      publicoAlvo,
      description,
      type,
      sectorId,
      scheduleType,
      scheduledDate,
      dispatchRate,
      recurrenceConfig,
      emailSubject,
      emailBody,
      senderName,
      whatsappMessage,
      whatsappImageBase64
    } = body

    // Validações básicas
    if (!title || !publicoAlvo || !type) {
      return NextResponse.json(
        { error: 'Campos obrigatórios: título, público alvo e tipo' },
        { status: 400 }
      )
    }

    // Validar que o setor foi fornecido
    if (!sectorId) {
      return NextResponse.json(
        { error: 'Setor é obrigatório' },
        { status: 400 }
      )
    }

    // Nota: Validações de conteúdo (mensagens) removidas daqui,
    // pois no fluxo em 3 etapas, o conteúdo é preenchido posteriormente na Etapa 3.
    // A validação de conteúdo será feita quando a campanha for ativada (no PATCH).

    // Processar whatsappMedia se for base64 (converter para S3)
    let processedWhatsappMedia = body.whatsappMedia || null
    
    if (body.whatsappMedia && body.whatsappMedia.startsWith('data:')) {
      console.log('🔄 Detectado base64 em whatsappMedia, convertendo para S3...')
      
      try {
        // Extrair MIME type e dados base64
        const base64Match = body.whatsappMedia.match(/^data:([^;]+);base64,(.+)$/)
        
        if (base64Match) {
          const mimeType = base64Match[1]
          const base64Data = base64Match[2]
          
          // Converter base64 para buffer
          const buffer = Buffer.from(base64Data, 'base64')
          
          // Gerar nome do arquivo com extensão apropriada
          const fileName = body.whatsappMediaName || `arquivo-${Date.now()}`
          
          // Upload para S3
          const s3Path = await uploadFileToS3(buffer, fileName, mimeType)
          
          console.log('✅ Arquivo convertido e enviado para S3:', s3Path)
          
          // Atualizar com o caminho S3
          processedWhatsappMedia = s3Path
        }
      } catch (error) {
        console.error('❌ Erro ao converter base64 para S3:', error)
        // Manter o base64 original em caso de erro
      }
    }

    // Processar data agendada (converter de São Paulo para UTC)
    let processedScheduledDate = null
    if (scheduledDate) {
      try {
        processedScheduledDate = saoPauloToUTC(scheduledDate)
      } catch (error) {
        console.error('Erro ao processar data agendada:', error)
        processedScheduledDate = new Date(scheduledDate)
      }
    }

    // Criar campanha com o setor selecionado no formulário
    const campaign = await prisma.campaign.create({
      data: {
        title,
        publicoAlvo,
        description,
        type: type as CampaignType,
        scheduleType: scheduleType as ScheduleType,
        scheduledDate: processedScheduledDate,
        dispatchRate: dispatchRate || (type === 'EMAIL' ? 30 : 20),
        recurrenceConfig: recurrenceConfig || null,
        
        // Campos específicos de email
        emailSubject: type === 'EMAIL' ? emailSubject : null,
        emailBody: type === 'EMAIL' ? emailBody : null,
        senderName: type === 'EMAIL' ? senderName : null,
        emailAttachments: [],
        
        // Campos específicos de WhatsApp
        whatsappMessage: type === 'WHATSAPP' ? whatsappMessage : null,
        whatsappImage: type === 'WHATSAPP' && whatsappImageBase64 ? whatsappImageBase64 : null,
        whatsappMedia: type === 'WHATSAPP' ? processedWhatsappMedia : null,
        
        createdById: session.user.id,
        sectorId: sectorId // Usar o setor selecionado no formulário
      },
      include: {
        createdBy: {
          select: {
            name: true,
            email: true
          }
        },
        sector: {
          select: {
            id: true,
            name: true,
            token: true
          }
        }
      }
    })

    // Criar log de auditoria
    await prisma.auditLog.create({
      data: {
        action: 'CREATE',
        resource: 'Campaign',
        resourceId: campaign.id,
        userId: session.user.id,
        details: {
          title: campaign.title,
          type: campaign.type,
          sectorId: campaign.sectorId,
          timestamp: new Date()
        }
      }
    })

    // O webhook será enviado quando a lista de contatos for processada
    // (veja /api/contact-lists/upload)

    return NextResponse.json({
      message: 'Campanha criada com sucesso',
      campaign
    })

  } catch (error) {
    console.error('Erro ao criar campanha:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    // Verificar permissão
    if (!hasPermission(session.user.role as UserRole, 'view_campaigns')) {
      return NextResponse.json({ error: 'Sem permissão para visualizar campanhas' }, { status: 403 })
    }

    // Buscar dados do usuário
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { 
        role: true, 
        sectorId: true 
      }
    })

    // Montar filtros
    const where: any = {}

    // Se não for DIRETOR, filtrar pelo setor do usuário
    if (user?.role !== 'DIRETOR') {
      where.sectorId = user?.sectorId || null
    }
    // DIRETOR vê todas as campanhas (sem filtro)

    const campaigns = await prisma.campaign.findMany({
      where,
      orderBy: {
        createdAt: 'desc'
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
        },
        sector: {
          select: {
            id: true,
            name: true,
            token: true
          }
        }
      }
    })

    return NextResponse.json({ campaigns })

  } catch (error) {
    console.error('Erro ao buscar campanhas:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
