
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { listS3Files, deleteS3File, getS3FileSize } from '@/lib/s3-utils'

// GET - Listar todas as mídias
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const fileType = searchParams.get('fileType')
    const search = searchParams.get('search')
    const showUnusedOnly = searchParams.get('unusedOnly') === 'true'

    // Buscar mídias no banco de dados
    const whereClause: any = {}
    
    if (fileType && fileType !== 'all') {
      whereClause.fileType = fileType
    }
    
    if (search) {
      whereClause.fileName = {
        contains: search,
        mode: 'insensitive'
      }
    }
    
    if (showUnusedOnly) {
      whereClause.usageCount = 0
    }

    const medias = await prisma.media.findMany({
      where: whereClause,
      orderBy: { uploadedAt: 'desc' },
      include: {
        uploadedByUser: {
          select: {
            name: true,
            email: true
          }
        }
      }
    })

    // Calcular estatísticas
    const totalFiles = await prisma.media.count()
    const totalSize = await prisma.media.aggregate({
      _sum: { fileSize: true }
    })
    const unusedFiles = await prisma.media.count({
      where: { usageCount: 0 }
    })

    return NextResponse.json({
      medias,
      stats: {
        totalFiles,
        totalSize: totalSize._sum.fileSize || 0,
        unusedFiles
      }
    })
  } catch (error) {
    console.error('Erro ao listar mídias:', error)
    return NextResponse.json(
      { error: 'Erro ao listar mídias' },
      { status: 500 }
    )
  }
}

// DELETE - Excluir mídia
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const mediaId = searchParams.get('id')

    if (!mediaId) {
      return NextResponse.json(
        { error: 'ID da mídia não fornecido' },
        { status: 400 }
      )
    }

    // Buscar a mídia
    const media = await prisma.media.findUnique({
      where: { id: mediaId }
    })

    if (!media) {
      return NextResponse.json(
        { error: 'Mídia não encontrada' },
        { status: 404 }
      )
    }

    // Verificar se a mídia está em uso
    if (media.usageCount > 0) {
      return NextResponse.json(
        { 
          error: 'Não é possível excluir esta mídia pois ela está sendo usada em campanhas ativas',
          usageCount: media.usageCount
        },
        { status: 400 }
      )
    }

    // Deletar do S3
    try {
      await deleteS3File(media.s3Key)
    } catch (error) {
      console.error('Erro ao deletar do S3:', error)
      // Continua mesmo se falhar no S3
    }

    // Deletar do banco de dados
    await prisma.media.delete({
      where: { id: mediaId }
    })

    return NextResponse.json({ 
      success: true,
      message: 'Mídia excluída com sucesso'
    })
  } catch (error) {
    console.error('Erro ao excluir mídia:', error)
    return NextResponse.json(
      { error: 'Erro ao excluir mídia' },
      { status: 500 }
    )
  }
}
