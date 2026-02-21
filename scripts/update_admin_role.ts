import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.update({
    where: { email: 'admin@mkteasy.com' },
    data: {
      role: 'DIRETOR',
    },
  });
  
  console.log('Role do usuário admin atualizado para DIRETOR:', admin);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
