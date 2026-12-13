import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient, SuperAdminRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.SUPER_ADMIN_EMAIL || "superadmin@smartdairy.in").trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD || "SuperAdmin@2026";
  const name = process.env.SUPER_ADMIN_NAME || "Platform Super Admin";

  const hashedPassword = await bcrypt.hash(password, 10);

  const superAdmin = await prisma.superAdmin.upsert({
    where: { email },
    update: {
      name,
      role: SuperAdminRole.SUPER_ADMIN,
      isActive: true,
    },
    create: {
      name,
      email,
      password: hashedPassword,
      role: SuperAdminRole.SUPER_ADMIN,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
    },
  });

  const defaultPlans = [
    {
      code: "BASIC",
      name: "Basic Dairy",
      description: "Core milk collection, rate charts, and farmer billing for small centers.",
      priceMonthly: 499,
      priceYearly: 4990,
      maxFarmers: 150,
      aiEnabled: false,
      features: ["Milk Collection", "Rate Charts", "Farmer Billing"],
    },
    {
      code: "PRO",
      name: "Pro Dairy + AI",
      description: "Full operations with cattle feed, advances, and AI Voice Assistant.",
      priceMonthly: 999,
      priceYearly: 9990,
      maxFarmers: 500,
      aiEnabled: true,
      features: ["Everything in Basic", "Cattle Feed & Advances", "AI Voice Assistant (EN/HI/MR)"],
    },
    {
      code: "ENTERPRISE",
      name: "Enterprise Society",
      description: "High-volume milk societies with priority support and unlimited farmers.",
      priceMonthly: 1999,
      priceYearly: 19990,
      maxFarmers: 5000,
      aiEnabled: true,
      features: ["Everything in Pro", "Unlimited Farmers", "Priority Support"],
    },
  ];

  for (const plan of defaultPlans) {
    await prisma.subscriptionPlan.upsert({
      where: { code: plan.code },
      update: {},
      create: plan,
    });
  }

  console.log("✅ Seeded root SuperAdmin:", superAdmin);
  console.log("✅ Seeded default SubscriptionPlans: BASIC, PRO, ENTERPRISE");
}

main()
  .catch((err) => {
    console.error("❌ Failed to seed SuperAdmin:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
