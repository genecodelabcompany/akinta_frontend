import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding KINTA database...");

  // Subscription plans
  const plans = await Promise.all([
    prisma.subscriptionPlan.upsert({
      where: { slug: "free" },
      update: {},
      create: {
        name: "Free",
        slug: "free",
        description: "Get started for free",
        monthlyPrice: 0,
        maxProducts: 20,
        maxAiRequests: 0,
        maxWhatsappMessages: 0,
        maxSourcingRequests: 0,
        maxStaffAccounts: 1,
        storageGb: 1,
        hasAdvancedAnalytics: false,
        hasApiAccess: false,
        hasBroadcastMessages: false,
        features: ["20 products", "Basic analytics", "Standard checkout"],
        isActive: true,
        sortOrder: 1,
      },
    }),
    prisma.subscriptionPlan.upsert({
      where: { slug: "starter" },
      update: {},
      create: {
        name: "Starter",
        slug: "starter",
        description: "For growing sellers",
        monthlyPrice: 49,
        yearlyPrice: 490,
        maxProducts: 100,
        maxAiRequests: 50,
        maxWhatsappMessages: 200,
        maxSourcingRequests: 5,
        maxStaffAccounts: 2,
        storageGb: 5,
        hasAdvancedAnalytics: true,
        features: ["100 products", "AI descriptions", "WhatsApp automation", "Advanced analytics"],
        isActive: true,
        sortOrder: 2,
      },
    }),
    prisma.subscriptionPlan.upsert({
      where: { slug: "pro" },
      update: {},
      create: {
        name: "Pro",
        slug: "pro",
        description: "For serious sellers",
        monthlyPrice: 149,
        yearlyPrice: 1490,
        maxProducts: null,
        maxAiRequests: 500,
        maxWhatsappMessages: 2000,
        maxSourcingRequests: 20,
        maxStaffAccounts: 5,
        storageGb: 25,
        hasAdvancedAnalytics: true,
        hasBroadcastMessages: true,
        hasPrioritySupport: true,
        features: ["Unlimited products", "500 AI requests", "2000 WhatsApp msgs", "Sourcing tools", "Broadcasts"],
        isActive: true,
        isPopular: true,
        sortOrder: 3,
      },
    }),
    prisma.subscriptionPlan.upsert({
      where: { slug: "enterprise" },
      update: {},
      create: {
        name: "Enterprise",
        slug: "enterprise",
        description: "For large businesses",
        monthlyPrice: 0,
        maxProducts: null,
        maxAiRequests: null,
        maxWhatsappMessages: null,
        maxSourcingRequests: null,
        maxStaffAccounts: null,
        storageGb: null,
        hasAdvancedAnalytics: true,
        hasApiAccess: true,
        hasBroadcastMessages: true,
        hasPrioritySupport: true,
        features: ["Unlimited everything", "API access", "Dedicated support", "Custom integrations"],
        isActive: true,
        sortOrder: 4,
      },
    }),
  ]);

  console.log("✅ Subscription plans created");

  // Categories
  const categoryData = [
    { name: "Fashion & Clothing", slug: "fashion", imageUrl: null, commissionRate: 0.02 },
    { name: "Electronics", slug: "electronics", commissionRate: 0.05 },
    { name: "Home & Garden", slug: "home-garden", commissionRate: 0.03 },
    { name: "Food & Groceries", slug: "food-groceries", commissionRate: 0.025 },
    { name: "Beauty & Health", slug: "beauty-health", commissionRate: 0.04 },
    { name: "Sports & Outdoors", slug: "sports-outdoors", commissionRate: 0.035 },
    { name: "Auto & Vehicles", slug: "auto-vehicles", commissionRate: 0.04 },
    { name: "Books & Education", slug: "books-education", commissionRate: 0.02 },
  ];

  for (const cat of categoryData) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: { name: cat.name, slug: cat.slug, commissionRate: cat.commissionRate, isActive: true, sortOrder: categoryData.indexOf(cat) },
    });
  }

  console.log("✅ Categories created");

  // Default commission rules
  await prisma.commissionRule.deleteMany({ where: { name: { startsWith: "Default" } } });
  await prisma.commissionRule.createMany({
    data: [
      { name: "Default Platform Commission", ruleType: "PERCENTAGE", percentage: 0.03, isActive: true, priority: 0 },
      { name: "Electronics Premium", ruleType: "PERCENTAGE", percentage: 0.05, isActive: true, priority: 10 },
      { name: "Fashion Discount", ruleType: "PERCENTAGE", percentage: 0.02, isActive: true, priority: 10 },
    ],
  });

  console.log("✅ Commission rules created");

  // Default referral campaign
  await prisma.referralCampaign.upsert({
    where: { id: "default-campaign" },
    update: {},
    create: {
      id: "default-campaign",
      name: "Standard Referral Program",
      description: "Earn rewards for every friend you invite",
      rewardType: "FIXED",
      referrerReward: 5,
      refereeReward: 2,
      isActive: true,
    },
  });

  // Demo admin account
  const adminPassword = await bcrypt.hash("Admin@kinta2024", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@kinta.africa" },
    update: {},
    create: {
      email: "admin@kinta.africa",
      firstName: "KINTA",
      lastName: "Admin",
      passwordHash: adminPassword,
      role: "ADMIN",
      isEmailVerified: true,
      isActive: true,
    },
  });
  await prisma.adminProfile.upsert({
    where: { userId: admin.id },
    update: {},
    create: { userId: admin.id, permissions: ["ALL"], department: "Platform" },
  });

  console.log("✅ Admin account: admin@kinta.africa / Admin@kinta2024");

  // Demo seller
  const sellerPassword = await bcrypt.hash("Seller@demo2024", 12);
  const sellerUser = await prisma.user.upsert({
    where: { email: "ama@demo.kinta.africa" },
    update: {},
    create: {
      email: "ama@demo.kinta.africa",
      firstName: "Ama",
      lastName: "Osei",
      phone: "+233240000001",
      passwordHash: sellerPassword,
      role: "SELLER",
      isEmailVerified: true,
      isActive: true,
    },
  });

  let sellerProfile = await prisma.sellerProfile.findUnique({ where: { userId: sellerUser.id } });
  if (!sellerProfile) {
    sellerProfile = await prisma.sellerProfile.create({
      data: {
        userId: sellerUser.id,
        businessName: "Ama Fashion House",
        verificationStatus: "APPROVED",
        verifiedAt: new Date(),
        rating: 4.8,
        totalOrders: 127,
        totalRevenue: 45000,
      },
    });
  }

  let store = await prisma.store.findUnique({ where: { slug: "ama-fashion-house" } });
  if (!store) {
    store = await prisma.store.create({
      data: {
        sellerId: sellerProfile.id,
        name: "Ama Fashion House",
        slug: "ama-fashion-house",
        description: "Authentic African fashion and accessories",
        isActive: true,
      },
    });
  }

  const freePlan = plans[0];
  const now = new Date();
  const end = new Date(); end.setFullYear(end.getFullYear() + 10);
  await prisma.subscription.upsert({
    where: { sellerId: sellerProfile.id },
    update: {},
    create: {
      sellerId: sellerProfile.id,
      planId: freePlan.id,
      status: "ACTIVE",
      currentPeriodStart: now,
      currentPeriodEnd: end,
    },
  });

  // Demo products
  const fashionCat = await prisma.category.findUnique({ where: { slug: "fashion" } });
  const demoProducts = [
    { name: "Kente Cloth Dress", price: 180, comparePrice: 220, stock: 15, tags: ["kente", "african", "dress", "women"] },
    { name: "Ankara Print Shirt", price: 85, comparePrice: 110, stock: 30, tags: ["ankara", "shirt", "men", "african"] },
    { name: "Leather Sandals", price: 120, comparePrice: 150, stock: 20, tags: ["sandals", "leather", "shoes"] },
    { name: "Waist Beads Set", price: 45, stock: 50, tags: ["beads", "jewelry", "women"] },
  ];

  for (const p of demoProducts) {
    const slug = p.name.toLowerCase().replace(/\s+/g, "-");
    await prisma.product.upsert({
      where: { storeId_slug: { storeId: store.id, slug } },
      update: {},
      create: {
        storeId: store.id,
        categoryId: fashionCat?.id,
        name: p.name,
        slug,
        price: p.price,
        comparePrice: p.comparePrice,
        costPrice: p.price * 0.6,
        stockQuantity: p.stock,
        tags: p.tags,
        images: [`https://via.placeholder.com/400x400?text=${encodeURIComponent(p.name)}`],
        isActive: true,
        isFeatured: true,
        description: `Premium ${p.name} crafted with authentic African materials.`,
        rating: 4.5,
        reviewCount: Math.floor(Math.random() * 20) + 5,
        totalSold: Math.floor(Math.random() * 50) + 10,
      },
    });
  }

  // Demo wallet for seller
  await prisma.wallet.upsert({
    where: { userId: sellerUser.id },
    update: {},
    create: { userId: sellerUser.id, type: "SELLER", balance: 2450.00, currency: "GHS" },
  });

  // Demo customer
  const customerPassword = await bcrypt.hash("Customer@demo2024", 12);
  const customerUser = await prisma.user.upsert({
    where: { email: "kwame@demo.kinta.africa" },
    update: {},
    create: {
      email: "kwame@demo.kinta.africa",
      firstName: "Kwame",
      lastName: "Asante",
      phone: "+233240000002",
      passwordHash: customerPassword,
      role: "CUSTOMER",
      isEmailVerified: true,
      isActive: true,
    },
  });
  await prisma.customerProfile.upsert({ where: { userId: customerUser.id }, update: {}, create: { userId: customerUser.id } });
  await prisma.wallet.upsert({ where: { userId: customerUser.id }, update: {}, create: { userId: customerUser.id, type: "CUSTOMER", balance: 500.00 } });

  // Demo logistics partner
  const logisticsPassword = await bcrypt.hash("Delivery@demo2024", 12);
  const logisticsUser = await prisma.user.upsert({
    where: { email: "kofi@demo.kinta.africa" },
    update: {},
    create: {
      email: "kofi@demo.kinta.africa",
      firstName: "Kofi",
      lastName: "Mensah",
      phone: "+233240000003",
      passwordHash: logisticsPassword,
      role: "LOGISTICS",
      isEmailVerified: true,
      isActive: true,
    },
  });
  await prisma.logisticsProfile.upsert({
    where: { userId: logisticsUser.id },
    update: {},
    create: {
      userId: logisticsUser.id,
      companyName: "Kofi Express Delivery",
      vehicleType: "Motorcycle",
      vehiclePlate: "GR-1234-24",
      verificationStatus: "APPROVED",
      rating: 4.9,
      completedJobs: 89,
      totalEarnings: 8900,
    },
  });

  // Feature flags
  const flags = ["WHATSAPP_BOT", "AI_SOURCING", "REFERRAL_PROGRAM", "ESCROW_PROTECTION"];
  for (const flag of flags) {
    await prisma.featureFlag.upsert({
      where: { key: flag },
      update: {},
      create: { key: flag, value: true, description: `Enable ${flag.replace(/_/g, " ").toLowerCase()}` },
    });
  }

  console.log("\n✅ KINTA database seeded successfully!\n");
  console.log("Demo accounts:");
  console.log("  Admin:     admin@kinta.africa       / Admin@kinta2024");
  console.log("  Seller:    ama@demo.kinta.africa    / Seller@demo2024");
  console.log("  Customer:  kwame@demo.kinta.africa  / Customer@demo2024");
  console.log("  Logistics: kofi@demo.kinta.africa   / Delivery@demo2024");
}

main()
  .catch((e) => { console.error("❌ Seed failed:", e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
