import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';

// Carregar variáveis de ambiente
dotenv.config();

const prisma = new PrismaClient();

async function deleteUser() {
  try {
    const email = 'lucasmrnbr@gmail.com';
    
    // Primeiro, verificar se o usuário existe
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        campaigns: true,
      }
    });

    if (!user) {
      console.log(`❌ Usuário com email ${email} não encontrado.`);
      return;
    }

    console.log(`\n📋 Usuário encontrado:`);
    console.log(`   ID: ${user.id}`);
    console.log(`   Nome: ${user.name}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Role: ${user.role}`);
    console.log(`   Campanhas criadas: ${user.campaigns.length}`);

    // Deletar o usuário
    await prisma.user.delete({
      where: { email }
    });

    console.log(`\n✅ Usuário ${email} foi excluído com sucesso!`);
    
  } catch (error) {
    console.error('❌ Erro ao excluir usuário:', error);
  } finally {
    await prisma.$disconnect();
  }
}

deleteUser();
