
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Função para validar email
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

// Função para validar telefone
function isValidPhone(phone: string): boolean {
  const cleanPhone = phone.replace(/\D/g, '')
  return cleanPhone.length >= 10 && cleanPhone.length <= 15
}

// Função para normalizar telefone
function normalizePhone(phone: string): string {
  let cleanPhone = phone.replace(/\D/g, '')
  
  if (cleanPhone.startsWith('55') && cleanPhone.length > 11) {
    cleanPhone = cleanPhone.substring(2)
  }
  
  if (!cleanPhone.startsWith('55')) {
    cleanPhone = '55' + cleanPhone
  }
  
  return cleanPhone
}

// PATCH - Editar contato
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { id } = params
    const body = await request.json()
    const { name, email, phone } = body

    // Buscar contato
    const contact = await prisma.contact.findUnique({
      where: { id },
      include: {
        contactList: true
      }
    })

    if (!contact) {
      return NextResponse.json({ error: 'Contato não encontrado' }, { status: 404 })
    }

    // Validar campos com base no tipo da lista
    let isValid = true
    let validationError: string | undefined

    if (contact.contactList.type === 'EMAIL') {
      if (!email || !isValidEmail(email)) {
        isValid = false
        validationError = 'Email inválido'
      }
    } else if (contact.contactList.type === 'WHATSAPP') {
      if (!phone || !isValidPhone(phone)) {
        isValid = false
        validationError = 'Telefone inválido'
      }
    }

    // Atualizar contato
    const updatedContact = await prisma.contact.update({
      where: { id },
      data: {
        name: name || contact.name,
        email: email ? email.toLowerCase() : contact.email,
        phone: phone ? normalizePhone(phone) : contact.phone,
        isValid,
        validationError: validationError || null
      }
    })

    // Atualizar contadores da lista
    const validContactsCount = await prisma.contact.count({
      where: {
        contactListId: contact.contactListId,
        isValid: true
      }
    })

    await prisma.contactList.update({
      where: { id: contact.contactListId },
      data: {
        validCount: validContactsCount
      }
    })

    return NextResponse.json({
      message: 'Contato atualizado com sucesso',
      contact: updatedContact
    })

  } catch (error) {
    console.error('Erro ao atualizar contato:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

// DELETE - Remover contato
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { id } = params

    // Buscar contato
    const contact = await prisma.contact.findUnique({
      where: { id }
    })

    if (!contact) {
      return NextResponse.json({ error: 'Contato não encontrado' }, { status: 404 })
    }

    // Deletar contato
    await prisma.contact.delete({
      where: { id }
    })

    // Atualizar contadores da lista
    const totalCount = await prisma.contact.count({
      where: { contactListId: contact.contactListId }
    })

    const validCount = await prisma.contact.count({
      where: {
        contactListId: contact.contactListId,
        isValid: true
      }
    })

    await prisma.contactList.update({
      where: { id: contact.contactListId },
      data: {
        totalCount,
        validCount
      }
    })

    return NextResponse.json({
      message: 'Contato removido com sucesso'
    })

  } catch (error) {
    console.error('Erro ao remover contato:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
