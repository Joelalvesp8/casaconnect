import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('admin123', 10);
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@mkteasy.com' },
    update: {
      password: hashedPassword,
    },
    create: {
      email: 'admin@mkteasy.com',
      name: 'Admin',
      password: hashedPassword,
    },
  });
  
  console.log('Usuário admin criado/atualizado:', admin);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
