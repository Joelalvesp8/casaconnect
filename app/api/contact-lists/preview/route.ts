

import { NextRequest, NextResponse } from 'next/server'
import * as XLSX from 'xlsx'

export const dynamic = 'force-dynamic'

interface ContactRow {
  [key: string]: any
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const type = formData.get('type') as 'EMAIL' | 'WHATSAPP'

    if (!file) {
      return NextResponse.json({ error: 'Nenhum arquivo fornecido' }, { status: 400 })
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
        
        // Se usar ponto e vírgula, ler com configuração apropriada
        if (hasSemicolon) {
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
        variables: [],
        descriptions: {}
      })
    }

    // Extrair colunas do primeiro registro
    const firstRow = data[0]
    const columns = Object.keys(firstRow)
    
    const variables: string[] = []
    const descriptions: Record<string, string> = {}

    // Processar cada coluna
    for (const col of columns) {
      const lower = col.toLowerCase().replace(/[-_\s]/g, '')
      let normalizedName = col
      
      // Normalizar nomes comuns
      if (['name', 'nome', 'cooperado'].includes(lower)) {
        normalizedName = 'nome'
      } else if (['email', 'email', 'e-mail', 'emai'].includes(lower)) {
        normalizedName = 'email'
      } else if (['phone', 'telefone', 'celular', 'whatsapp', 'numero', 'número'].includes(lower)) {
        normalizedName = 'telefone'
      }
      
      // Adicionar variável se não existir ainda
      if (!variables.includes(normalizedName)) {
        variables.push(normalizedName)
        
        // Criar descrição com exemplo do valor
        const exampleValue = firstRow[col]
        if (exampleValue) {
          descriptions[normalizedName] = `${normalizedName} (ex: ${exampleValue})`
        } else {
          descriptions[normalizedName] = normalizedName
        }
      }
    }

    return NextResponse.json({
      variables,
      descriptions,
      totalRows: data.length
    })

  } catch (error) {
    console.error('Erro ao processar preview:', error)
    return NextResponse.json(
      { error: 'Erro ao processar arquivo', details: error instanceof Error ? error.message : 'Erro desconhecido' },
      { status: 500 }
    )
  }
}
