import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  try {
    console.log('🔍 Verificando usuários existentes...')
    
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      }
    })
    
    console.log('\n📋 Usuários encontrados:')
    users.forEach(user => {
      console.log(`  - ${user.email} (${user.role}) - ${user.name}`)
    })
    
    // Atualizar ou criar admin
    const adminEmail = 'diretoria.medica@grupohospitalcasa.com.br'
    const adminPassword = '#Formul@1'
    const hashedPassword = await bcrypt.hash(adminPassword, 10)
    
    console.log('\n🔧 Atualizando/criando administrador...')
    
    const admin = await prisma.user.upsert({
      where: { email: adminEmail },
      update: {
        password: hashedPassword,
        role: 'DIRETOR',
        name: 'Administrador',
      },
      create: {
        email: adminEmail,
        password: hashedPassword,
        name: 'Administrador',
        role: 'DIRETOR',
      },
    })
    
    console.log('\n✅ Administrador configurado:')
    console.log(`   Email: ${admin.email}`)
    console.log(`   Senha: #Formul@1`)
    console.log(`   Role: ${admin.role}`)
    
  } catch (error) {
    console.error('❌ Erro:', error)
  } finally {
    await prisma.$disconnect()
  }
}

main()
