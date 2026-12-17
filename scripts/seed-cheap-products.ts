import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔌 Connecting to database...');
  await prisma.$connect();
  console.log('✅ Database connected');

  // Get existing categories
  const categories = await prisma.category.findMany();
  if (categories.length === 0) {
    console.error('❌ No categories found. Please run seed.ts first.');
    process.exit(1);
  }

  // Get existing sellers
  const sellers = await prisma.user.findMany({
    where: { role: 'SELLER' },
    take: 5,
  });

  if (sellers.length === 0) {
    console.error('❌ No sellers found. Please create seller accounts first.');
    process.exit(1);
  }

  console.log(`📦 Found ${categories.length} categories and ${sellers.length} sellers`);

  // Find category IDs
  const foodCategory = categories.find(c => c.slug === 'food-beverages') || categories[0];
  const electronicsCategory = categories.find(c => c.slug === 'electronics') || categories[0];

  // Cheap products for payment testing (20-50 KES)
  const cheapProducts = [
    {
      name: 'Nairobi Coffee Beans (250g)',
      description: 'Freshly roasted Kenyan coffee beans from Nairobi highlands. Perfect for morning brew.',
      price: 45,
      images: ['/placeholder.png'],
      categoryId: foodCategory.id,
      sellerId: sellers[0].id,
      inventory: 50,
      weight: 0.25,
    },
    {
      name: 'Kenya Tea Leaves (100g)',
      description: 'Premium Kenyan tea leaves from Kericho. Strong and flavorful.',
      price: 35,
      images: ['/placeholder.png'],
      categoryId: foodCategory.id,
      sellerId: sellers[1]?.id || sellers[0].id,
      inventory: 100,
      weight: 0.1,
    },
    {
      name: 'Chapati Flour (1kg)',
      description: 'Premium wheat flour for making chapatis. High quality, locally milled.',
      price: 55,
      images: ['/placeholder.png'],
      categoryId: foodCategory.id,
      sellerId: sellers[1]?.id || sellers[0].id,
      inventory: 80,
      weight: 1.0,
    },
    {
      name: 'Sugar (1kg)',
      description: 'Refined white sugar for tea, coffee, and baking.',
      price: 120,
      images: ['/placeholder.png'],
      categoryId: foodCategory.id,
      sellerId: sellers[1]?.id || sellers[0].id,
      inventory: 200,
      weight: 1.0,
    },
    {
      name: 'Cooking Oil (500ml)',
      description: 'Pure cooking oil for everyday cooking. Healthy and affordable.',
      price: 95,
      images: ['/placeholder.png'],
      categoryId: foodCategory.id,
      sellerId: sellers[0].id,
      inventory: 150,
      weight: 0.5,
    },
    {
      name: 'Rice (1kg)',
      description: 'Premium grade rice for everyday meals.',
      price: 85,
      images: ['/placeholder.png'],
      categoryId: foodCategory.id,
      sellerId: sellers[0].id,
      inventory: 100,
      weight: 1.0,
    },
    {
      name: 'Salt (1kg)',
      description: 'Iodized table salt for cooking and food preservation.',
      price: 35,
      images: ['/placeholder.png'],
      categoryId: foodCategory.id,
      sellerId: sellers[1]?.id || sellers[0].id,
      inventory: 200,
      weight: 1.0,
    },
    {
      name: 'Cooking Fat (500g)',
      description: 'Vegetable cooking fat for frying and baking.',
      price: 65,
      images: ['/placeholder.png'],
      categoryId: foodCategory.id,
      sellerId: sellers[0].id,
      inventory: 100,
      weight: 0.5,
    },
    {
      name: 'Rice (2kg)',
      description: 'Premium grade rice for family meals.',
      price: 140,
      images: ['/placeholder.png'],
      categoryId: foodCategory.id,
      sellerId: sellers[0].id,
      inventory: 60,
      weight: 2.0,
    },
    {
      name: 'Maize Flour (2kg)',
      description: 'Premium maize flour for ugali. A staple in every Kenyan home.',
      price: 90,
      images: ['/placeholder.png'],
      categoryId: foodCategory.id,
      sellerId: sellers[1]?.id || sellers[0].id,
      inventory: 100,
      weight: 2.0,
    },
  ];

  console.log('🌱 Seeding cheap products for payment testing...');

  for (const product of cheapProducts) {
    try {
      const createdProduct = await prisma.product.create({
        data: {
          id: `prod-cheap-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: product.name,
          description: product.description,
          price: product.price,
          images: product.images,
          categoryId: product.categoryId,
          sellerId: product.sellerId,
          inventory: product.inventory,
          weight: product.weight,
          isActive: true,
          isShopApproved: true,
          isFeatured: true,
        },
      });
      console.log(`✅ Created: ${product.name} - KES ${product.price}`);
    } catch (error) {
      console.error(`❌ Failed to create ${product.name}:`, (error as Error).message);
    }
  }

  console.log('\n✅ Cheap products seeding complete!');
  console.log('\n📋 Products created:');
  cheapProducts.forEach((p, i) => {
    console.log(`   ${i + 1}. ${p.name} - KES ${p.price}`);
  });

  // Verify
  const totalProducts = await prisma.product.count();
  console.log(`\n📊 Total products in database: ${totalProducts}`);
}

main()
  .catch((e) => {
    console.error('Error seeding products:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
