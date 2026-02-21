
import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  try {
    // Limpar dados existentes
    await prisma.dispatch.deleteMany()
    await prisma.campaignExecution.deleteMany()
    await prisma.contact.deleteMany()
    await prisma.contactList.deleteMany()
    await prisma.campaign.deleteMany()
    await prisma.auditLog.deleteMany()
    await prisma.notification.deleteMany()
    await prisma.user.deleteMany()

    console.log('🧹 Limpando dados existentes...')

    // Criar usuários de teste
    const hashedPassword = await hash('johndoe123', 12)
    
    // Usuário admin obrigatório (teste)
    const adminUser = await prisma.user.create({
      data: {
        email: 'john@doe.com',
        password: hashedPassword,
        name: 'Admin Sistema',
        role: 'DIRETOR',
        phone: '+5511999998888',
        isActive: true
      }
    })

    // Diretor
    const diretor = await prisma.user.create({
      data: {
        email: 'diretor@empresa.com',
        password: await hash('diretor123', 12),
        name: 'Maria Silva',
        role: 'DIRETOR',
        phone: '+5511888887777',
        createdById: adminUser.id
      }
    })

    // Coordenador  
    const coordenador = await prisma.user.create({
      data: {
        email: 'coordenador@empresa.com',
        password: await hash('coord123', 12),
        name: 'João Santos',
        role: 'COORDENADOR',
        phone: '+5511777776666',
        createdById: diretor.id
      }
    })

    // Supervisor
    const supervisor = await prisma.user.create({
      data: {
        email: 'supervisor@empresa.com',
        password: await hash('super123', 12),
        name: 'Ana Costa',
        role: 'SUPERVISOR',
        phone: '+5511666665555',
        createdById: coordenador.id
      }
    })

    // Agente
    const agente = await prisma.user.create({
      data: {
        email: 'agente@empresa.com',
        password: await hash('agente123', 12),
        name: 'Carlos Oliveira',
        role: 'AGENTE',
        phone: '+5511555554444',
        createdById: supervisor.id
      }
    })

    console.log('👥 Usuários criados:')
    console.log(`   📧 Admin: john@doe.com / johndoe123`)
    console.log(`   📧 Diretor: diretor@empresa.com / diretor123`)
    console.log(`   📧 Coordenador: coordenador@empresa.com / coord123`)
    console.log(`   📧 Supervisor: supervisor@empresa.com / super123`)
    console.log(`   📧 Agente: agente@empresa.com / agente123`)

    // Criar lista de contatos de exemplo
    const contactListEmail = await prisma.contactList.create({
      data: {
        name: 'Clientes Premium',
        description: 'Lista de clientes premium para campanhas de email',
        type: 'EMAIL',
        totalCount: 5,
        validCount: 5,
        fileName: 'clientes_premium.csv'
      }
    })

    // Criar contatos para a lista
    await prisma.contact.createMany({
      data: [
        {
          name: 'Pedro Silva',
          email: 'pedro@exemplo.com',
          contactListId: contactListEmail.id,
          isValid: true
        },
        {
          name: 'Ana Souza', 
          email: 'ana@exemplo.com',
          contactListId: contactListEmail.id,
          isValid: true
        },
        {
          name: 'Carlos Lima',
          email: 'carlos@exemplo.com', 
          contactListId: contactListEmail.id,
          isValid: true
        },
        {
          name: 'Maria Santos',
          email: 'maria@exemplo.com',
          contactListId: contactListEmail.id,
          isValid: true
        },
        {
          name: 'João Oliveira',
          email: 'joao@exemplo.com',
          contactListId: contactListEmail.id,
          isValid: true
        }
      ]
    })

    // Criar campanhas de exemplo
    const campaignEmail = await prisma.campaign.create({
      data: {
        title: 'Promoção Black Friday',
        publicoAlvo: 'Clientes Premium',
        description: 'Campanha promocional para Black Friday direcionada aos clientes premium',
        type: 'EMAIL',
        status: 'CONCLUIDA',
        emailSubject: '🔥 Black Friday: 50% OFF em tudo!',
        emailBody: `
        <h2>Black Friday Exclusiva!</h2>
        <p>Olá {{nome}},</p>
        <p>Aproveite nossa promoção especial com <strong>50% de desconto</strong> em todos os produtos!</p>
        <p>Válida apenas hoje.</p>
        <p>Atenciosamente,<br>Equipe de Marketing</p>
        `,
        senderName: 'Marketing Empresa',
        scheduleType: 'IMEDIATO',
        dispatchRate: 30,
        totalContacts: 5,
        sentCount: 5,
        deliveredCount: 4,
        failedCount: 1,
        pendingCount: 0,
        successRate: 80.0,
        startedAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 dia atrás
        completedAt: new Date(Date.now() - 23 * 60 * 60 * 1000), // 23 horas atrás
        createdById: coordenador.id,
        contactListId: contactListEmail.id
      }
    })

    // Lista de WhatsApp
    const contactListWhatsApp = await prisma.contactList.create({
      data: {
        name: 'Prospects WhatsApp',
        description: 'Lista de prospects para campanhas de WhatsApp',
        type: 'WHATSAPP',
        totalCount: 3,
        validCount: 3,
        fileName: 'prospects_whatsapp.csv'
      }
    })

    await prisma.contact.createMany({
      data: [
        {
          name: 'Rafael Costa',
          phone: '+5511999998888',
          contactListId: contactListWhatsApp.id,
          isValid: true
        },
        {
          name: 'Lucia Mendes',
          phone: '+5511888887777', 
          contactListId: contactListWhatsApp.id,
          isValid: true
        },
        {
          name: 'Roberto Silva',
          phone: '+5511777776666',
          contactListId: contactListWhatsApp.id,
          isValid: true
        }
      ]
    })

    const campaignWhatsApp = await prisma.campaign.create({
      data: {
        title: 'Novos Produtos 2025',
        publicoAlvo: 'Prospects Interessados',
        description: 'Apresentação dos novos produtos para prospects qualificados',
        type: 'WHATSAPP',
        status: 'EM_EXECUCAO',
        whatsappMessage: 'Olá {{nome}}! 👋 Temos novidades incríveis para 2025! Quer conhecer nossos novos produtos? Entre em contato conosco.',
        scheduleType: 'AGENDADO_UNICO',
        scheduledDate: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 horas no futuro
        dispatchRate: 20,
        totalContacts: 3,
        sentCount: 1,
        deliveredCount: 1,
        failedCount: 0,
        pendingCount: 2,
        successRate: 100.0,
        createdById: coordenador.id,
        contactListId: contactListWhatsApp.id
      }
    })

    // Criar configurações do sistema
    await prisma.systemConfig.createMany({
      data: [
        {
          key: 'company_name',
          value: 'Sistema PDR - Campanhas de Marketing',
          updatedBy: diretor.id
        },
        {
          key: 'default_dispatch_rate_email',
          value: '30',
          updatedBy: diretor.id
        },
        {
          key: 'default_dispatch_rate_whatsapp',
          value: '20',
          updatedBy: diretor.id
        },
        {
          key: 'max_file_size_mb',
          value: '50',
          updatedBy: diretor.id
        }
      ]
    })

    console.log('📧 Campanhas de exemplo criadas')
    console.log('📞 Listas de contatos criadas')
    console.log('⚙️  Configurações do sistema definidas')
    console.log('✅ Seed concluído com sucesso!')

  } catch (error) {
    console.error('❌ Erro durante seed:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
