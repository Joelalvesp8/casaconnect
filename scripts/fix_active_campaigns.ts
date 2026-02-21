import { PrismaClient } from '@prisma/client'
import dotenv from 'dotenv'

// Carregar variáveis de ambiente
dotenv.config({ path: '.env' })

const prisma = new PrismaClient()

async function fixActiveCampaigns() {
  console.log('🔧 Corrigindo campanhas ativas em rascunho...\n')

  try {
    // Buscar campanhas ativas que estão em rascunho e têm data agendada
    const campaigns = await prisma.campaign.findMany({
      where: {
        isActive: true,
        status: 'RASCUNHO',
        scheduledDate: {
          not: null
        }
      }
    })

    console.log(`📋 Encontradas ${campaigns.length} campanhas para corrigir\n`)

    if (campaigns.length === 0) {
      console.log('✅ Nenhuma campanha precisa ser corrigida!')
      return
    }

    for (const campaign of campaigns) {
      console.log(`\n🔄 Corrigindo: ${campaign.title}`)
      console.log(`   ID: ${campaign.id}`)
      console.log(`   Status atual: ${campaign.status}`)
      console.log(`   Data agendada: ${campaign.scheduledDate}`)

      await prisma.campaign.update({
        where: { id: campaign.id },
        data: {
          status: 'AGENDADA'
        }
      })

      console.log(`   ✓ Status atualizado para: AGENDADA`)
    }

    console.log(`\n\n✅ Processo concluído! ${campaigns.length} campanhas corrigidas.`)

  } catch (error) {
    console.error('❌ Erro ao corrigir campanhas:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

fixActiveCampaigns()
