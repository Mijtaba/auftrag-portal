import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { OrderTable } from "@/components/order-table";

export default async function CustomerOrdersPage() {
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
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-7xl">
      <h1 className="font-[var(--font-manrope)] text-4xl font-extrabold tracking-tight">Meine Aufträge</h1>
      <p className="mt-3 text-black/50">Alle laufenden und abgeschlossenen Aufträge.</p>
      <section className="card mt-8 overflow-hidden">
        <OrderTable orders={orders} hrefPrefix="/portal/orders" />
      </section>
    </div>
  );
}
