import { PrismaClient } from '@prisma/client'
import * as dotenv from 'dotenv'

// Carregar variáveis de ambiente
dotenv.config()

const prisma = new PrismaClient()

async function checkCampaignMedia() {
  try {
    // Buscar todas as campanhas
    const campaigns = await prisma.campaign.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        title: true,
        type: true,
        whatsappMessage: true,
        whatsappMedia: true,
        whatsappMediaType: true,
        whatsappMediaName: true,
        whatsappImage: true,
        createdAt: true
      }
    })

    console.log('\n=== ÚLTIMAS 5 CAMPANHAS ===\n')
    
    for (const campaign of campaigns) {
      console.log(`\n📋 Campanha: ${campaign.title}`)
      console.log(`   ID: ${campaign.id}`)
      console.log(`   Tipo: ${campaign.type}`)
      console.log(`   Criada em: ${campaign.createdAt}`)
      
      if (campaign.type === 'WHATSAPP') {
        console.log(`   Mensagem: ${campaign.whatsappMessage?.substring(0, 50) || 'N/A'}...`)
        
        // Verificar campo whatsappMedia (novo)
        if (campaign.whatsappMedia) {
          const length = campaign.whatsappMedia.length
          const preview = campaign.whatsappMedia.substring(0, 100)
          console.log(`   ✓ whatsappMedia: ${length} chars`)
          console.log(`   ✓ Tipo: ${campaign.whatsappMediaType || 'N/A'}`)
          console.log(`   ✓ Nome: ${campaign.whatsappMediaName || 'N/A'}`)
          console.log(`   ✓ Preview: ${preview}...`)
          
          // Verificar se tem prefixo data:
          if (preview.startsWith('data:')) {
            console.log(`   ⚠️ ALERTA: Contém prefixo "data:"`)
          }
        } else {
          console.log(`   ✗ whatsappMedia: VAZIO ou NULL`)
        }
        
        // Verificar campo whatsappImage (antigo)
        if (campaign.whatsappImage) {
          console.log(`   ⚠️ whatsappImage (deprecated): ${campaign.whatsappImage.length} chars`)
        }
      }
    }

    console.log('\n========================\n')
  } catch (error) {
    console.error('Erro:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkCampaignMedia()
