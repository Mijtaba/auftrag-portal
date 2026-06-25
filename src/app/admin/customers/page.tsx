import { Plus, UserRound } from "lucide-react";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export default async function CustomersPage() {
  await requireUser("ADMIN");
  const customers = await db.customer.findMany({
    include: {
      user: { select: { name: true, email: true } },
      _count: { select: { orders: true } },
    },
    orderBy: { companyName: "asc" },
  });

  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-orange">Administration</p>
          <h1 className="mt-2 font-[var(--font-manrope)] text-4xl font-extrabold">
            Kunden
          </h1>
          <p className="mt-3 text-black/50">
            Kundenkonten und Ansprechpartner verwalten.
          </p>
        </div>
        <Link href="/admin/customers/new" className="btn-primary">
          <Plus className="size-4" />
          Neuer Kunde
        </Link>
      </div>

      <section className="card mt-8 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-black/5 text-xs uppercase tracking-wider text-black/35">
                <th className="px-6 py-4">Unternehmen</th>
                <th className="px-6 py-4">Kontakt</th>
                <th className="px-6 py-4">Aufträge</th>
                <th className="px-6 py-4">Erstellt</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id} className="border-b border-black/5 last:border-0">
                  <td className="px-6 py-5 font-bold">{customer.companyName}</td>
                  <td className="px-6 py-5">
                    <p className="text-sm font-semibold">{customer.user.name}</p>
                    <p className="mt-1 text-xs text-black/40">{customer.user.email}</p>
                  </td>
                  <td className="px-6 py-5 text-sm">{customer._count.orders}</td>
                  <td className="px-6 py-5 text-sm text-black/50">
                    {formatDate(customer.createdAt)}
                  </td>
                </tr>
              ))}
              {!customers.length && (
                <tr>
                  <td colSpan={4} className="px-6 py-16 text-center">
                    <UserRound className="mx-auto size-8 text-black/20" />
                    <p className="mt-3 text-sm text-black/40">
                      Noch keine Kunden vorhanden.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
