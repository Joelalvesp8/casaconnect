import { PrismaClient } from '@prisma/client'
import dotenv from 'dotenv'

dotenv.config({ path: '.env' })

const prisma = new PrismaClient()

async function checkCampaignDetails() {
  try {
    console.log('🔍 Verificando detalhes da campanha "teste 3"...\n')

    const campaign = await prisma.campaign.findFirst({
      where: {
        title: 'teste 3'
      },
      include: {
        contactList: {
          include: {
            contacts: true
          }
        },
        executions: true,
        dispatches: true
      }
    })

    if (!campaign) {
      console.log('❌ Campanha não encontrada!')
      return
    }

    console.log(`📌 Campanha: ${campaign.title}`)
    console.log(`   ID: ${campaign.id}`)
    console.log(`   Status: ${campaign.status}`)
    console.log(`   Ativo: ${campaign.isActive}`)
    console.log(`   Data Agendada: ${campaign.scheduledDate}`)
    console.log(`   Tipo: ${campaign.type}`)
    console.log(`   Mensagem WhatsApp: ${campaign.whatsappMessage?.substring(0, 50)}...`)
    console.log(`   Imagem WhatsApp: ${campaign.whatsappImage || 'N/A'}`)
    
    console.log(`\n📋 Lista de Contatos:`)
    if (!campaign.contactList) {
      console.log(`   ❌ PROBLEMA: Nenhuma lista de contatos associada!`)
    } else {
      console.log(`   Nome: ${campaign.contactList.name}`)
      console.log(`   Total de contatos: ${campaign.contactList.contacts.length}`)
      
      if (campaign.contactList.contacts.length === 0) {
        console.log(`   ❌ PROBLEMA: Lista de contatos está vazia!`)
      } else {
        console.log(`\n   👥 Contatos:`)
        campaign.contactList.contacts.forEach((contact, i) => {
          console.log(`      ${i + 1}. ${contact.name} - ${contact.phone}`)
        })
      }
    }
    
    console.log(`\n📊 Execuções: ${campaign.executions.length}`)
    console.log(`📤 Disparos: ${campaign.dispatches.length}`)

  } catch (error) {
    console.error('❌ Erro:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkCampaignDetails()
