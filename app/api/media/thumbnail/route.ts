
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { generateS3SignedUrl } from '@/lib/s3-utils'

// GET - Gerar URL assinada para thumbnail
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

    // Gerar URL assinada válida por 24 horas
    const url = await generateS3SignedUrl(s3Key, 86400)

    // Redirecionar para a URL assinada
    return NextResponse.redirect(url)
  } catch (error) {
    console.error('Erro ao gerar thumbnail:', error)
    return new NextResponse(null, { status: 404 })
  }
}
