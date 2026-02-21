
import { PrismaClient } from '@prisma/client'
import { config } from 'dotenv'

// Carregar variáveis de ambiente
config()

const prisma = new PrismaClient()

async function main() {
  console.log('🔍 Verificando campanhas...\n')

  // Buscar todas as campanhas
  const allCampaigns = await prisma.campaign.findMany({
    select: {
      id: true,
      title: true,
      type: true,
      status: true,
      isActive: true,
      createdAt: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  })

  console.log(`📊 Total de campanhas no banco: ${allCampaigns.length}\n`)

  if (allCampaigns.length > 0) {
    console.log('📋 Lista de campanhas:')
    console.log('═══════════════════════════════════════════════════════════')
    allCampaigns.forEach((campaign, index) => {
      console.log(`${index + 1}. ${campaign.title}`)
      console.log(`   ID: ${campaign.id}`)
      console.log(`   Tipo: ${campaign.type}`)
      console.log(`   Status: ${campaign.status}`)
      console.log(`   Ativa: ${campaign.isActive ? 'SIM' : 'NÃO'}`)
      console.log(`   Criada em: ${campaign.createdAt.toLocaleString('pt-BR')}`)
      console.log('───────────────────────────────────────────────────────────')
    })

    // Contar campanhas por status
    const statusCount: Record<string, number> = {}
    allCampaigns.forEach(campaign => {
      statusCount[campaign.status] = (statusCount[campaign.status] || 0) + 1
    })

    console.log('\n📈 Campanhas por status:')
    Object.entries(statusCount).forEach(([status, count]) => {
      console.log(`   ${status}: ${count}`)
    })

    // Contar campanhas ativas vs inativas
    const activeCount = allCampaigns.filter(c => c.isActive).length
    const inactiveCount = allCampaigns.filter(c => !c.isActive).length
    
    console.log('\n🔌 Status de ativação:')
    console.log(`   Ativas: ${activeCount}`)
    console.log(`   Inativas: ${inactiveCount}`)

    // Atualizar campanhas que não estão em RASCUNHO para serem inativas
    console.log('\n🔧 Atualizando campanhas...')
    
    const result = await prisma.campaign.updateMany({
      where: {
        OR: [
          { status: 'CONCLUIDA' },
          { status: 'CANCELADA' },
          { status: 'FALHADA' }
        ],
        isActive: true
      },
      data: {
        isActive: false
      }
    })

    console.log(`✅ ${result.count} campanhas finalizadas foram marcadas como inativas`)

    // Verificar estado final
    console.log('\n📊 Verificação final...')
    const finalCampaigns = await prisma.campaign.findMany({
      select: {
        status: true,
        isActive: true
      }
    })

    const finalActiveCount = finalCampaigns.filter(c => c.isActive).length
    const finalInactiveCount = finalCampaigns.filter(c => !c.isActive).length
    
    console.log(`   Total: ${finalCampaigns.length}`)
    console.log(`   Ativas: ${finalActiveCount}`)
    console.log(`   Inativas: ${finalInactiveCount}`)
  } else {
    console.log('ℹ️  Nenhuma campanha encontrada no banco de dados')
  }

  console.log('\n✅ Verificação concluída!')
}

main()
  .catch(error => {
    console.error('❌ Erro:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
