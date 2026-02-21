
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { uploadFileToS3 } from '@/lib/s3-utils'
import { registerMedia } from '@/lib/media-registry'

// POST /api/campaigns/upload - Upload de arquivos (imagens, PDFs, etc) para S3
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json(
        { error: 'Nenhum arquivo fornecido' },
        { status: 400 }
      )
    }

    // Validar tamanho do arquivo (máximo 10MB)
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'Arquivo muito grande. Máximo 10MB' },
        { status: 400 }
      )
    }

    // Converter arquivo para buffer
    const arrayBuffer = await file.arrayBuffer()
    const fileBuffer = Buffer.from(arrayBuffer)

    // Fazer upload para S3
    const s3Path = await uploadFileToS3(
      fileBuffer,
      file.name,
      file.type || 'application/octet-stream'
    )

    console.log('Upload concluído:', {
      fileName: file.name,
      fileSize: file.size,
      s3Path
    })

    // Registrar na tabela de mídias
    await registerMedia(
      s3Path,
      file.name,
      file.size,
      file.type || 'application/octet-stream',
      session.user.id
    )

    return NextResponse.json({
      success: true,
      cloud_storage_path: s3Path,
      fileName: file.name,
      fileSize: file.size,
      contentType: file.type
    })
  } catch (error) {
    console.error('Erro ao fazer upload:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erro ao fazer upload do arquivo' },
      { status: 500 }
    )
  }
}
