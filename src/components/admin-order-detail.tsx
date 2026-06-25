import type { Prisma } from "@prisma/client";
import {
  Building2,
  CalendarDays,
  Cloud,
  FileText,
  Hash,
  Mail,
  MessageSquare,
  Package,
  Phone,
  StickyNote,
  Truck,
  UserRound,
  ExternalLink,
} from "lucide-react";
import type { OrderFile as NextcloudFile } from "@/lib/nextcloud";
import {
  formatDate,
  formatDateTime,
  formatPrice,
  statusLabels,
  trackingUrl,
} from "@/lib/utils";
import { AdminOrderTools } from "./admin-order-tools";
import { CustomerOrderTools } from "./customer-order-tools";
import { EmployeeOrderTools } from "./employee-order-tools";
import { OrderTimeline } from "./order-timeline";
import { StatusBadge } from "./status-badge";

export type OrderDetailData = Prisma.OrderGetPayload<{
  include: {
    customer: { include: { user: true } };
    timeline: { include: { createdBy: { select: { name: true } } } };
    files: true;
    shipments: true;
    messages: { include: { sender: { select: { name: true; role: true } } } };
    internalNotes: {
      include: { author: { select: { name: true } } };
    };
    designDecisions: {
      include: {
        user: { select: { name: true } };
        designFile: { select: { fileName: true } };
      };
    };
  };
}>;

export function AdminOrderDetail({
  order,
  role = "admin",
  nextcloudFiles = [],
  nextcloudError,
  employees = [],
}: {
  order: OrderDetailData;
  role?: "admin" | "employee" | "customer";
  nextcloudFiles?: NextcloudFile[];
  nextcloudError?: string;
  employees?: { id: string; name: string }[];
}) {
  const isAdmin = role === "admin";
  const isEmployee = role === "employee";
  const latestDesign = order.files
    .filter((file) => file.nextcloudPath.includes("/04_Design/"))
    .sort((a, b) => b.version - a.version || b.createdAt.getTime() - a.createdAt.getTime())[0];
  const latestDecision = order.designDecisions[0];
  const fileUrl = (filePath: string, download = false) =>
    `/api/orders/${order.id}/files?path=${encodeURIComponent(filePath)}${
      download ? "&download=1" : ""
    }`;

  return (
    <div className="mx-auto max-w-7xl">
      <div>
        <div className="flex items-center gap-3">
          <p className="text-sm font-bold text-orange">{order.orderNumber}</p>
          <StatusBadge status={order.status} />
        </div>
        <h1 className="mt-3 font-[var(--font-manrope)] text-3xl font-extrabold tracking-tight sm:text-4xl">
          {order.title}
        </h1>
      </div>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Info icon={Hash} label="Auftragsnummer" value={order.orderNumber} />
        <Info
          icon={Package}
          label="Produkt / Menge"
          value={`${order.productType ?? "–"} · ${order.quantity ?? "–"}`}
        />
        <Info
          icon={CalendarDays}
          label="Wunschtermin"
          value={formatDate(order.deadline)}
        />
        <Info icon={FileText} label="Auftragswert" value={formatPrice(order.totalPrice)} />
      </section>

      <section className="card mt-8 grid gap-6 p-6 lg:grid-cols-[0.7fr_1.3fr]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-black/35">
            Aktueller Status
          </p>
          <p className="mt-3 font-[var(--font-manrope)] text-2xl font-extrabold">
            {statusLabels[order.status]}
          </p>
          <p className="mt-2 text-sm text-black/45">
            Zuletzt aktualisiert am {formatDateTime(order.updatedAt)}
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-black/35">
            Auftragsbeschreibung
          </p>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-black/60">
            {order.description ?? "Keine Beschreibung hinterlegt."}
          </p>
        </div>
      </section>

      <div className="mt-8 grid gap-8 xl:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-8">
          <section className="card p-6 sm:p-8">
            <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
              Verlauf
            </h2>
            <p className="mb-8 mt-1 text-sm text-black/40">
              Alle sichtbaren Aktivitäten chronologisch
            </p>
            <OrderTimeline events={order.timeline} />
          </section>

          <section className="card p-6 sm:p-8">
            <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
              Dateien
            </h2>
            <p className="mt-1 text-sm text-black/40">
              Datenbankdateien und aktueller Nextcloud-Bestand
            </p>

            <h3 className="mt-6 text-xs font-bold uppercase tracking-wider text-black/35">
              Freigegebene Dateien
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {order.files.map((file) => (
                <a
                  key={file.id}
                  href={fileUrl(file.nextcloudPath)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-2xl border border-black/5 p-4 transition hover:border-forest/20 hover:bg-cream"
                >
                  <span className="grid size-10 place-items-center rounded-xl bg-orange/10 text-orange">
                    <FileText className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{file.fileName}</span>
                    <span className="text-xs text-black/35">Version {file.version}</span>
                  </span>
                  <ExternalLink className="size-4 shrink-0 text-black/35" />
                </a>
              ))}
              {!order.files.length && <Empty text="Keine Dateien in der Datenbank." />}
            </div>

            <h3 className="mt-7 text-xs font-bold uppercase tracking-wider text-black/35">
              Nextcloud
            </h3>
            {nextcloudError ? (
              <p className="mt-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
                Nextcloud ist aktuell nicht erreichbar. Datenbankdateien bleiben verfügbar.
              </p>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {nextcloudFiles.map((file) => (
                  <a
                    key={file.path}
                    href={fileUrl(file.path)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 rounded-2xl border border-black/5 p-4 transition hover:border-forest/20 hover:bg-cream"
                  >
                    <span className="grid size-10 place-items-center rounded-xl bg-sage text-forest">
                      <Cloud className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{file.name}</span>
                      <span className="block truncate text-xs text-black/35">{file.path}</span>
                    </span>
                    <ExternalLink className="size-4 shrink-0 text-black/35" />
                  </a>
                ))}
                {!nextcloudFiles.length && <Empty text="Keine Nextcloud-Dateien gefunden." />}
              </div>
            )}
          </section>

          <section className="card p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <MessageSquare className="size-5 text-orange" />
              <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
                Kundennachrichten
              </h2>
            </div>
            <div className="mt-6 space-y-4">
              {order.messages.map((message) => (
                <div
                  key={message.id}
                  className={`rounded-2xl p-4 ${
                    message.sender.role === "CUSTOMER" ? "bg-sage/50" : "bg-cream"
                  }`}
                >
                  <div className="flex justify-between gap-3">
                    <p className="text-sm font-bold">{message.sender.name}</p>
                    <time className="text-xs text-black/35">
                      {formatDateTime(message.createdAt)}
                    </time>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-black/60">
                    {message.message}
                  </p>
                </div>
              ))}
              {!order.messages.length && <Empty text="Noch keine Nachrichten." />}
            </div>
          </section>

          {isAdmin && (
            <section className="card border-amber-200 bg-amber-50/50 p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <StickyNote className="size-5 text-amber-700" />
                <div>
                  <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
                    Interne Notizen
                  </h2>
                  <p className="text-xs text-amber-800/60">Nicht für Kunden sichtbar</p>
                </div>
              </div>
              <div className="mt-6 space-y-3">
                {order.internalNotes.map((note) => (
                  <div key={note.id} className="rounded-2xl bg-white p-4">
                    <div className="flex justify-between gap-3">
                      <p className="text-sm font-bold">{note.author.name}</p>
                      <time className="text-xs text-black/35">
                        {formatDateTime(note.createdAt)}
                      </time>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-black/60">{note.note}</p>
                  </div>
                ))}
                {!order.internalNotes.length && <Empty text="Noch keine internen Notizen." />}
              </div>
            </section>
          )}
        </div>

        <div className="space-y-8">
          <CustomerInfo order={order} />
          <ShipmentInfo shipments={order.shipments} />
          {latestDecision && (
            <section className="card p-6">
              <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
                Letzte Designentscheidung
              </h2>
              <p className="mt-4 text-sm font-bold">
                {latestDecision.decision === "APPROVED"
                  ? "Freigegeben"
                  : "Änderungen angefordert"}
              </p>
              <p className="mt-1 text-xs text-black/40">
                {latestDecision.designFile.fileName} · {latestDecision.user.name} ·{" "}
                {formatDateTime(latestDecision.approvedAt ?? latestDecision.createdAt)}
              </p>
              {isAdmin && (
                <p className="mt-1 text-xs text-black/35">
                  Kunden-IP: {latestDecision.customerIp}
                </p>
              )}
              {latestDecision.message && (
                <p className="mt-3 rounded-xl bg-cream p-4 text-sm text-black/60">
                  {latestDecision.message}
                </p>
              )}
            </section>
          )}
          {isAdmin ? (
            <AdminOrderTools
              orderId={order.id}
              currentStatus={order.status}
              assignedEmployeeId={order.assignedEmployeeId}
              employees={employees}
            />
          ) : isEmployee ? (
            <EmployeeOrderTools orderId={order.id} />
          ) : (
            <CustomerOrderTools
              orderId={order.id}
              status={order.status}
              designFile={
                latestDesign
                  ? {
                      ...latestDesign,
                      shareLink: fileUrl(latestDesign.nextcloudPath),
                    }
                  : undefined
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

function CustomerInfo({ order }: { order: OrderDetailData }) {
  return (
    <section className="card p-6">
      <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
        Kundeninformationen
      </h2>
      <div className="mt-5 space-y-4 text-sm">
        <DetailLine icon={Building2} value={order.customer.companyName} />
        <DetailLine icon={UserRound} value={order.customer.user.name} />
        <DetailLine icon={Mail} value={order.customer.user.email} />
        <DetailLine icon={Phone} value={order.customer.phone ?? "–"} />
        <p className="rounded-xl bg-cream p-4 leading-6 text-black/55">
          {order.customer.address ?? "Keine Anschrift hinterlegt"}
        </p>
      </div>
    </section>
  );
}

function ShipmentInfo({ shipments }: { shipments: OrderDetailData["shipments"] }) {
  return (
    <section className="card p-6">
      <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
        Sendungsverfolgung
      </h2>
      <div className="mt-5 space-y-3">
        {shipments.map((shipment) => {
          const url = trackingUrl(shipment.provider, shipment.trackingNumber);
          return (
            <a
              key={shipment.id}
              href={url ?? "#"}
              target={url ? "_blank" : undefined}
              rel={url ? "noreferrer" : undefined}
              className="flex items-center gap-3 rounded-2xl border border-black/5 p-4 hover:bg-cream"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-cyan-50 text-cyan-800">
                <Truck className="size-5" />
              </span>
              <span>
                <span className="block text-sm font-bold">{shipment.provider}</span>
                <span className="text-xs text-black/45">{shipment.trackingNumber}</span>
                {shipment.trackingStatus && (
                  <span className="mt-1 block text-xs text-black/35">
                    {shipment.trackingStatus}
                  </span>
                )}
              </span>
            </a>
          );
        })}
        {!shipments.length && <Empty text="Noch keine Sendung angelegt." />}
      </div>
    </section>
  );
}

function Info({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Hash;
  label: string;
  value: string;
}) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <span className="grid size-11 place-items-center rounded-2xl bg-sage text-forest">
        <Icon className="size-5" />
      </span>
      <span>
        <span className="block text-xs font-bold uppercase tracking-wider text-black/35">
          {label}
        </span>
        <span className="mt-1 block text-sm font-bold">{value}</span>
      </span>
    </div>
  );
}

function DetailLine({
  icon: Icon,
  value,
}: {
  icon: typeof Building2;
  value: string;
}) {
  return (
    <p className="flex items-center gap-3 text-black/60">
      <Icon className="size-4 text-forest" />
      <span>{value}</span>
    </p>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl bg-cream p-4 text-sm text-black/40">{text}</p>;
}
