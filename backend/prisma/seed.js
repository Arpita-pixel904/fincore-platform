import pkg from '@prisma/client';
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

async function main() {
  // 1. System Clearing Account (Source of initial funds)
  const clearing = await prisma.account.upsert({
    where: { accountNumber: 'FC-SYS-CLEARING-01' },
    update: {},
    create: {
      accountNumber: 'FC-SYS-CLEARING-01',
      ownerName: 'FinCore Settlement Clearing',
      accountType: 'SYSTEM_CLEARING',
      availableBalance: 10000000.00,
    },
  });

  // 2. Primary Customer Account
  const arpitaAcc = await prisma.account.upsert({
    where: { accountNumber: 'FC-0049-8821' },
    update: {},
    create: {
      accountNumber: 'FC-0049-8821',
      ownerName: 'Arpita Gupta',
      accountType: 'CUSTOMER_WALLET',
      availableBalance: 148500.00,
      heldBalance: 4500.00,
    },
  });

  // 3. Balanced Double-Entry Genesis Transaction
  const existingTx = await prisma.transaction.findUnique({
    where: { referenceId: 'REF-GENESIS-001' },
  });

  if (!existingTx) {
    await prisma.transaction.create({
      data: {
        referenceId: 'REF-GENESIS-001',
        idempotencyKey: 'idem-genesis-001',
        category: 'DEPOSIT',
        status: 'SETTLED',
        amount: 148500.00,
        description: 'Initial Wallet Funding Settlement',
        settledAt: new Date(),
        ledgerEntries: {
          create: [
            {
              accountId: clearing.id,
              direction: 'DEBIT',
              amount: 148500.00,
              balanceAfter: 10000000.00,
            },
            {
              accountId: arpitaAcc.id,
              direction: 'CREDIT',
              amount: 148500.00,
              balanceAfter: 148500.00,
            },
          ],
        },
        settlement: {
          create: {
            batchNumber: 'BATCH-20261208-01',
            settledAmount: 148500.00,
          },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        entityType: 'ACCOUNT',
        entityId: arpitaAcc.id,
        action: 'GENESIS_SEED_COMPLETED',
        actorId: 'SYSTEM_BOOTSTRAP',
        payload: { initialBalance: 148500.00, currency: 'INR' },
      },
    });
  }

  console.log('FinCore Double-Entry Ledger seeded successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });