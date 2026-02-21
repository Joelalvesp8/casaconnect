import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function testLogin() {
  const email = 'diretoria.medica@grupohospitalcasa.com.br'
  const password = '#Formul@1'
  
  console.log(`\n🔍 Testando login com: ${email}`)
  
  try {
    const user = await prisma.user.findUnique({
      where: { email: email, isActive: true }
    })
    
    if (!user) {
      console.log('❌ Usuário não encontrado ou inativo')
      return
    }
    
    console.log(`✅ Usuário encontrado: ${user.name} (${user.role})`)
    
    const isPasswordValid = await bcrypt.compare(password, user.password)
    
    if (isPasswordValid) {
      console.log('✅ Senha correta!')
    } else {
      console.log('❌ Senha incorreta')
    }
  } catch (error) {
    console.error('❌ Erro:', error.message)
  } finally {
    await prisma.$disconnect()
  }
}

testLogin()
