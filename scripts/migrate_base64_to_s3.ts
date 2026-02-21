import { prisma } from '../lib/db'
import { uploadFileToS3 } from '../lib/s3-utils'

async function migrateBase64ToS3() {
  console.log('🔄 Iniciando migração de campanhas com base64 para S3...\n')
  
  // Buscar todas as campanhas com whatsappMedia em base64
  const campaigns = await prisma.campaign.findMany({
    where: {
      whatsappMedia: {
        startsWith: 'data:'
      }
    }
  })
  
  console.log(`📋 Encontradas ${campaigns.length} campanha(s) com base64\n`)
  
  if (campaigns.length === 0) {
    console.log('✅ Nenhuma campanha precisa ser migrada!')
    return
  }
  
  let successCount = 0
  let errorCount = 0
  
  for (const campaign of campaigns) {
    try {
      console.log(`\n🔄 Processando: ${campaign.title} (${campaign.id})`)
      
      const base64Data = campaign.whatsappMedia
      
      if (!base64Data) {
        console.log('   ⏭️ Pulando - sem dados')
        continue
      }
      
      // Extrair MIME type e dados base64
      const base64Match = base64Data.match(/^data:([^;]+);base64,(.+)$/)
      
      if (!base64Match) {
        console.log('   ❌ Formato de base64 inválido')
        errorCount++
        continue
      }
      
      const mimeType = base64Match[1]
      const base64Content = base64Match[2]
      
      console.log(`   📎 Tipo: ${mimeType}`)
      console.log(`   📦 Tamanho base64: ${base64Content.length} caracteres`)
      
      // Converter base64 para buffer
      const buffer = Buffer.from(base64Content, 'base64')
      
      // Gerar nome do arquivo
      const extension = mimeType.split('/')[1]?.split('+')[0] || 'bin'
      const fileName = `migrated-${campaign.id}-${Date.now()}.${extension}`
      
      console.log(`   📤 Enviando para S3: ${fileName}`)
      
      // Upload para S3
      const s3Path = await uploadFileToS3(buffer, fileName, mimeType)
      
      console.log(`   ✅ Arquivo enviado: ${s3Path}`)
      
      // Atualizar campanha com o caminho S3
      await prisma.campaign.update({
        where: { id: campaign.id },
        data: {
          whatsappMedia: s3Path
        }
      })
      
      console.log(`   ✅ Campanha atualizada!`)
      successCount++
      
    } catch (error) {
      console.error(`   ❌ Erro:`, error)
      errorCount++
    }
  }
  
  console.log('\n' + '='.repeat(60))
  console.log(`📊 Resultado da migração:`)
  console.log(`   ✅ Sucesso: ${successCount}`)
  console.log(`   ❌ Erros: ${errorCount}`)
  console.log(`   📋 Total: ${campaigns.length}`)
  console.log('='.repeat(60))
  
  await prisma.$disconnect()
}

migrateBase64ToS3().catch(console.error)
