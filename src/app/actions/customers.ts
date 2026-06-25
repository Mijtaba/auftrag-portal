"use server";

import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export type CreateCustomerState = { error?: string };

const customerSchema = z.object({
  companyName: z.string().trim().min(2, "Bitte geben Sie den Firmennamen an."),
  contactName: z.string().trim().min(2, "Bitte geben Sie eine Kontaktperson an."),
  email: z.string().trim().email("Bitte geben Sie eine gültige E-Mail-Adresse an."),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
  temporaryPassword: z
    .string()
    .min(12, "Das temporäre Passwort muss mindestens 12 Zeichen enthalten.")
    .regex(/[a-z]/, "Das Passwort benötigt einen Kleinbuchstaben.")
    .regex(/[A-Z]/, "Das Passwort benötigt einen Großbuchstaben.")
    .regex(/[0-9]/, "Das Passwort benötigt eine Zahl."),
  returnToOrder: z.string().optional(),
});

export async function createCustomerAction(
  _state: CreateCustomerState,
  formData: FormData,
): Promise<CreateCustomerState> {
  await requireUser("ADMIN");
  const parsed = customerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message };
  }

  try {
    const passwordHash = await bcrypt.hash(parsed.data.temporaryPassword, 12);
    const customer = await db.$transaction(async (transaction) => {
      const user = await transaction.user.create({
        data: {
          name: parsed.data.contactName,
          email: parsed.data.email.toLowerCase(),
          passwordHash,
          role: "CUSTOMER",
          mustChangePassword: true,
        },
      });

      return transaction.customer.create({
        data: {
          userId: user.id,
          companyName: parsed.data.companyName,
          phone: parsed.data.phone || null,
          address: parsed.data.address || null,
        },
      });
    });

    redirect(
      parsed.data.returnToOrder === "true"
        ? `/admin/orders/new?customerId=${customer.id}`
        : "/admin/customers",
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { error: "Diese E-Mail-Adresse ist bereits registriert." };
    }
    console.error("Customer creation failed.", error);
    return { error: "Der Kunde konnte nicht angelegt werden." };
  }
}
