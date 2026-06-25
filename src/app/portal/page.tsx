import { Clock3, FileText, PackageCheck, Truck } from "lucide-react";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { OrderTable } from "@/components/order-table";

export default async function PortalDashboard() {
  const user = await requireUser("CUSTOMER");
  const orders = await db.order.findMany({
    where: { customer: { userId: user.id } },
    include: {
      customer: { include: { user: { select: { name: true } } } },
      shipments: {
        select: { provider: true, trackingNumber: true },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { updatedAt: "desc" },
  });
  const active = orders.filter((order) => !["DELIVERED", "CANCELLED"].includes(order.status)).length;
  const shipped = orders.filter((order) => order.status === "SHIPPED").length;

  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-orange">Guten Tag, {user.name.split(" ")[0]}.</p>
          <h1 className="mt-2 font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight sm:text-4xl">
            Ihre Aufträge auf einen Blick
          </h1>
        </div>
        <p className="max-w-sm text-sm leading-6 text-black/45">
          Aktuelle Fortschritte, Dokumente und Lieferinformationen zentral gebündelt.
        </p>
      </div>

      <section className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Aktive Aufträge", value: active, icon: Clock3, tone: "bg-forest text-white" },
          { label: "Gesamt", value: orders.length, icon: PackageCheck, tone: "bg-white" },
          { label: "Im Versand", value: shipped, icon: Truck, tone: "bg-white" },
          { label: "Dokumente", value: "PDF", icon: FileText, tone: "bg-orange/10 text-orange" },
        ].map((item) => (
          <div key={item.label} className={`rounded-3xl border border-black/5 p-6 shadow-card ${item.tone}`}>
            <item.icon className="size-5 opacity-70" />
            <p className="mt-7 font-[var(--font-manrope)] text-3xl font-extrabold">{item.value}</p>
            <p className="mt-1 text-sm opacity-60">{item.label}</p>
          </div>
        ))}
      </section>

      <section className="card mt-8 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5">
          <div>
            <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">Aktuelle Aufträge</h2>
            <p className="mt-1 text-sm text-black/40">Zuletzt aktualisiert</p>
          </div>
          <Link href="/portal/orders" className="text-sm font-bold text-forest">Alle anzeigen →</Link>
        </div>
        <OrderTable orders={orders.slice(0, 5)} hrefPrefix="/portal/orders" />
      </section>
    </div>
  );
}
