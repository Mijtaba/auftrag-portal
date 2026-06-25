import type { OrderStatus } from "@prisma/client";
import { ArrowUpRight, PackageSearch } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "./status-badge";

export type OrderTableItem = {
  id: string;
  orderNumber: string;
  title: string;
  status: OrderStatus;
  createdAt: Date;
  deadline: Date | null;
  customer: {
    companyName: string;
    user: { name: string };
  };
  shipments: {
    provider: string;
    trackingNumber: string;
  }[];
};

export function OrderTable({
  orders,
  hrefPrefix,
}: {
  orders: OrderTableItem[];
  hrefPrefix: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] text-left">
        <thead>
          <tr className="border-b border-black/5 text-[11px] font-bold uppercase tracking-[0.15em] text-black/35">
            <th className="px-6 py-4">Auftrag</th>
            <th className="px-6 py-4">Kunde</th>
            <th className="px-6 py-4">Status</th>
            <th className="px-6 py-4">Tracking</th>
            <th className="px-6 py-4">Datum</th>
            <th className="px-6 py-4" />
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr
              key={order.id}
              className="border-b border-black/5 last:border-0 hover:bg-cream/60"
            >
              <td className="px-6 py-5">
                <Link
                  href={`${hrefPrefix}/${order.id}`}
                  className="font-bold hover:text-forest"
                >
                  {order.orderNumber}
                </Link>
                <p className="mt-1 max-w-xs truncate text-xs text-black/40">
                  {order.title}
                </p>
              </td>
              <td className="px-6 py-5">
                <p className="text-sm font-semibold">{order.customer.companyName}</p>
                <p className="mt-1 text-xs text-black/40">{order.customer.user.name}</p>
              </td>
              <td className="px-6 py-5">
                <StatusBadge status={order.status} />
              </td>
              <td className="px-6 py-5 text-sm">
                {order.shipments.length ? (
                  <div className="space-y-1">
                    {order.shipments.map((shipment) => (
                      <p key={`${shipment.provider}-${shipment.trackingNumber}`}>
                        <span className="font-bold">{shipment.provider}</span>{" "}
                        <span className="text-black/50">{shipment.trackingNumber}</span>
                      </p>
                    ))}
                  </div>
                ) : (
                  <span className="text-black/30">–</span>
                )}
              </td>
              <td className="px-6 py-5 text-sm text-black/55">
                <span className="block">{formatDate(order.createdAt)}</span>
                {order.deadline && (
                  <span className="mt-1 block text-xs text-black/35">
                    Termin {formatDate(order.deadline)}
                  </span>
                )}
              </td>
              <td className="px-6 py-5 text-right">
                <Link
                  href={`${hrefPrefix}/${order.id}`}
                  aria-label={`Auftrag ${order.orderNumber} öffnen`}
                  className="inline-grid size-9 place-items-center rounded-full border border-black/10 hover:bg-forest hover:text-white"
                >
                  <ArrowUpRight className="size-4" />
                </Link>
              </td>
            </tr>
          ))}
          {!orders.length && (
            <tr>
              <td colSpan={6} className="px-6 py-16 text-center">
                <PackageSearch className="mx-auto size-8 text-black/20" />
                <p className="mt-3 text-sm text-black/40">
                  Keine Aufträge für diese Filter gefunden.
                </p>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
