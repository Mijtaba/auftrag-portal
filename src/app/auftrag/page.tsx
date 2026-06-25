import type { Metadata } from "next";
import { Building2, LockKeyhole, UploadCloud } from "lucide-react";
import { CustomerOrderForm } from "@/components/customer-order-form";
import { Logo } from "@/components/logo";

export const metadata: Metadata = {
  title: "Auftrag einreichen",
  description: "Übermitteln Sie Ihren Auftrag sicher an unser Team.",
};

export default function CustomerOrderPage() {
  return (
    <main className="min-h-screen">
      <header className="border-b border-black/5 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Logo href="/auftrag" />
          <span className="hidden items-center gap-2 text-xs font-bold text-black/40 sm:flex">
            <LockKeyhole className="size-4 text-forest" />
            Sichere Auftragsübermittlung
          </span>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-10 sm:px-8 sm:py-16 lg:grid-cols-[0.72fr_1.28fr]">
        <aside className="lg:sticky lg:top-10 lg:self-start">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange">
            Neuer Kundenauftrag
          </p>
          <h1 className="mt-4 font-[var(--font-manrope)] text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Ihre Idee.
            <br />
            Unser nächster Auftrag.
          </h1>
          <p className="mt-6 max-w-md leading-7 text-black/50">
            Teilen Sie uns alle wichtigen Details mit. Nach dem Absenden erhalten
            Sie Ihre Auftragsnummer und eine Bestätigung per E-Mail.
          </p>

          <div className="mt-9 space-y-4">
            {[
              [Building2, "Kundenkonto wird automatisch angelegt"],
              [UploadCloud, "Dateien werden sicher in Nextcloud gespeichert"],
              [LockKeyhole, "Unterschrift und Zustimmung werden dokumentiert"],
            ].map(([Icon, text]) => (
              <div key={String(text)} className="flex items-center gap-3 text-sm font-semibold text-black/60">
                <span className="grid size-9 place-items-center rounded-xl bg-sage text-forest">
                  <Icon className="size-4" />
                </span>
                {String(text)}
              </div>
            ))}
          </div>
        </aside>

        <CustomerOrderForm />
      </div>
    </main>
  );
}
