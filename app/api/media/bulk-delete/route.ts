
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { deleteS3File } from '@/lib/s3-utils'

// DELETE - Excluir múltiplas mídias não utilizadas
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    // Buscar todas as mídias não utilizadas
    const unusedMedias = await prisma.media.findMany({
      where: { usageCount: 0 }
    })

    let deletedCount = 0
    let failedCount = 0

    for (const media of unusedMedias) {
      try {
        // Deletar do S3
        await deleteS3File(media.s3Key)
        
        // Deletar do banco de dados
        await prisma.media.delete({
          where: { id: media.id }
        })
        
        deletedCount++
      } catch (error) {
        console.error(`Erro ao deletar mídia ${media.id}:`, error)
        failedCount++
      }
    }

    return NextResponse.json({ 
      success: true,
      deletedCount,
      failedCount,
      message: `${deletedCount} arquivo(s) excluído(s) com sucesso`
    })
  } catch (error) {
    console.error('Erro ao excluir mídias em massa:', error)
    return NextResponse.json(
      { error: 'Erro ao excluir mídias' },
      { status: 500 }
    )
  }
}
