import {
  CircleDot,
  ClipboardCheck,
  Package,
  Plus,
  Printer,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";
import { OrderTable } from "@/components/order-table";
import { requireRoles } from "@/lib/auth";
import { orderScope } from "@/lib/permissions";

const orderListInclude = {
  customer: { include: { user: { select: { name: true } } } },
  shipments: {
    select: { provider: true, trackingNumber: true },
    orderBy: { createdAt: "desc" as const },
  },
};

export default async function AdminDashboard() {
  const user = await requireRoles(["ADMIN", "EMPLOYEE"]);
  const scope = orderScope(user);
  const [total, newOrders, waitingApproval, printing, shipped, recentOrders] =
    await Promise.all([
      db.order.count({ where: scope }),
      db.order.count({ where: { ...scope, status: "NEW" } }),
      db.order.count({ where: { ...scope, status: "DESIGN_REVIEW" } }),
      db.order.count({ where: { ...scope, status: "PRINTING" } }),
      db.order.count({ where: { ...scope, status: "SHIPPED" } }),
      db.order.findMany({
        where: scope,
        include: orderListInclude,
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);

  const metrics = [
    { label: "Aufträge gesamt", value: total, icon: Package, tone: "bg-forest text-white" },
    { label: "Neue Aufträge", value: newOrders, icon: CircleDot, tone: "bg-white" },
    {
      label: "Warten auf Freigabe",
      value: waitingApproval,
      icon: ClipboardCheck,
      tone: "bg-amber-50 text-amber-900",
    },
    { label: "Im Druck", value: printing, icon: Printer, tone: "bg-violet-50 text-violet-900" },
    { label: "Versendet", value: shipped, icon: Truck, tone: "bg-cyan-50 text-cyan-900" },
  ];

  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-sm font-bold text-orange">Administration</p>
          <h1 className="mt-2 font-[var(--font-manrope)] text-4xl font-extrabold tracking-tight">
            Auftragszentrale
          </h1>
          <p className="mt-3 text-black/45">
            Status, Kunden und Versand zentral im Blick.
          </p>
        </div>
        {user.role === "ADMIN" && <Link href="/admin/orders/new" className="btn-primary">
          <Plus className="size-4" />
          Auftrag anlegen
        </Link>}
      </div>

      <section className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {metrics.map((item) => (
          <div
            key={item.label}
            className={`rounded-3xl border border-black/5 p-6 shadow-card ${item.tone}`}
          >
            <item.icon className="size-5 opacity-70" />
            <p className="mt-7 font-[var(--font-manrope)] text-3xl font-extrabold">
              {item.value}
            </p>
            <p className="mt-1 text-sm opacity-60">{item.label}</p>
          </div>
        ))}
      </section>

      <section className="card mt-8 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5">
          <div>
            <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
              Neueste Aufträge
            </h2>
            <p className="mt-1 text-sm text-black/40">Die letzten acht Eingänge</p>
          </div>
          <Link href="/admin/orders" className="text-sm font-bold text-forest">
            Alle Aufträge →
          </Link>
        </div>
        <OrderTable orders={recentOrders} hrefPrefix="/admin/orders" />
      </section>
    </div>
  );
}
