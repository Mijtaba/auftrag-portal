import { randomBytes, timingSafeEqual } from "node:crypto";
import { TimelineType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendCustomerOrderConfirmation } from "@/lib/email";
import { createOrderNumber } from "@/lib/order-number";
import { createOrderFolder } from "@/lib/nextcloud";
import { notifyTimelineEvent } from "@/lib/timeline-notifications";

export const dynamic = "force-dynamic";

const payloadSchema = z.object({
  item_meta: z.record(z.union([z.string(), z.array(z.string())])),
});

function secureEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

function authorized(request: NextRequest) {
  const secret = process.env.FORMIDABLE_WEBHOOK_SECRET;
  if (!secret) return false;
  const authorization = request.headers.get("authorization");
  const headerSecret = request.headers.get("x-webhook-secret");
  return (
    (authorization?.startsWith("Bearer ") &&
      secureEqual(authorization.slice(7), secret)) ||
    (headerSecret ? secureEqual(headerSecret, secret) : false)
  );
}

function value(
  meta: Record<string, string | string[]>,
  id: string,
) {
  const field = meta[id];
  return Array.isArray(field) ? field.join(", ") : field?.trim() ?? "";
}

function parseDeadline(input: string) {
  if (!input) return null;
  const match = input.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (match) {
    const [, month, day, year] = match;
    const date = new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
      12,
    );
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
}

function temporaryPassword() {
  return `${randomBytes(10).toString("base64url")}aA1!`;
}

export async function POST(request: NextRequest) {
  if (!process.env.FORMIDABLE_WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: "FORMIDABLE_WEBHOOK_SECRET is not configured." },
      { status: 503 },
    );
  }
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const parsed = payloadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid Formidable payload.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const meta = parsed.data.item_meta;
  const firstName = value(meta, "11");
  const lastName = value(meta, "12");
  const fullName = `${firstName} ${lastName}`.trim();
  const email = value(meta, "16").toLowerCase();
  const phone = value(meta, "15");
  const address = [
    value(meta, "19"),
    [value(meta, "20"), value(meta, "21")].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join(", ");
  const deadline = parseDeadline(value(meta, "17"));
  const terms = value(meta, "14");

  if (!fullName || !z.string().email().safeParse(email).success) {
    return NextResponse.json(
      { error: "Name and valid email are required." },
      { status: 400 },
    );
  }
  if (!terms.includes("Vertragsbedingungen")) {
    return NextResponse.json(
      { error: "Contract terms were not accepted." },
      { status: 400 },
    );
  }

  const existingUser = await db.user.findUnique({
    where: { email },
    include: { customer: true },
  });
  if (existingUser && existingUser.role !== "CUSTOMER") {
    return NextResponse.json(
      { error: "Email belongs to an internal account." },
      { status: 409 },
    );
  }

  const generatedPassword = existingUser ? undefined : temporaryPassword();
  const passwordHash = generatedPassword
    ? await bcrypt.hash(generatedPassword, 12)
    : undefined;
  const orderNumber = createOrderNumber();

  const created = await db.$transaction(async (transaction) => {
    const user = existingUser
      ? await transaction.user.update({
          where: { id: existingUser.id },
          data: { name: fullName },
        })
      : await transaction.user.create({
          data: {
            name: fullName,
            email,
            passwordHash: passwordHash!,
            role: "CUSTOMER",
            mustChangePassword: true,
          },
        });

    const customer = existingUser?.customer
      ? await transaction.customer.update({
          where: { id: existingUser.customer.id },
          data: {
            companyName: existingUser.customer.companyName || fullName,
            phone: phone || null,
            address: address || null,
          },
        })
      : await transaction.customer.create({
          data: {
            userId: user.id,
            companyName: fullName,
            phone: phone || null,
            address: address || null,
          },
        });

    const order = await transaction.order.create({
      data: {
        orderNumber,
        customerId: customer.id,
        title: `Auftrag über 2mtdesign.de · ${fullName}`,
        description:
          "Dieser Auftrag wurde über das Formidable-Formular auf 2mtdesign.de eingereicht.",
        quantity: 1,
        deadline,
        termsAcceptedAt: new Date(),
        timeline: {
          create: {
            type: TimelineType.CONTRACT_SIGNED,
            message:
              "Vertrags- und Datenschutzbedingungen wurden im Online-Formular akzeptiert.",
            createdById: user.id,
          },
        },
      },
    });

    return { user, customer, order };
  });

  try {
    const nextcloudPath = await createOrderFolder(
      orderNumber,
      created.customer.companyName,
    );
    await db.order.update({
      where: { id: created.order.id },
      data: {
        nextcloudPath,
        timeline: {
          create: {
            type: TimelineType.ORDER_CREATED,
            message:
              "Auftrag wurde erstellt und Nextcloud Ordner wurde angelegt.",
            createdById: created.user.id,
          },
        },
      },
    });
  } catch (error) {
    console.error("Formidable Nextcloud provisioning failed.", error);
    await db.orderTimeline.create({
      data: {
        orderId: created.order.id,
        createdById: created.user.id,
        type: TimelineType.STATUS_CHANGED,
        message:
          "Der Auftrag wurde erstellt, die Nextcloud-Struktur konnte jedoch nicht angelegt werden.",
      },
    });
  }

  await Promise.all([
    notifyTimelineEvent({
      orderId: created.order.id,
      actorId: created.user.id,
      type: TimelineType.ORDER_CREATED,
      message: "Auftrag wurde über 2mtdesign.de eingereicht.",
    }),
    sendCustomerOrderConfirmation({
      to: email,
      customerName: fullName,
      orderNumber,
      productType: "Online-Auftrag",
      quantity: 1,
      temporaryPassword: generatedPassword,
    }).catch((error) => {
      console.error("Formidable account email failed.", error);
    }),
  ]);

  return NextResponse.json(
    {
      ok: true,
      orderId: created.order.id,
      orderNumber,
      customerId: created.customer.id,
      accountCreated: Boolean(generatedPassword),
    },
    { status: 201 },
  );
}
