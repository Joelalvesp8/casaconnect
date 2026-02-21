import { prisma } from '@/lib/db'
import { identifyFileType } from '@/lib/s3-utils'

/**
 * Registra um arquivo de mídia no banco de dados
 */
export async function registerMedia(
  s3Key: string,
  fileName: string,
  fileSize: number,
  mimeType: string,
  uploadedBy: string
): Promise<void> {
  try {
    const fileType = identifyFileType(fileName)

    // Verificar se já existe
    const existing = await prisma.media.findUnique({
      where: { s3Key }
    })

    if (existing) {
      console.log('Mídia já registrada:', s3Key)
      return
    }

    // Criar registro
    await prisma.media.create({
      data: {
        fileName,
        s3Key,
        fileType,
        mimeType,
        fileSize,
        uploadedBy,
        tags: [],
        usageCount: 0
      }
    })

    console.log('Mídia registrada com sucesso:', s3Key)
  } catch (error) {
    console.error('Erro ao registrar mídia:', error)
    // Não lançar erro para não quebrar o fluxo de upload
  }
}

/**
 * Incrementa o contador de uso de uma mídia
 */
export async function incrementMediaUsage(s3Key: string): Promise<void> {
  try {
    await prisma.media.update({
      where: { s3Key },
      data: {
        usageCount: { increment: 1 },
        lastUsedAt: new Date()
      }
    })
    console.log('Uso da mídia incrementado:', s3Key)
  } catch (error) {
    console.error('Erro ao incrementar uso da mídia:', error)
    // Não lançar erro
  }
}

/**
 * Decrementa o contador de uso de uma mídia
 */
export async function decrementMediaUsage(s3Key: string): Promise<void> {
  try {
    const media = await prisma.media.findUnique({
      where: { s3Key }
    })

    if (media && media.usageCount > 0) {
      await prisma.media.update({
        where: { s3Key },
        data: {
          usageCount: { decrement: 1 }
        }
      })
      console.log('Uso da mídia decrementado:', s3Key)
    }
  } catch (error) {
    console.error('Erro ao decrementar uso da mídia:', error)
    // Não lançar erro
  }
}
