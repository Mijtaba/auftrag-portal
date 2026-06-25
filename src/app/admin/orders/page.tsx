import { OrderStatus, Prisma } from "@prisma/client";
import { Filter, Plus, RotateCcw, Search } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";
import { OrderTable } from "@/components/order-table";
import { statusLabels } from "@/lib/utils";
import { requireRoles } from "@/lib/auth";
import { orderScope } from "@/lib/permissions";

type SearchParams = {
  orderNumber?: string;
  customer?: string;
  status?: string;
  trackingNumber?: string;
  date?: string;
};

function validStatus(value?: string): OrderStatus | undefined {
  return value && Object.values(OrderStatus).includes(value as OrderStatus)
    ? (value as OrderStatus)
    : undefined;
}

function dateRange(value?: string) {
  if (!value) return undefined;
  const start = new Date(`${value}T00:00:00`);
  if (Number.isNaN(start.getTime())) return undefined;
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { gte: start, lt: end };
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const filters = await searchParams;
  const user = await requireRoles(["ADMIN", "EMPLOYEE"]);
  const where: Prisma.OrderWhereInput = {
    ...orderScope(user),
    orderNumber: filters.orderNumber
      ? { contains: filters.orderNumber.trim(), mode: "insensitive" }
      : undefined,
    status: validStatus(filters.status),
    createdAt: dateRange(filters.date),
    customer: filters.customer
      ? {
          OR: [
            {
              companyName: {
                contains: filters.customer.trim(),
                mode: "insensitive",
              },
            },
            {
              user: {
                name: {
                  contains: filters.customer.trim(),
                  mode: "insensitive",
                },
              },
            },
          ],
        }
      : undefined,
    shipments: filters.trackingNumber
      ? {
          some: {
            trackingNumber: {
              contains: filters.trackingNumber.trim(),
              mode: "insensitive",
            },
          },
        }
      : undefined,
  };

  const orders = await db.order.findMany({
    where,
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-orange">Administration</p>
          <h1 className="mt-2 font-[var(--font-manrope)] text-4xl font-extrabold tracking-tight">
            Aufträge
          </h1>
          <p className="mt-3 text-black/50">
            {orders.length} {orders.length === 1 ? "Auftrag" : "Aufträge"} gefunden
          </p>
        </div>
        {user.role === "ADMIN" && <Link href="/admin/orders/new" className="btn-primary">
          <Plus className="size-4" />
          Neuer Auftrag
        </Link>}
      </div>

      <form className="card mt-8 p-5" method="get">
        <div className="mb-4 flex items-center gap-2">
          <Filter className="size-4 text-orange" />
          <h2 className="text-sm font-extrabold">Aufträge filtern</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <input
            name="orderNumber"
            defaultValue={filters.orderNumber}
            className="input"
            placeholder="Auftragsnummer"
          />
          <input
            name="customer"
            defaultValue={filters.customer}
            className="input"
            placeholder="Kundenname"
          />
          <select
            name="status"
            defaultValue={filters.status ?? ""}
            className="input"
          >
            <option value="">Alle Status</option>
            {Object.values(OrderStatus).map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>
          <input
            name="trackingNumber"
            defaultValue={filters.trackingNumber}
            className="input"
            placeholder="Trackingnummer"
          />
          <input
            name="date"
            type="date"
            defaultValue={filters.date}
            className="input"
            aria-label="Auftragsdatum"
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button className="btn-primary">
            <Search className="size-4" />
            Filtern
          </button>
          <Link href="/admin/orders" className="btn-secondary">
            <RotateCcw className="size-4" />
            Zurücksetzen
          </Link>
        </div>
      </form>

      <section className="card mt-6 overflow-hidden">
        <OrderTable orders={orders} hrefPrefix="/admin/orders" />
      </section>
    </div>
  );
}
