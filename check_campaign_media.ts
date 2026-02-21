import { prisma } from './lib/db'
import * as dotenv from 'dotenv'

dotenv.config()

async function testMediaProcessing() {
  // Buscar a campanha
  const campaign = await prisma.campaign.findFirst({
    where: { title: 'Teste 4' },
    select: {
      id: true,
      title: true,
      whatsappMedia: true,
      whatsappMediaType: true,
      sector: {
        select: {
          name: true,
          token: true
        }
      }
    }
  })
  
  if (!campaign) {
    console.log('❌ Campanha não encontrada')
    await prisma.$disconnect()
    return
  }
  
  console.log('\n🧪 TESTE DE PROCESSAMENTO DE MÍDIA\n')
  console.log('whatsappMedia existe?', !!campaign.whatsappMedia)
  console.log('whatsappMedia length:', campaign.whatsappMedia?.length || 0)
  console.log('whatsappMedia preview:', campaign.whatsappMedia?.substring(0, 100))
  
  // Simular o processamento do scheduler
  const mediaUrl = campaign.whatsappMedia
  let finalMediaBase64 = ""
  
  if (mediaUrl) {
    console.log(`\n[SCHEDULER] 🔍 Processando mídia (${mediaUrl.length} chars)`)
    
    // Remover prefixo data: se presente
    if (mediaUrl.startsWith('data:')) {
      const commaIndex = mediaUrl.indexOf(',')
      if (commaIndex !== -1) {
        finalMediaBase64 = mediaUrl.substring(commaIndex + 1)
        console.log(`[SCHEDULER] ✓ Prefixo removido (${mediaUrl.length} -> ${finalMediaBase64.length} chars)`)
      } else {
        finalMediaBase64 = mediaUrl
        console.log('[SCHEDULER] ⚠️ Formato data: inesperado, usando como está')
      }
    } else {
      finalMediaBase64 = mediaUrl
      console.log('[SCHEDULER] ✓ Base64 puro (sem prefixo)')
    }
    
    console.log(`[SCHEDULER] 📊 Base64 final: ${finalMediaBase64.length} chars`)
    console.log(`[SCHEDULER] 📊 Preview do base64 final: ${finalMediaBase64.substring(0, 100)}`)
  }
  
  // Montar o payload como o scheduler faz
  const payload = {
    body: {
      título_campanha: campaign.title,
      tipo_campanha: 'WHATSAPP',
      contato: '5521998650891',
      mensagem_wp: 'Oi Joel teste 4!',
      mídia: finalMediaBase64,
      setor: campaign.sector?.name || "",
      token: campaign.sector?.token || ""
    }
  }
  
  console.log('\n📤 PAYLOAD QUE SERIA ENVIADO:')
  console.log(JSON.stringify({
    ...payload,
    body: {
      ...payload.body,
      mídia: finalMediaBase64 ? `[${finalMediaBase64.length} chars de base64]` : ""
    }
  }, null, 2))
  
  console.log('\n✅ Valor do campo "mídia":', finalMediaBase64 ? `${finalMediaBase64.length} chars` : 'VAZIO')
  
  await prisma.$disconnect()
}

testMediaProcessing()
