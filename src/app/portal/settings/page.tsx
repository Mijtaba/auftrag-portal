import { Building2, Mail, MapPin, Phone, UserRound } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function CustomerSettingsPage() {
  const user = await requireUser("CUSTOMER");
  const customer = await db.customer.findUniqueOrThrow({
    where: { userId: user.id },
  });

  const rows = [
    { icon: UserRound, label: "Kontaktperson", value: user.name },
    { icon: Mail, label: "E-Mail-Adresse", value: user.email },
    { icon: Building2, label: "Unternehmen", value: customer.companyName },
    { icon: Phone, label: "Telefon", value: customer.phone ?? "Nicht hinterlegt" },
    { icon: MapPin, label: "Anschrift", value: customer.address ?? "Nicht hinterlegt" },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm font-bold text-orange">Kundenkonto</p>
      <h1 className="mt-2 font-[var(--font-manrope)] text-4xl font-extrabold">
        Einstellungen
      </h1>
      <section className="card mt-8 divide-y divide-black/5 p-7">
        {rows.map((row) => (
          <div key={row.label} className="flex items-start gap-4 py-5 first:pt-0 last:pb-0">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sage text-forest">
              <row.icon className="size-4" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-black/35">
                {row.label}
              </p>
              <p className="mt-1 whitespace-pre-wrap font-semibold">{row.value}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
