import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');
  
  // Clean DB
  await prisma.portfolioItem.deleteMany({});
  await prisma.user.deleteMany({});
  
  // Create Demo User
  const password = await bcrypt.hash('password123', 10);
  const user = await prisma.user.create({
    data: {
      email: 'demo@sahamcerdas.com',
      password,
      name: 'Demo User'
    }
  });

  // Create Demo Portfolios
  await prisma.portfolioItem.createMany({
    data: [
      { userId: user.id, stockSymbol: 'BBCA', shares: 100, avgBuyPrice: 9000 },
      { userId: user.id, stockSymbol: 'GOTO', shares: 5000, avgBuyPrice: 85 },
      { userId: user.id, stockSymbol: 'TLKM', shares: 300, avgBuyPrice: 3800 }
    ]
  });

  console.log('Database seeded!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
