import "server-only";

import type { TimelineType } from "@prisma/client";
import nodemailer from "nodemailer";
import { getSmtpSettings } from "@/lib/integration-settings";

export type TimelineEmailContext = {
  type: TimelineType;
  recipients: string[];
  customerName: string;
  orderNumber: string;
  orderTitle: string;
  message: string;
  portalUrl: string;
};

type EmailTemplate = {
  subject: string;
  heading: string;
  intro: string;
};

const templates: Record<TimelineType, EmailTemplate> = {
  ORDER_CREATED: {
    subject: "Ihr Auftrag wurde angelegt",
    heading: "Auftrag erstellt",
    intro: "Ihr Auftrag wurde erfolgreich in unserem Portal angelegt.",
  },
  CONTRACT_SIGNED: {
    subject: "Vertrag wurde unterzeichnet",
    heading: "Vertrag unterzeichnet",
    intro: "Die Vertragsunterzeichnung wurde erfolgreich dokumentiert.",
  },
  FILE_UPLOADED: {
    subject: "Neue Datei zum Auftrag",
    heading: "Datei hochgeladen",
    intro: "Zu Ihrem Auftrag wurde eine neue Datei hochgeladen.",
  },
  DESIGN_UPLOADED: {
    subject: "Design wartet auf Ihre Freigabe",
    heading: "Design zur Freigabe bereit",
    intro: "Ein neuer Designentwurf steht im Kundenportal zur Prüfung bereit.",
  },
  DESIGN_APPROVED: {
    subject: "Design wurde freigegeben",
    heading: "Designfreigabe erteilt",
    intro: "Der aktuelle Designentwurf wurde vom Kunden freigegeben.",
  },
  STATUS_CHANGED: {
    subject: "Status Ihres Auftrags wurde geändert",
    heading: "Statusänderung",
    intro: "Der Bearbeitungsstatus Ihres Auftrags wurde aktualisiert.",
  },
  SHIPMENT_CREATED: {
    subject: "Sendung wurde angelegt",
    heading: "Versand vorbereitet",
    intro: "Für Ihren Auftrag wurde eine Sendung angelegt.",
  },
  DELIVERED: {
    subject: "Auftrag wurde geliefert",
    heading: "Lieferung abgeschlossen",
    intro: "Ihr Auftrag wurde als geliefert markiert.",
  },
  MESSAGE: {
    subject: "Neue Nachricht zu Ihrem Auftrag",
    heading: "Neue Nachricht",
    intro: "Es gibt eine neue Nachricht zu Ihrem Auftrag.",
  },
  TRACKING_UPDATE: {
    subject: "Sendungsverfolgung aktualisiert",
    heading: "Tracking-Update",
    intro: "Die Sendungsverfolgung Ihres Auftrags wurde aktualisiert.",
  },
};

async function smtpConfig() {
  const settings = await getSmtpSettings();
  const host = settings.host?.trim();
  const port = Number(settings.port);
  const user = settings.user?.trim();
  const password = settings.password;
  const from = settings.from?.trim();

  if (!host || !port || !user || !password || !from) return null;
  return { host, port, user, password, from };
}

async function transporter() {
  const config = await smtpConfig();
  if (!config) return null;
  return {
    from: config.from,
    client: nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: {
        user: config.user,
        pass: config.password,
      },
    }),
  };
}

export async function sendTimelineEventEmail(context: TimelineEmailContext) {
  const smtp = await transporter();
  if (!smtp || !context.recipients.length) {
    console.info("Timeline email skipped.", {
      type: context.type,
      orderNumber: context.orderNumber,
      reason: !smtp ? "SMTP_NOT_CONFIGURED" : "NO_RECIPIENTS",
    });
    return { skipped: true };
  }

  const template = templates[context.type];
  const subject = `${context.orderNumber}: ${template.subject}`;

  await smtp.client.sendMail({
    from: smtp.from,
    to: context.recipients,
    subject,
    text: [
      `Hallo ${context.customerName},`,
      "",
      template.intro,
      "",
      `Auftrag: ${context.orderNumber}`,
      `Titel: ${context.orderTitle}`,
      context.message,
      "",
      `Zum Auftrag: ${context.portalUrl}`,
      "",
      "Viele Grüße",
      "Ihr Auftrag-Portal Team",
    ].join("\n"),
    html: `
      <div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;color:#17211b">
        <p style="font-size:12px;text-transform:uppercase;letter-spacing:.14em;color:#e46f3f">
          ${context.orderNumber}
        </p>
        <h1 style="font-size:28px;margin:8px 0 16px">${template.heading}</h1>
        <p>${template.intro}</p>
        <div style="background:#f6f4ed;border-radius:16px;padding:20px;margin:24px 0">
          <strong>${context.orderTitle}</strong>
          <p style="margin-bottom:0">${context.message}</p>
        </div>
        <a href="${context.portalUrl}" style="display:inline-block;background:#153c2e;color:white;text-decoration:none;padding:12px 18px;border-radius:10px">
          Auftrag öffnen
        </a>
      </div>
    `,
  });

  return { skipped: false };
}

// Kept for account onboarding, which is not itself a timeline template.
export async function sendCustomerOrderConfirmation(input: {
  to: string;
  customerName: string;
  orderNumber: string;
  productType: string;
  quantity: number;
  temporaryPassword?: string;
}) {
  const smtp = await transporter();
  if (!smtp) return { skipped: true };

  await smtp.client.sendMail({
    from: smtp.from,
    to: input.to,
    subject: `${input.orderNumber}: Auftragsbestätigung`,
    text: [
      `Hallo ${input.customerName},`,
      "",
      `Ihr Auftrag ${input.orderNumber} wurde angelegt.`,
      `Produkt: ${input.productType}`,
      `Menge: ${input.quantity}`,
      input.temporaryPassword
        ? `Temporäres Passwort: ${input.temporaryPassword}`
        : "",
    ].join("\n"),
  });
  return { skipped: false };
}

export async function testSmtpConnection() {
  const smtp = await transporter();
  if (!smtp) {
    throw new Error("SMTP ist nicht vollständig konfiguriert.");
  }
  await smtp.client.verify();
  return true;
}
