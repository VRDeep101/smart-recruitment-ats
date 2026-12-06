const bcrypt = require("bcrypt");
const { prisma } = require("../src/config/prisma");

const BCRYPT_ROUNDS = 12;

const accountDefinitions = [
  {
    nameEnv: "SEED_ADMIN_NAME",
    emailEnv: "SEED_ADMIN_EMAIL",
    passwordEnv: "SEED_ADMIN_PASSWORD",
    defaultName: "System Administrator",
    role: "ADMIN",
  },
  {
    nameEnv: "SEED_HR_NAME",
    emailEnv: "SEED_HR_EMAIL",
    passwordEnv: "SEED_HR_PASSWORD",
    defaultName: "HR Administrator",
    role: "HR",
  },
  {
    nameEnv: "SEED_CANDIDATE_NAME",
    emailEnv: "SEED_CANDIDATE_EMAIL",
    passwordEnv: "SEED_CANDIDATE_PASSWORD",
    defaultName: "Seed Candidate",
    role: "CANDIDATE",
  },
];

async function seedAccounts() {
  const missing = accountDefinitions
    .flatMap(({ emailEnv, passwordEnv }) => [emailEnv, passwordEnv])
    .filter((name) => !process.env[name]?.trim());

  if (missing.length > 0) {
    throw new Error("Required seed account environment variables are not configured");
  }

  for (const account of accountDefinitions) {
    const email = process.env[account.emailEnv].trim().toLowerCase();
    const password = process.env[account.passwordEnv];
    const existing = await prisma.user.findUnique({ where: { email } });

    if (existing) {
      console.log(`Seed account already exists: ${account.role}`);
      continue;
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    await prisma.user.create({
      data: {
        name: process.env[account.nameEnv]?.trim() || account.defaultName,
        email,
        passwordHash,
        role: account.role,
      },
    });
    console.log(`Seed account created: ${account.role}`);
  }
}

seedAccounts()
  .catch((error) => {
    console.error(`Seed failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
