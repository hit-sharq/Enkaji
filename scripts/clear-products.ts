import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔌 Connecting to database...');
  await prisma.$connect();
  console.log('✅ Database connected');

  const blockingModels = [
    { name: 'OrderItem', count: () => prisma.orderItem.count(), deleteMany: () => prisma.orderItem.deleteMany({}) },
    { name: 'BulkOrderItem', count: () => prisma.bulkOrderItem.count(), deleteMany: () => prisma.bulkOrderItem.deleteMany({}) },
    { name: 'PurchaseOrderItem', count: () => prisma.purchaseOrderItem.count(), deleteMany: () => prisma.purchaseOrderItem.deleteMany({}) },
    { name: 'StockTransferItem', count: () => prisma.stockTransferItem.count(), deleteMany: () => prisma.stockTransferItem.deleteMany({}) },
    { name: 'StockAdjustmentItem', count: () => prisma.stockAdjustmentItem.count(), deleteMany: () => prisma.stockAdjustmentItem.deleteMany({}) },
  ];

  console.log('🔄 Deleting dependent records without onDelete cascades...');
  for (const m of blockingModels) {
    const count = await m.count();
    if (count > 0) {
      console.log(`  Deleting ${count} ${m.name}(s)...`);
      await m.deleteMany();
    }
  }

  console.log('🔄 Deleting products (this cascades to related records with onDelete: Cascade / SetNull)...');
  const productCount = await prisma.product.count();
  if (productCount > 0) {
    console.log(`  Deleting ${productCount} product(s)...`);
    await prisma.product.deleteMany({});
  } else {
    console.log('  No products found to delete.');
  }

  console.log('✅ All products and dependent data cleared successfully.');
}

main()
  .catch((e) => {
    console.error('❌ Error clearing products:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
