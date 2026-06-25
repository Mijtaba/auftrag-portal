import { createOrderAction } from "@/app/actions/orders";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { UserPlus } from "lucide-react";
import Link from "next/link";

export default async function NewOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ customerId?: string }>;
}) {
  await requireUser("ADMIN");
  const selectedCustomerId = (await searchParams).customerId ?? "";
  const customers = await db.customer.findMany({
    include: { user: { select: { email: true } } },
    orderBy: { companyName: "asc" },
  });

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm font-bold text-orange">Neuer Datensatz</p>
      <h1 className="mt-2 font-[var(--font-manrope)] text-4xl font-extrabold">
        Auftrag anlegen
      </h1>
      <form action={createOrderAction} className="card mt-8 space-y-6 p-7 sm:p-10">
        <div>
          <div className="mb-2 flex items-center justify-between gap-4">
            <span className="text-sm font-bold">Kunde</span>
            <Link
              href="/admin/customers/new?returnToOrder=true"
              className="inline-flex items-center gap-2 text-xs font-bold text-orange hover:text-forest"
            >
              <UserPlus className="size-3.5" />
              Neuen Kunden anlegen
            </Link>
          </div>
          <select
            name="customerId"
            className="input"
            required
            defaultValue={selectedCustomerId}
          >
            <option value="">Kunde auswählen</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.companyName} · {customer.user.email}
              </option>
            ))}
          </select>
          {!customers.length && (
            <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Bitte legen Sie zuerst einen Kunden an.
            </p>
          )}
        </div>
        <label className="block">
          <span className="mb-2 block text-sm font-bold">Auftragstitel</span>
          <input
            name="title"
            className="input"
            placeholder="z. B. Systemkomponenten Serie A"
            required
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-bold">Beschreibung</span>
          <textarea
            name="description"
            className="input min-h-28 resize-y"
            placeholder="Leistungsumfang und Hinweise"
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-bold">Gesamtpreis</span>
          <input
            type="number"
            name="totalPrice"
            min="0"
            step="0.01"
            className="input"
            placeholder="0,00"
            required
          />
        </label>
        <button className="btn-primary">Auftrag anlegen</button>
      </form>
    </div>
  );
}
