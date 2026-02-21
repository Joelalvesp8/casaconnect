
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import * as XLSX from 'xlsx'

export const dynamic = 'force-dynamic'

interface ContactRow {
  nome?: string
  name?: string
  email?: string
  telefone?: string
  phone?: string
  [key: string]: any
}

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
  
  // Se começar com 55 (Brasil) e tiver mais de 11 dígitos, remover o 55
  if (cleanPhone.startsWith('55') && cleanPhone.length > 11) {
    cleanPhone = cleanPhone.substring(2)
  }
  
  // Adicionar o código do país se não tiver
  if (!cleanPhone.startsWith('55')) {
    cleanPhone = '55' + cleanPhone
  }
  
  return cleanPhone
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const campaignId = formData.get('campaignId') as string | null
    const type = formData.get('type') as 'EMAIL' | 'WHATSAPP'

    if (!file) {
      return NextResponse.json({ error: 'Nenhum arquivo fornecido' }, { status: 400 })
    }

    if (!type) {
      return NextResponse.json({ error: 'Tipo de contato não fornecido (EMAIL ou WHATSAPP)' }, { status: 400 })
    }

    // Verificar se a campanha existe (opcional)
    let campaign = null
    if (campaignId) {
      campaign = await prisma.campaign.findUnique({
        where: { id: campaignId }
      })

      if (!campaign) {
        return NextResponse.json({ error: 'Campanha não encontrada' }, { status: 404 })
      }
    }

    // Ler o arquivo
    const buffer = Buffer.from(await file.arrayBuffer())
    let workbook: XLSX.WorkBook

    try {
      // Detectar se é CSV pela extensão
      const isCSV = file.name.toLowerCase().endsWith('.csv')
      
      if (isCSV) {
        // Para CSV, converter texto para o formato correto
        let text = buffer.toString('utf-8')
        
        // Remover BOM se existir
        if (text.charCodeAt(0) === 0xFEFF) {
          text = text.substring(1)
        }
        
        // Detectar separador (vírgula ou ponto e vírgula)
        const firstLine = text.split('\n')[0]
        const hasSemicolon = firstLine.includes(';')
        
        // Se usar ponto e vírgula, converter para vírgula temporariamente para o XLSX
        if (hasSemicolon) {
          // Ler CSV com configuração de ponto e vírgula
          workbook = XLSX.read(text, { 
            type: 'string',
            raw: true,
            FS: ';'  // Field Separator
          })
        } else {
          workbook = XLSX.read(text, { type: 'string', raw: true })
        }
      } else {
        // Tentar ler como Excel
        workbook = XLSX.read(buffer, { type: 'buffer' })
      }
    } catch (error) {
      console.error('Erro ao ler arquivo:', error)
      return NextResponse.json({ 
        error: 'Formato de arquivo não suportado. Use Excel (.xlsx, .xls) ou CSV.',
        details: error instanceof Error ? error.message : 'Erro desconhecido'
      }, { status: 400 })
    }

    // Pegar a primeira planilha
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    const data: ContactRow[] = XLSX.utils.sheet_to_json(worksheet, { raw: false })

    if (data.length === 0) {
      return NextResponse.json({ 
        error: 'O arquivo está vazio ou não possui dados válidos' 
      }, { status: 400 })
    }

    // Processar contatos
    const contacts: Array<{
      name: string
      email?: string
      phone?: string
      isValid: boolean
      validationError?: string
      metadata?: any
    }> = []

    let validCount = 0
    let invalidCount = 0

    for (const row of data) {
      // Extrair nome (tentar diferentes variações de coluna)
      const name = (
        row.nome || 
        row.name || 
        row.Name || 
        row.Nome || 
        row.NOME || 
        row.NAME ||
        row.cooperado ||
        row.Cooperado ||
        row.COOPERADO ||
        ''
      ).toString().trim()

      if (!name) {
        invalidCount++
        continue
      }

      let isValid = false
      let validationError = ''
      let email: string | undefined
      let phone: string | undefined

      if (type === 'EMAIL') {
        // Extrair email
        const emailValue = (
          row.email || 
          row.Email || 
          row.EMAIL || 
          row.e_mail ||
          row.E_MAIL ||
          row['E-MAIL'] ||
          row['e-mail'] ||
          ''
        ).toString().trim()

        if (!emailValue) {
          invalidCount++
          isValid = false
          validationError = 'Email não encontrado'
        } else if (!isValidEmail(emailValue)) {
          invalidCount++
          isValid = false
          validationError = 'Email inválido'
        } else {
          email = emailValue.toLowerCase()
          isValid = true
          validCount++
        }
      } else if (type === 'WHATSAPP') {
        // Extrair telefone
        const phoneValue = (
          row.telefone || 
          row.phone || 
          row.Phone || 
          row.Telefone || 
          row.TELEFONE || 
          row.PHONE ||
          row.numero ||
          row.Numero ||
          row.Número ||
          row.NUMERO ||
          row.número ||
          row.celular ||
          row.Celular ||
          row.CELULAR ||
          row.whatsapp ||
          row.WhatsApp ||
          row.WHATSAPP ||
          ''
        ).toString().trim()

        if (!phoneValue) {
          invalidCount++
          isValid = false
          validationError = 'Telefone não encontrado'
        } else if (!isValidPhone(phoneValue)) {
          invalidCount++
          isValid = false
          validationError = 'Telefone inválido'
        } else {
          phone = normalizePhone(phoneValue)
          isValid = true
          validCount++
        }
      }

      // Extrair metadados extras (outras colunas)
      const metadata: any = {}
      const ignoredKeys = ['nome', 'name', 'email', 'telefone', 'phone', 'numero', 'número', 'celular', 'whatsapp', 'cooperado', 'e-mail']
      for (const key in row) {
        if (!ignoredKeys.includes(key.toLowerCase())) {
          metadata[key] = row[key]
        }
      }

      contacts.push({
        name,
        email,
        phone,
        isValid,
        validationError: validationError || undefined,
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined
      })
    }

    // Criar lista de contatos
    const listName = campaign 
      ? `Lista - ${campaign.title}` 
      : `Lista - ${file.name.replace(/\.(xlsx|xls|csv)$/i, '')}`
    
    const contactList = await prisma.contactList.create({
      data: {
        name: listName,
        description: `Importada de ${file.name}`,
        type: type,
        totalCount: contacts.length,
        validCount: validCount,
        fileName: file.name
      }
    })

    // Inserir apenas contatos válidos no banco
    const validContacts = contacts.filter(c => c.isValid)
    
    if (validContacts.length > 0) {
      await prisma.contact.createMany({
        data: validContacts.map(contact => ({
          name: contact.name,
          email: contact.email,
          phone: contact.phone,
          isValid: contact.isValid,
          validationError: contact.validationError,
          metadata: contact.metadata,
          contactListId: contactList.id
        }))
      })
    }

    // Vincular lista de contatos à campanha (se fornecido)
    if (campaignId) {
      await prisma.campaign.update({
        where: { id: campaignId },
        data: {
          contactListId: contactList.id,
          totalContacts: validCount,
          pendingCount: validCount
        }
      })
    }

    return NextResponse.json({
      message: 'Lista de contatos processada com sucesso',
      contactList: {
        id: contactList.id,
        name: contactList.name,
        totalCount: contacts.length,
        validCount: validCount,
        invalidCount: invalidCount
      },
      validCount,
      invalidCount
    })

  } catch (error) {
    console.error('Erro ao processar lista de contatos:', error)
    return NextResponse.json(
      { error: 'Erro ao processar arquivo', details: error instanceof Error ? error.message : 'Erro desconhecido' },
      { status: 500 }
    )
  }
}
