import { prisma } from './lib/db'
import * as dotenv from 'dotenv'

dotenv.config()

async function checkDetails() {
  const campaign = await prisma.campaign.findFirst({
    where: { title: 'Teste 4' },
    select: {
      id: true,
      title: true,
      status: true,
      scheduleType: true,
      scheduledDate: true,
      startedAt: true,
      completedAt: true,
      dispatches: {
        orderBy: { sentAt: 'desc' },
        take: 1,
        select: {
          status: true,
          sentAt: true,
          metadata: true
        }
      }
    }
  })
  
  console.log('\n📊 DETALHES DA CAMPANHA:')
  console.log('Status:', campaign?.status)
  console.log('Tipo:', campaign?.scheduleType)
  console.log('Agendada para:', campaign?.scheduledDate?.toLocaleString('pt-BR'))
  console.log('Iniciada em:', campaign?.startedAt?.toLocaleString('pt-BR'))
  console.log('Concluída em:', campaign?.completedAt?.toLocaleString('pt-BR'))
  console.log('\n📤 ÚLTIMO DISPARO:')
  console.log(JSON.stringify(campaign?.dispatches[0], null, 2))
  
  await prisma.$disconnect()
}

checkDetails()
