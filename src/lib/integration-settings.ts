import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

const SETTINGS_ID = "default";

function encryptionKey() {
  const secret =
    process.env.SETTINGS_ENCRYPTION_KEY?.trim() ||
    process.env.AUTH_SECRET?.trim();
  if (!secret) {
    throw new Error(
      "SETTINGS_ENCRYPTION_KEY oder AUTH_SECRET muss konfiguriert sein.",
    );
  }
  return createHash("sha256").update(secret).digest();
}

function encrypt(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);
  return [
    "v1",
    iv.toString("base64"),
    cipher.getAuthTag().toString("base64"),
    encrypted.toString("base64"),
  ].join(":");
}

function decrypt(value: string | null | undefined) {
  if (!value) return undefined;
  const [version, iv, tag, encrypted] = value.split(":");
  if (version !== "v1" || !iv || !tag || !encrypted) return undefined;

  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(iv, "base64"),
    );
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([
      decipher.update(Buffer.from(encrypted, "base64")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return undefined;
  }
}

export type NextcloudSettings = {
  baseUrl: string;
  username: string;
  password: string;
  rootFolder: string;
};

export type SmtpSettings = {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
};

async function storedSettings() {
  try {
    return await db.appSettings.findUnique({ where: { id: SETTINGS_ID } });
  } catch (error) {
    // Allows existing installations to keep using .env until the new migration
    // has been applied.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2021"
    ) {
      return null;
    }
    throw error;
  }
}

export async function getNextcloudSettings(): Promise<
  Partial<NextcloudSettings>
> {
  const stored = await storedSettings();
  return {
    baseUrl:
      stored?.nextcloudBaseUrl?.trim() ||
      process.env.NEXTCLOUD_BASE_URL?.trim(),
    username:
      stored?.nextcloudUsername?.trim() ||
      process.env.NEXTCLOUD_USERNAME?.trim(),
    password:
      decrypt(stored?.nextcloudPasswordEncrypted) ||
      process.env.NEXTCLOUD_PASSWORD,
    rootFolder:
      stored?.nextcloudRootFolder?.trim() ||
      process.env.NEXTCLOUD_ROOT_FOLDER?.trim(),
  };
}

export async function getSmtpSettings(): Promise<Partial<SmtpSettings>> {
  const stored = await storedSettings();
  const envPort = Number(process.env.SMTP_PORT);
  return {
    host: stored?.smtpHost?.trim() || process.env.SMTP_HOST?.trim(),
    port: stored?.smtpPort || (Number.isFinite(envPort) ? envPort : undefined),
    user: stored?.smtpUser?.trim() || process.env.SMTP_USER?.trim(),
    password:
      decrypt(stored?.smtpPasswordEncrypted) || process.env.SMTP_PASSWORD,
    from: stored?.smtpFrom?.trim() || process.env.SMTP_FROM?.trim(),
  };
}

export async function getIntegrationSettingsForAdmin() {
  const [nextcloud, smtp] = await Promise.all([
    getNextcloudSettings(),
    getSmtpSettings(),
  ]);
  return {
    nextcloud: {
      baseUrl: nextcloud.baseUrl ?? "",
      username: nextcloud.username ?? "",
      rootFolder: nextcloud.rootFolder ?? "/AuftragPortal",
      hasPassword: Boolean(nextcloud.password),
    },
    smtp: {
      host: smtp.host ?? "",
      port: smtp.port ?? 587,
      user: smtp.user ?? "",
      from: smtp.from ?? "",
      hasPassword: Boolean(smtp.password),
    },
  };
}

export async function saveNextcloudSettings(input: NextcloudSettings) {
  const current = await db.appSettings.findUnique({
    where: { id: SETTINGS_ID },
  });
  await db.appSettings.upsert({
    where: { id: SETTINGS_ID },
    create: {
      id: SETTINGS_ID,
      nextcloudBaseUrl: input.baseUrl,
      nextcloudUsername: input.username,
      nextcloudPasswordEncrypted: encrypt(input.password),
      nextcloudRootFolder: input.rootFolder,
    },
    update: {
      nextcloudBaseUrl: input.baseUrl,
      nextcloudUsername: input.username,
      nextcloudPasswordEncrypted: input.password
        ? encrypt(input.password)
        : current?.nextcloudPasswordEncrypted,
      nextcloudRootFolder: input.rootFolder,
    },
  });
}

export async function saveSmtpSettings(input: SmtpSettings) {
  const current = await db.appSettings.findUnique({
    where: { id: SETTINGS_ID },
  });
  await db.appSettings.upsert({
    where: { id: SETTINGS_ID },
    create: {
      id: SETTINGS_ID,
      smtpHost: input.host,
      smtpPort: input.port,
      smtpUser: input.user,
      smtpPasswordEncrypted: encrypt(input.password),
      smtpFrom: input.from,
    },
    update: {
      smtpHost: input.host,
      smtpPort: input.port,
      smtpUser: input.user,
      smtpPasswordEncrypted: input.password
        ? encrypt(input.password)
        : current?.smtpPasswordEncrypted,
      smtpFrom: input.from,
    },
  });
}
