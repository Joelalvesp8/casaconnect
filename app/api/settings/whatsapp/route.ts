
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const apiUrl = await prisma.systemConfig.findUnique({
      where: { key: 'whatsapp_api_url' }
    })

    const apiToken = await prisma.systemConfig.findUnique({
      where: { key: 'whatsapp_api_token' }
    })

    return NextResponse.json({
      apiUrl: apiUrl?.value || '',
      token: apiToken?.value ? '••••••••••••' : '' // Não retornar o token completo
    })

  } catch (error) {
    console.error('Erro ao buscar configurações:', error)
    return NextResponse.json({ 
      error: 'Erro ao buscar configurações' 
    }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const body = await req.json()
    const { apiUrl, token } = body

    if (!apiUrl || !token) {
      return NextResponse.json({ 
        error: 'URL e token são obrigatórios' 
      }, { status: 400 })
    }

    // Salvar ou atualizar URL
    await prisma.systemConfig.upsert({
      where: { key: 'whatsapp_api_url' },
      update: { value: apiUrl, updatedAt: new Date() },
      create: { key: 'whatsapp_api_url', value: apiUrl }
    })

    // Salvar ou atualizar token
    await prisma.systemConfig.upsert({
      where: { key: 'whatsapp_api_token' },
      update: { value: token, updatedAt: new Date() },
      create: { key: 'whatsapp_api_token', value: token }
    })

    return NextResponse.json({ 
      message: 'Configurações salvas com sucesso' 
    })

  } catch (error) {
    console.error('Erro ao salvar configurações:', error)
    return NextResponse.json({ 
      error: 'Erro ao salvar configurações' 
    }, { status: 500 })
  }
}
