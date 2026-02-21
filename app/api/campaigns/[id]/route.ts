
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { uploadFileToS3 } from '@/lib/s3-utils'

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

    const campaign = await prisma.campaign.findUnique({
      where: { id: params.id },
      include: {
        createdBy: {
          select: { name: true, email: true }
        },
        contactList: true
      }
    })

    if (!campaign) {
      return NextResponse.json({ error: 'Campanha não encontrada' }, { status: 404 })
    }

    return NextResponse.json({ campaign })
  } catch (error) {
    console.error('Erro ao buscar campanha:', error)
    return NextResponse.json({ error: 'Erro ao buscar campanha' }, { status: 500 })
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const body = await request.json()
    
    // Processar whatsappMedia se for base64
    if (body.whatsappMedia && body.whatsappMedia.startsWith('data:')) {
      console.log('🔄 Detectado base64 em whatsappMedia, convertendo para S3...')
      
      try {
        // Extrair informações do base64
        const base64Match = body.whatsappMedia.match(/^data:([^;]+);base64,(.+)$/)
        
        if (base64Match) {
          const [, contentType, base64Data] = base64Match
          
          // Converter base64 para buffer
          const fileBuffer = Buffer.from(base64Data, 'base64')
          
          // Gerar nome do arquivo baseado no tipo
          const fileName = body.whatsappMediaName || `arquivo-${Date.now()}`
          
          console.log('📤 Fazendo upload para S3:', {
            fileName,
            contentType,
            size: fileBuffer.length
          })
          
          // Fazer upload para S3
          const s3Path = await uploadFileToS3(fileBuffer, fileName, contentType)
          
          console.log('✅ Upload concluído! Caminho S3:', s3Path)
          
          // Substituir o base64 pelo caminho S3
          body.whatsappMedia = s3Path
        }
      } catch (uploadError) {
        console.error('❌ Erro ao fazer upload para S3:', uploadError)
        // Continuar com o base64 se o upload falhar (fallback)
      }
    }
    
    // Atualizar campanha
    const campaign = await prisma.campaign.update({
      where: { id: params.id },
      data: {
        ...body,
        updatedAt: new Date()
      },
      include: {
        createdBy: {
          select: { name: true, email: true }
        },
        contactList: true
      }
    })

    return NextResponse.json({ campaign })
  } catch (error) {
    console.error('Erro ao atualizar campanha:', error)
    return NextResponse.json({ error: 'Erro ao atualizar campanha' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    await prisma.campaign.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Erro ao excluir campanha:', error)
    return NextResponse.json({ error: 'Erro ao excluir campanha' }, { status: 500 })
  }
}
