import "server-only";

import type { Prisma, UserRole } from "@prisma/client";
import { notFound } from "next/navigation";
import type { SessionUser } from "@/lib/auth";
import { db } from "@/lib/db";

export type OrderPermission =
  | "view"
  | "manage"
  | "upload"
  | "timeline"
  | "customer-action";

export function orderScope(user: SessionUser): Prisma.OrderWhereInput {
  if (user.role === "ADMIN") return {};
  if (user.role === "EMPLOYEE") return { assignedEmployeeId: user.id };
  return { customer: { userId: user.id } };
}

export function can(
  role: UserRole,
  permission: OrderPermission,
) {
  if (role === "ADMIN") return true;
  if (role === "EMPLOYEE") {
    return ["view", "upload", "timeline"].includes(permission);
  }
  return ["view", "upload", "customer-action"].includes(permission);
}

export async function requireOrderPermission(
  orderId: string,
  user: SessionUser,
  permission: OrderPermission,
) {
  if (!can(user.role, permission)) {
    throw new Error("Sie haben keine Berechtigung für diese Aktion.");
  }

  const order = await db.order.findFirst({
    where: { id: orderId, ...orderScope(user) },
    include: { customer: { include: { user: true } } },
  });
  if (!order) throw new Error("Auftrag nicht gefunden oder nicht zugewiesen.");
  return order;
}

export async function findVisibleOrderOrNotFound(
  orderId: string,
  user: SessionUser,
) {
  const order = await db.order.findFirst({
    where: { id: orderId, ...orderScope(user) },
    select: { id: true },
  });
  if (!order) notFound();
}
