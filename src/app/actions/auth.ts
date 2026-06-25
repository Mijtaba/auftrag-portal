"use server";

import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { getSession } from "@/lib/auth";

export type LoginState = { error?: string };
export type AdminSetupState = { error?: string };

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  area: z.enum(["customer", "admin"]),
});

export async function loginAction(
  _state: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Bitte prüfen Sie Ihre Eingaben." };

  let user;
  try {
    user = await db.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
    });
  } catch (error) {
    console.error("Login database connection failed.", error);
    if (
      error instanceof Prisma.PrismaClientInitializationError ||
      (error instanceof Error &&
        error.message.includes("Can't reach database server"))
    ) {
      return {
        error:
          "Die Datenbank ist nicht erreichbar. Bitte PostgreSQL auf Port 5432 starten.",
      };
    }
    return {
      error: "Die Anmeldung ist momentan nicht verfügbar. Bitte später erneut versuchen.",
    };
  }
  const valid = user && (await bcrypt.compare(parsed.data.password, user.passwordHash));

  if (!user || !valid) return { error: "E-Mail-Adresse oder Passwort ist falsch." };
  if (
    parsed.data.area === "admin" &&
    !["ADMIN", "EMPLOYEE"].includes(user.role)
  ) {
    return { error: "Für dieses Konto besteht kein interner Zugriff." };
  }
  if (parsed.data.area === "customer" && user.role !== "CUSTOMER") {
    return { error: "Bitte verwenden Sie den Admin-Login." };
  }

  await createSession({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  redirect(
    user.mustChangePassword
      ? "/change-password"
      : user.role === "CUSTOMER"
        ? "/portal"
        : "/admin",
  );
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

const adminSetupSchema = z
  .object({
    name: z.string().trim().min(2, "Bitte geben Sie Ihren Namen an."),
    email: z.string().trim().email("Bitte geben Sie eine gültige E-Mail-Adresse an."),
    password: z
      .string()
      .min(12, "Das Passwort muss mindestens 12 Zeichen enthalten.")
      .regex(/[a-z]/, "Das Passwort benötigt einen Kleinbuchstaben.")
      .regex(/[A-Z]/, "Das Passwort benötigt einen Großbuchstaben.")
      .regex(/[0-9]/, "Das Passwort benötigt eine Zahl."),
    confirmation: z.string(),
  })
  .refine((data) => data.password === data.confirmation, {
    message: "Die Passwörter stimmen nicht überein.",
    path: ["confirmation"],
  });

export async function createFirstAdminAction(
  _state: AdminSetupState,
  formData: FormData,
): Promise<AdminSetupState> {
  const parsed = adminSetupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Bitte prüfen Sie Ihre Eingaben.",
    };
  }

  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const admin = await db.$transaction(
      async (transaction) => {
        await transaction.$executeRaw`SELECT pg_advisory_xact_lock(48291073)`;
        const existingAdmin = await transaction.user.count({
          where: { role: "ADMIN" },
        });
        if (existingAdmin > 0) {
          throw new Error("ADMIN_ALREADY_EXISTS");
        }

        return transaction.user.create({
          data: {
            name: parsed.data.name,
            email: parsed.data.email.toLowerCase(),
            passwordHash,
            role: "ADMIN",
            mustChangePassword: false,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await createSession({
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    });
  } catch (error) {
    console.error("Initial admin setup failed.", error);
    if (error instanceof Error && error.message === "ADMIN_ALREADY_EXISTS") {
      return {
        error:
          "Ein Administratorkonto wurde bereits eingerichtet. Bitte melden Sie sich an.",
      };
    }
    if (
      error instanceof Prisma.PrismaClientInitializationError ||
      (error instanceof Error &&
        error.message.includes("Can't reach database server"))
    ) {
      return {
        error:
          "Die Datenbank ist nicht erreichbar. Bitte PostgreSQL starten und die Migrationen ausführen.",
      };
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: "Diese E-Mail-Adresse wird bereits verwendet." };
    }
    return {
      error: "Das Administratorkonto konnte nicht erstellt werden.",
    };
  }

  redirect("/admin");
}

export type ChangePasswordState = { error?: string };

const changePasswordSchema = z
  .object({
    password: z
      .string()
      .min(12, "Das Passwort muss mindestens 12 Zeichen enthalten.")
      .regex(/[a-z]/, "Das Passwort benötigt einen Kleinbuchstaben.")
      .regex(/[A-Z]/, "Das Passwort benötigt einen Großbuchstaben.")
      .regex(/[0-9]/, "Das Passwort benötigt eine Zahl."),
    confirmation: z.string(),
  })
  .refine((data) => data.password === data.confirmation, {
    message: "Die Passwörter stimmen nicht überein.",
    path: ["confirmation"],
  });

export async function changePasswordAction(
  _state: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const session = await getSession();
  if (!session) redirect("/login");

  const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Bitte prüfen Sie das Passwort.",
    };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await db.user.update({
    where: { id: session.id },
    data: { passwordHash, mustChangePassword: false },
    select: { role: true },
  });

  redirect(user.role === "CUSTOMER" ? "/portal" : "/admin");
}
