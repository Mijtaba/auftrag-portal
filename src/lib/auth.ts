import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import type { UserRole } from "@prisma/client";
import { db } from "@/lib/db";

const COOKIE_NAME = "auftrag_portal_session";
const SESSION_TTL = 60 * 60 * 24 * 7;

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
};

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value) {
    throw new Error("AUTH_SECRET is not configured.");
  }
  if (value.length < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 characters.");
  }
  return new TextEncoder().encode(value);
}

export async function createSession(user: SessionUser) {
  const token = await new SignJWT(user)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL}s`)
    .sign(secret());

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_TTL,
    path: "/",
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret());
    return {
      id: String(payload.id),
      email: String(payload.email),
      name: String(payload.name),
      role: payload.role as UserRole,
    };
  } catch {
    return null;
  }
}

export async function requireUser(role?: UserRole) {
  const session = await getSession();
  if (!session) redirect("/login");
  const currentUser = await db.user.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      mustChangePassword: true,
    },
  });
  if (!currentUser) redirect("/login");
  if (currentUser.mustChangePassword) redirect("/change-password");
  if (role && currentUser.role !== role) {
    redirect(currentUser.role === "CUSTOMER" ? "/portal" : "/admin");
  }
  return currentUser;
}

export async function requireRoles(roles: UserRole[]) {
  const session = await getSession();
  if (!session) redirect("/login");
  const currentUser = await db.user.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      mustChangePassword: true,
    },
  });
  if (!currentUser) redirect("/login");
  if (currentUser.mustChangePassword) redirect("/change-password");
  if (!roles.includes(currentUser.role)) {
    redirect(currentUser.role === "CUSTOMER" ? "/portal" : "/admin");
  }
  return currentUser;
}
