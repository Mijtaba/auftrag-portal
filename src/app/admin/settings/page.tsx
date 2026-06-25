import { CheckCircle2, CircleAlert, Database, Mail, Server } from "lucide-react";
import { requireRoles } from "@/lib/auth";

function configured(...values: Array<string | undefined>) {
  return values.every((value) => Boolean(value?.trim()));
}

export default async function SettingsPage() {
  const user = await requireRoles(["ADMIN", "EMPLOYEE"]);
  const integrations = [
    {
      label: "PostgreSQL",
      description: "Datenbankverbindung",
      ready: configured(process.env.DATABASE_URL),
      icon: Database,
    },
    {
      label: "Nextcloud",
      description: "WebDAV-Dateispeicher",
      ready: configured(
        process.env.NEXTCLOUD_BASE_URL,
        process.env.NEXTCLOUD_USERNAME,
        process.env.NEXTCLOUD_PASSWORD,
        process.env.NEXTCLOUD_ROOT_FOLDER,
      ),
      icon: Server,
    },
    {
      label: "SMTP",
      description: "Automatische E-Mail-Benachrichtigungen",
      ready: configured(
        process.env.SMTP_HOST,
        process.env.SMTP_PORT,
        process.env.SMTP_USER,
        process.env.SMTP_PASSWORD,
        process.env.SMTP_FROM,
      ),
      icon: Mail,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-sm font-bold text-orange">Konto & System</p>
      <h1 className="mt-2 font-[var(--font-manrope)] text-4xl font-extrabold">
        Einstellungen
      </h1>

      <section className="card mt-8 p-7">
        <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
          Benutzerkonto
        </h2>
        <dl className="mt-5 grid gap-5 sm:grid-cols-3">
          <div>
            <dt className="text-xs uppercase tracking-wider text-black/35">Name</dt>
            <dd className="mt-1 font-bold">{user.name}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-black/35">E-Mail</dt>
            <dd className="mt-1 font-bold">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wider text-black/35">Rolle</dt>
            <dd className="mt-1 font-bold">{user.role}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-3">
        {integrations.map((integration) => (
          <div key={integration.label} className="card p-6">
            <div className="flex items-start justify-between gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-sage text-forest">
                <integration.icon className="size-5" />
              </span>
              {integration.ready ? (
                <CheckCircle2 className="size-5 text-emerald-600" />
              ) : (
                <CircleAlert className="size-5 text-amber-600" />
              )}
            </div>
            <h2 className="mt-5 font-bold">{integration.label}</h2>
            <p className="mt-1 text-sm text-black/45">{integration.description}</p>
            <p
              className={`mt-4 text-xs font-bold ${
                integration.ready ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {integration.ready ? "Konfiguriert" : "Nicht vollständig konfiguriert"}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}
