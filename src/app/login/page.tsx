import { ArrowUpRight, CheckCircle2, FileText, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { LoginForm } from "@/components/login-form";
import { Logo } from "@/components/logo";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ area?: string }>;
}) {
  const area = (await searchParams).area === "admin" ? "admin" : "customer";

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-forest p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-40 -top-40 size-[34rem] rounded-full border border-white/10" />
        <div className="absolute -right-20 -top-20 size-[22rem] rounded-full border border-white/10" />
        <Logo />
        <div className="relative max-w-xl">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.25em] text-sage/70">
            Ihr Auftrag. Jederzeit transparent.
          </p>
          <h1 className="font-[var(--font-manrope)] text-5xl font-extrabold leading-[1.08] tracking-tight">
            Alles im Blick,
            <br />
            vom Auftrag bis
            <br />
            zur Lieferung.
          </h1>
          <p className="mt-7 max-w-md text-lg leading-8 text-white/65">
            Status, Dokumente und Lieferinformationen an einem ruhigen, verlässlichen Ort.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-7 text-sm text-white/65">
          <span className="flex items-center gap-2"><CheckCircle2 className="size-4" /> Live-Verlauf</span>
          <span className="flex items-center gap-2"><FileText className="size-4" /> Verträge</span>
          <span className="flex items-center gap-2"><ShieldCheck className="size-4" /> Sicherer Zugang</span>
        </div>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="mb-12 lg:hidden"><Logo /></div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange">
            {area === "admin" ? "Admin & Mitarbeiter" : "Willkommen zurück"}
          </p>
          <h2 className="mt-3 font-[var(--font-manrope)] text-4xl font-extrabold tracking-tight">
            {area === "admin" ? "Interner Login" : "Kunden-Login"}
          </h2>
          <p className="mb-8 mt-3 text-black/55">
            Melden Sie sich an, um Ihre {area === "admin" ? "Aufträge zu verwalten" : "Aufträge einzusehen"}.
          </p>
          <LoginForm area={area} />
          <div className="mt-8 border-t border-black/10 pt-6">
            <Link
              href={area === "admin" ? "/login" : "/login?area=admin"}
              className="group inline-flex items-center gap-2 text-sm font-semibold text-black/55 hover:text-forest"
            >
              {area === "admin" ? "Zum Kunden-Login" : "Als Administrator anmelden"}
              <ArrowUpRight className="size-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            {area === "admin" && (
              <Link
                href="/setup"
                className="mt-4 block text-sm font-semibold text-orange hover:text-forest"
              >
                Noch kein Administrator? Ersteinrichtung starten
              </Link>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
