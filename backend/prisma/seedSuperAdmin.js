const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const superAdminHash = await bcrypt.hash("superadmin123", 10);

  const account = await prisma.user.upsert({
    where: { email: "superadmin@maharani.com" },
    update: {
      nama: "Super Admin Maharani",
      role: "SUPER_ADMIN",
    },
    create: {
      nama: "Super Admin Maharani",
      email: "superadmin@maharani.com",
      password_hash: superAdminHash,
      role: "SUPER_ADMIN",
    },
  });

  console.log("Akun Super Admin siap digunakan:", {
    id: account.id,
    email: account.email,
    role: account.role,
  });
}

main()
  .catch((err) => {
    console.error("Gagal membuat akun Super Admin:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });