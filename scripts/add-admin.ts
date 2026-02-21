
import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  try {
    // Verificar se o usuário já existe
    const existingUser = await prisma.user.findUnique({
      where: { email: 'diretoria.médica@grupohospitalcasa.com.br' }
    })

    if (existingUser) {
      console.log('⚠️  Usuário já existe!')
      console.log(`   📧 Email: ${existingUser.email}`)
      console.log(`   👤 Nome: ${existingUser.name}`)
      return
    }

    // Criar senha hash
    const hashedPassword = await hash('#Formul@1', 12)
    
    // Criar novo usuário administrador
    const newAdmin = await prisma.user.create({
      data: {
        email: 'diretoria.médica@grupohospitalcasa.com.br',
        password: hashedPassword,
        name: 'Diretoria Médica',
        role: 'DIRETOR',
        phone: '+5511000000000',
        isActive: true
      }
    })

    console.log('✅ Novo administrador criado com sucesso!')
    console.log(`   📧 Email: ${newAdmin.email}`)
    console.log(`   🔑 Senha: #Formul@1`)
    console.log(`   👤 Nome: ${newAdmin.name}`)
    console.log(`   🎯 Cargo: ${newAdmin.role}`)

  } catch (error) {
    console.error('❌ Erro ao criar administrador:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
