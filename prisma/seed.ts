import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const password = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@agentpay.ng' },
    update: {},
    create: {
      email: 'admin@agentpay.ng',
      name: 'Admin User',
      password,
      role: 'ADMIN',
    },
  });
  console.log(`Created admin: ${admin.email}`);

  const cfo = await prisma.user.upsert({
    where: { email: 'cfo@agentpay.ng' },
    update: {},
    create: {
      email: 'cfo@agentpay.ng',
      name: 'Chinedu Okoro',
      password,
      role: 'MANAGER',
    },
  });
  console.log(`Created CFO: ${cfo.email}`);

  const tolu = await prisma.user.upsert({
    where: { email: 'tolu@agentpay.ng' },
    update: {},
    create: {
      email: 'tolu@agentpay.ng',
      name: 'Tolu Adeyemi',
      password,
      role: 'STAFF',
      managerId: cfo.id,
    },
  });
  console.log(`Created staff: ${tolu.email}`);

  console.log('\nSeed completed successfully!');
  console.log('Test users:');
  console.log('  ADMIN:   admin@agentpay.ng / password123');
  console.log('  MANAGER: cfo@agentpay.ng / password123');
  console.log('  STAFF:   tolu@agentpay.ng / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
