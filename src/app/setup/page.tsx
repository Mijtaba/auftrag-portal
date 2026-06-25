import { Prisma } from "@prisma/client";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminSetupForm } from "@/components/admin-setup-form";
import { Logo } from "@/components/logo";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  let databaseError = false;
  try {
    const adminExists = await db.user.count({ where: { role: "ADMIN" } });
    if (adminExists > 0) redirect("/login?area=admin");
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientInitializationError ||
      (error instanceof Error &&
        error.message.includes("Can't reach database server"))
    ) {
      databaseError = true;
    } else {
      throw error;
    }
  }

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <section className="card w-full max-w-lg p-8 sm:p-10">
        <Logo href="/setup" />
        <p className="mt-10 text-xs font-bold uppercase tracking-[0.18em] text-orange">
          Ersteinrichtung
        </p>
        <h1 className="mt-3 font-[var(--font-manrope)] text-3xl font-extrabold">
          Administratorkonto anlegen
        </h1>
        <p className="mt-3 text-sm leading-6 text-black/50">
          Diese Seite ist nur verfügbar, solange noch kein Administrator
          existiert. Danach wird sie automatisch gesperrt.
        </p>

        {databaseError ? (
          <div className="mt-8 rounded-2xl bg-amber-50 p-5 text-sm leading-6 text-amber-900">
            PostgreSQL ist nicht erreichbar. Starten Sie die Datenbank und führen
            Sie zuerst <code>npx prisma migrate dev</code> aus.
          </div>
        ) : (
          <AdminSetupForm />
        )}

        <Link
          href="/login?area=admin"
          className="mt-7 inline-block text-sm font-bold text-forest"
        >
          Zum internen Login →
        </Link>
      </section>
    </main>
  );
}
