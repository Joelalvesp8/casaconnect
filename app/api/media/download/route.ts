
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { generateS3SignedUrl } from '@/lib/s3-utils'

// GET - Gerar URL assinada para download
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const s3Key = searchParams.get('s3Key')

    if (!s3Key) {
      return NextResponse.json(
        { error: 'Chave S3 não fornecida' },
        { status: 400 }
      )
    }

    // Gerar URL assinada válida por 1 hora
    const url = await generateS3SignedUrl(s3Key, 3600)

    return NextResponse.json({ url })
  } catch (error) {
    console.error('Erro ao gerar URL de download:', error)
    return NextResponse.json(
      { error: 'Erro ao gerar URL de download' },
      { status: 500 }
    )
  }
}
