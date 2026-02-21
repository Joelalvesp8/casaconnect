
import { prisma } from './lib/db'
import * as dotenv from 'dotenv'

dotenv.config()

async function checkCampaign() {
  const campaign = await prisma.campaign.findFirst({
    where: { title: 'Teste 4' },
    select: {
      id: true,
      title: true,
      whatsappMedia: true,
      whatsappImage: true,
      whatsappMediaType: true
    }
  })
  
  console.log('\n🔍 CAMPANHA NO BANCO:')
  console.log('ID:', campaign?.id)
  console.log('Título:', campaign?.title)
  console.log('whatsappMedia existe?', !!campaign?.whatsappMedia)
  console.log('whatsappMedia length:', campaign?.whatsappMedia?.length || 0)
  console.log('whatsappMedia preview:', campaign?.whatsappMedia?.substring(0, 100) || 'VAZIO')
  console.log('whatsappImage:', campaign?.whatsappImage || 'NULO')
  console.log('whatsappMediaType:', campaign?.whatsappMediaType || 'NULO')
  
  await prisma.$disconnect()
}

checkCampaign()
