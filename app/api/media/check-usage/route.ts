
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

// GET - Verificar onde uma mídia está sendo usada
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

    // Buscar em campanhas WhatsApp
    const campaignsWhatsApp = await prisma.campaign.findMany({
      where: {
        OR: [
          { whatsappMedia: s3Key },
          { whatsappImage: s3Key }
        ]
      },
      select: {
        id: true,
        title: true,
        status: true,
        type: true
      }
    })

    // Buscar em carrosséis
    const carousels = await prisma.campaign.findMany({
      where: {
        type: 'WHATSAPP',
        // @ts-ignore - carouselData é JSON
        carouselData: {
          path: ['cards'],
          array_contains: [{ image: s3Key }]
        }
      },
      select: {
        id: true,
        title: true,
        status: true,
        type: true
      }
    })

    const allUsages = [...campaignsWhatsApp, ...carousels]

    return NextResponse.json({
      isInUse: allUsages.length > 0,
      usageCount: allUsages.length,
      usages: allUsages
    })
  } catch (error) {
    console.error('Erro ao verificar uso da mídia:', error)
    return NextResponse.json(
      { error: 'Erro ao verificar uso da mídia' },
      { status: 500 }
    )
  }
}
