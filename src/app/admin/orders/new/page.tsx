import { createOrderAction } from "@/app/actions/orders";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export default async function NewOrderPage() {
  await requireUser("ADMIN");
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
        <label className="block">
          <span className="mb-2 block text-sm font-bold">Kunde</span>
          <select name="customerId" className="input" required>
            <option value="">Kunde auswählen</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.companyName} · {customer.user.email}
              </option>
            ))}
          </select>
        </label>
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
