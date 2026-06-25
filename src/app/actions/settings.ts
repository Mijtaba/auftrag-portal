"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { testSmtpConnection } from "@/lib/email";
import {
  getNextcloudSettings,
  getSmtpSettings,
  saveNextcloudSettings,
  saveSmtpSettings,
} from "@/lib/integration-settings";
import { NextcloudError, testNextcloudConnection } from "@/lib/nextcloud";

export type SettingsActionState = {
  error?: string;
  success?: string;
};

const nextcloudSchema = z.object({
  baseUrl: z.string().trim().url("Bitte eine gültige Nextcloud-URL eingeben."),
  username: z.string().trim().min(1, "Benutzername fehlt."),
  password: z.string().optional(),
  rootFolder: z
    .string()
    .trim()
    .startsWith("/", "Der Stammordner muss mit / beginnen."),
  intent: z.enum(["save", "test"]).default("save"),
});

const smtpSchema = z.object({
  host: z.string().trim().min(1, "SMTP-Host fehlt."),
  port: z.coerce.number().int().min(1).max(65535),
  user: z.string().trim().min(1, "SMTP-Benutzer fehlt."),
  password: z.string().optional(),
  from: z.string().trim().min(3, "Absender fehlt."),
  intent: z.enum(["save", "test"]).default("save"),
});

function messageFromError(error: unknown) {
  if (error instanceof z.ZodError) {
    return error.issues[0]?.message ?? "Bitte Eingaben prüfen.";
  }
  if (error instanceof NextcloudError) {
    if (error.status === 401) return "Nextcloud-Anmeldung fehlgeschlagen (401).";
    if (error.status === 403) return "Nextcloud-Zugriff verweigert (403).";
    return error.message;
  }
  return error instanceof Error ? error.message : "Unbekannter Fehler.";
}

export async function saveNextcloudSettingsAction(
  _state: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  await requireUser("ADMIN");
  try {
    const parsed = nextcloudSchema.parse(Object.fromEntries(formData));
    const current = await getNextcloudSettings();
    const password = parsed.password || current.password;
    if (!password) return { error: "Nextcloud-Passwort fehlt." };

    await saveNextcloudSettings({ ...parsed, password });
    if (parsed.intent === "test") await testNextcloudConnection();
    revalidatePath("/admin/settings");
    return {
      success:
        parsed.intent === "test"
          ? "Nextcloud-Verbindung ist erfolgreich."
          : "Nextcloud-Einstellungen wurden gespeichert.",
    };
  } catch (error) {
    return { error: messageFromError(error) };
  }
}

export async function saveSmtpSettingsAction(
  _state: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  await requireUser("ADMIN");
  try {
    const parsed = smtpSchema.parse(Object.fromEntries(formData));
    const current = await getSmtpSettings();
    const password = parsed.password || current.password;
    if (!password) return { error: "SMTP-Passwort fehlt." };

    await saveSmtpSettings({ ...parsed, password });
    if (parsed.intent === "test") await testSmtpConnection();
    revalidatePath("/admin/settings");
    return {
      success:
        parsed.intent === "test"
          ? "SMTP-Verbindung ist erfolgreich."
          : "SMTP-Einstellungen wurden gespeichert.",
    };
  } catch (error) {
    return { error: messageFromError(error) };
  }
}
