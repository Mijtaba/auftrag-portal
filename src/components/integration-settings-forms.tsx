"use client";

import { useActionState } from "react";
import { LoaderCircle, Mail, Save, Server, Unplug } from "lucide-react";
import {
  saveNextcloudSettingsAction,
  saveSmtpSettingsAction,
} from "@/app/actions/settings";

type Props = {
  nextcloud: {
    baseUrl: string;
    username: string;
    rootFolder: string;
    hasPassword: boolean;
  };
  smtp: {
    host: string;
    port: number;
    user: string;
    from: string;
    hasPassword: boolean;
  };
};

function Result({
  error,
  success,
}: {
  error?: string;
  success?: string;
}) {
  if (!error && !success) return null;
  return (
    <p
      className={`rounded-xl px-4 py-3 text-sm ${
        error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
      }`}
    >
      {error || success}
    </p>
  );
}

export function IntegrationSettingsForms({ nextcloud, smtp }: Props) {
  const [nextcloudState, nextcloudAction, nextcloudPending] = useActionState(
    saveNextcloudSettingsAction,
    {},
  );
  const [smtpState, smtpAction, smtpPending] = useActionState(
    saveSmtpSettingsAction,
    {},
  );

  return (
    <div className="mt-8 grid gap-6 xl:grid-cols-2">
      <section id="nextcloud" className="card scroll-mt-8 p-7">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-sage text-forest">
            <Server className="size-5" />
          </span>
          <div>
            <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
              Nextcloud WebDAV
            </h2>
            <p className="text-sm text-black/45">Dateispeicher und Freigabelinks</p>
          </div>
        </div>

        <form action={nextcloudAction} className="mt-6 space-y-4">
          <label className="block text-sm font-bold">
            Nextcloud URL
            <input
              className="input mt-2"
              name="baseUrl"
              type="url"
              defaultValue={nextcloud.baseUrl}
              placeholder="https://cloud.example.com"
              required
            />
          </label>
          <label className="block text-sm font-bold">
            Benutzername
            <input
              className="input mt-2"
              name="username"
              defaultValue={nextcloud.username}
              required
            />
          </label>
          <label className="block text-sm font-bold">
            Passwort
            <input
              className="input mt-2"
              name="password"
              type="password"
              placeholder={
                nextcloud.hasPassword
                  ? "Gespeichertes Passwort beibehalten"
                  : "Passwort eingeben"
              }
            />
          </label>
          <label className="block text-sm font-bold">
            Stammordner
            <input
              className="input mt-2"
              name="rootFolder"
              defaultValue={nextcloud.rootFolder}
              required
            />
          </label>
          <Result {...nextcloudState} />
          <div className="flex flex-wrap gap-3">
            <button
              className="btn-primary"
              name="intent"
              value="save"
              disabled={nextcloudPending}
            >
              {nextcloudPending ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Speichern
            </button>
            <button
              className="btn-secondary"
              name="intent"
              value="test"
              disabled={nextcloudPending}
            >
              <Unplug className="size-4" />
              Verbindung testen
            </button>
          </div>
        </form>
      </section>

      <section id="smtp" className="card scroll-mt-8 p-7">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-sage text-forest">
            <Mail className="size-5" />
          </span>
          <div>
            <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
              E-Mail SMTP
            </h2>
            <p className="text-sm text-black/45">Automatische Benachrichtigungen</p>
          </div>
        </div>

        <form action={smtpAction} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
            <label className="block text-sm font-bold">
              SMTP Host
              <input
                className="input mt-2"
                name="host"
                defaultValue={smtp.host}
                placeholder="smtp.example.com"
                required
              />
            </label>
            <label className="block text-sm font-bold">
              Port
              <input
                className="input mt-2"
                name="port"
                type="number"
                defaultValue={smtp.port}
                required
              />
            </label>
          </div>
          <label className="block text-sm font-bold">
            Benutzer
            <input className="input mt-2" name="user" defaultValue={smtp.user} required />
          </label>
          <label className="block text-sm font-bold">
            Passwort
            <input
              className="input mt-2"
              name="password"
              type="password"
              placeholder={
                smtp.hasPassword
                  ? "Gespeichertes Passwort beibehalten"
                  : "Passwort eingeben"
              }
            />
          </label>
          <label className="block text-sm font-bold">
            Absender
            <input
              className="input mt-2"
              name="from"
              defaultValue={smtp.from}
              placeholder="Auftrag Portal <portal@example.com>"
              required
            />
          </label>
          <Result {...smtpState} />
          <div className="flex flex-wrap gap-3">
            <button
              className="btn-primary"
              name="intent"
              value="save"
              disabled={smtpPending}
            >
              {smtpPending ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Speichern
            </button>
            <button
              className="btn-secondary"
              name="intent"
              value="test"
              disabled={smtpPending}
            >
              <Unplug className="size-4" />
              Verbindung testen
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
