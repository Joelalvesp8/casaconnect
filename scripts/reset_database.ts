
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function resetDatabase() {
  try {
    console.log('🔄 Iniciando limpeza do banco de dados...\n')

    // 1. Deletar todos os dispatches
    const deletedDispatches = await prisma.dispatch.deleteMany({})
    console.log(`✅ ${deletedDispatches.count} disparos removidos`)

    // 2. Deletar todas as execuções de campanha
    const deletedExecutions = await prisma.campaignExecution.deleteMany({})
    console.log(`✅ ${deletedExecutions.count} execuções de campanha removidas`)

    // 3. Deletar todas as campanhas
    const deletedCampaigns = await prisma.campaign.deleteMany({})
    console.log(`✅ ${deletedCampaigns.count} campanhas removidas`)

    // 4. Deletar todos os contatos
    const deletedContacts = await prisma.contact.deleteMany({})
    console.log(`✅ ${deletedContacts.count} contatos removidos`)

    // 5. Deletar todas as listas de contatos
    const deletedContactLists = await prisma.contactList.deleteMany({})
    console.log(`✅ ${deletedContactLists.count} listas de contatos removidas`)

    // 6. Deletar todas as notificações
    const deletedNotifications = await prisma.notification.deleteMany({})
    console.log(`✅ ${deletedNotifications.count} notificações removidas`)

    // 7. Deletar todos os logs de auditoria
    const deletedAuditLogs = await prisma.auditLog.deleteMany({})
    console.log(`✅ ${deletedAuditLogs.count} logs de auditoria removidos`)

    // 8. Deletar todos os usuários exceto diretoria.medica@grupohospitalcasa.com.br
    const deletedUsers = await prisma.user.deleteMany({
      where: {
        email: {
          not: 'diretoria.medica@grupohospitalcasa.com.br'
        }
      }
    })
    console.log(`✅ ${deletedUsers.count} usuários removidos (mantido apenas diretoria.medica)`)

    // 9. Verificar se o usuário principal existe
    const mainUser = await prisma.user.findUnique({
      where: {
        email: 'diretoria.medica@grupohospitalcasa.com.br'
      }
    })

    if (mainUser) {
      console.log(`\n✅ Usuário principal mantido:`)
      console.log(`   Email: ${mainUser.email}`)
      console.log(`   Nome: ${mainUser.name}`)
      console.log(`   Função: ${mainUser.role}`)
    } else {
      console.log('\n⚠️  ATENÇÃO: Usuário principal não encontrado!')
    }

    console.log('\n🎉 Limpeza do banco de dados concluída com sucesso!')
    console.log('📊 Todas as métricas foram zeradas\n')

  } catch (error) {
    console.error('❌ Erro ao limpar o banco de dados:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

resetDatabase()
  .then(() => {
    console.log('✅ Script finalizado')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Script falhou:', error)
    process.exit(1)
  })
