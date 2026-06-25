"use server";

import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { getSession } from "@/lib/auth";

export type LoginState = { error?: string };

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
