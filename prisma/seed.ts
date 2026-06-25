import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

type BootstrapUser = {
  email: string;
  password: string;
  name: string;
  role: UserRole;
};

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required for database seeding.`);
  return value;
}

function optionalEmployee(): BootstrapUser | null {
  const email = process.env.SEED_EMPLOYEE_EMAIL?.trim();
  const password = process.env.SEED_EMPLOYEE_PASSWORD;
  const name = process.env.SEED_EMPLOYEE_NAME?.trim();
  if (!email && !password && !name) return null;
  if (!email || !password || !name) {
    throw new Error(
      "SEED_EMPLOYEE_EMAIL, SEED_EMPLOYEE_PASSWORD and SEED_EMPLOYEE_NAME must be set together.",
    );
  }
  return { email, password, name, role: UserRole.EMPLOYEE };
}

async function upsertBootstrapUser(user: BootstrapUser) {
  if (user.password.length < 12) {
    throw new Error(`Seed password for ${user.email} must have at least 12 characters.`);
  }
  const passwordHash = await bcrypt.hash(user.password, 12);
  return prisma.user.upsert({
    where: { email: user.email.toLowerCase() },
    update: {
      name: user.name,
      role: user.role,
      passwordHash,
      mustChangePassword: true,
    },
    create: {
      email: user.email.toLowerCase(),
      passwordHash,
      name: user.name,
      role: user.role,
      mustChangePassword: true,
    },
  });
}

async function main() {
  const admin: BootstrapUser = {
    email: required("SEED_ADMIN_EMAIL"),
    password: required("SEED_ADMIN_PASSWORD"),
    name: required("SEED_ADMIN_NAME"),
    role: UserRole.ADMIN,
  };

  await upsertBootstrapUser(admin);
  const employee = optionalEmployee();
  if (employee) await upsertBootstrapUser(employee);

  console.log("Bootstrap users seeded successfully.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
