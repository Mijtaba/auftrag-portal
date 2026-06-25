import { Database } from "lucide-react";
import { IntegrationSettingsForms } from "@/components/integration-settings-forms";
import { requireRoles } from "@/lib/auth";
import { getIntegrationSettingsForAdmin } from "@/lib/integration-settings";

export default async function SettingsPage() {
  const user = await requireRoles(["ADMIN", "EMPLOYEE"]);
  const settings = await getIntegrationSettingsForAdmin();

  return (
    <div className="mx-auto max-w-6xl">
      <p className="text-sm font-bold text-orange">Konto & System</p>
      <h1 className="mt-2 font-[var(--font-manrope)] text-4xl font-extrabold">
        Einstellungen
      </h1>

      <section className="card mt-8 p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
              Benutzerkonto
            </h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-3">
              <div>
                <dt className="text-xs uppercase tracking-wider text-black/35">Name</dt>
                <dd className="mt-1 font-bold">{user.name}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-black/35">
                  E-Mail
                </dt>
                <dd className="mt-1 font-bold">{user.email}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-black/35">Rolle</dt>
                <dd className="mt-1 font-bold">{user.role}</dd>
              </div>
            </dl>
          </div>
          <span className="hidden size-11 place-items-center rounded-2xl bg-sage text-forest sm:grid">
            <Database className="size-5" />
          </span>
        </div>
      </section>

      {user.role === "ADMIN" ? (
        <IntegrationSettingsForms {...settings} />
      ) : (
        <p className="card mt-8 p-6 text-sm text-black/55">
          Integrationseinstellungen können nur von Administratoren geändert werden.
        </p>
      )}
    </div>
  );
}
