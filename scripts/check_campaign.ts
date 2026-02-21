import { PrismaClient } from '@prisma/client'
import dotenv from 'dotenv'

dotenv.config({ path: '.env' })

const prisma = new PrismaClient()

async function checkCampaign() {
  try {
    console.log('🔍 Buscando campanhas recentes...\n')

    const campaigns = await prisma.campaign.findMany({
      where: {
        title: {
          contains: 'teste',
          mode: 'insensitive'
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 5,
      include: {
        executions: {
          orderBy: {
            startedAt: 'desc'
          },
          take: 1
        },
        dispatches: {
          take: 5
        }
      }
    })

    console.log(`📋 Encontradas ${campaigns.length} campanhas:\n`)

    for (const campaign of campaigns) {
      console.log(`\n${'='.repeat(80)}`)
      console.log(`📌 ${campaign.title}`)
      console.log(`   ID: ${campaign.id}`)
      console.log(`   Status: ${campaign.status}`)
      console.log(`   Ativo: ${campaign.isActive}`)
      console.log(`   Data Agendada: ${campaign.scheduledDate}`)
      console.log(`   Tipo Agendamento: ${campaign.scheduleType}`)
      console.log(`   Criada em: ${campaign.createdAt}`)
      console.log(`   Iniciada em: ${campaign.startedAt}`)
      console.log(`   Completada em: ${campaign.completedAt}`)
      
      if (campaign.executions.length > 0) {
        console.log(`\n   📊 Última Execução:`)
        const exec = campaign.executions[0]
        console.log(`      Status: ${exec.status}`)
        console.log(`      Total Processado: ${exec.totalProcessed}`)
        console.log(`      Sucesso: ${exec.successCount}`)
        console.log(`      Falha: ${exec.failureCount}`)
        console.log(`      Iniciada em: ${exec.startedAt}`)
        console.log(`      Completada em: ${exec.completedAt}`)
        if (exec.errorMessage) {
          console.log(`      ⚠️ Erro: ${exec.errorMessage}`)
        }
      }
      
      if (campaign.dispatches.length > 0) {
        console.log(`\n   📤 Disparos (últimos 5):`)
        for (const dispatch of campaign.dispatches) {
          console.log(`      - Status: ${dispatch.status}`)
          console.log(`        Erro: ${dispatch.errorMessage || 'N/A'}`)
          console.log(`        Enviado em: ${dispatch.sentAt}`)
        }
      }
    }

    console.log(`\n${'='.repeat(80)}\n`)

  } catch (error) {
    console.error('❌ Erro:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkCampaign()
