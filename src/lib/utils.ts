import { OrderStatus } from "@prisma/client";

export const statusLabels: Record<OrderStatus, string> = {
  NEW: "Neu",
  SIGNED: "Unterschrieben",
  IN_PROGRESS: "In Bearbeitung",
  DESIGN_REVIEW: "Wartet auf Freigabe",
  APPROVED: "Freigegeben",
  PRINTING: "Im Druck",
  SHIPPED: "Versendet",
  DELIVERED: "Geliefert",
  CANCELLED: "Storniert",
};

export const statusStyles: Record<OrderStatus, string> = {
  NEW: "bg-blue-100 text-blue-800",
  SIGNED: "bg-indigo-100 text-indigo-800",
  IN_PROGRESS: "bg-orange/10 text-orange",
  DESIGN_REVIEW: "bg-amber-100 text-amber-800",
  APPROVED: "bg-emerald-100 text-emerald-800",
  PRINTING: "bg-violet-100 text-violet-800",
  SHIPPED: "bg-cyan-100 text-cyan-800",
  DELIVERED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
};

export function formatDate(date: Date | string | null | undefined) {
  if (!date) return "–";
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
}

export function formatDateTime(date: Date | string) {
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export function formatPrice(value: { toString(): string } | null | undefined) {
  if (!value) return "Noch nicht kalkuliert";
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(Number(value.toString()));
}

export function trackingUrl(provider: string | null, trackingNumber: string) {
  const encoded = encodeURIComponent(trackingNumber);
  if (provider === "DHL") {
    return `https://www.dhl.de/de/privatkunden/dhl-sendungsverfolgung.html?piececode=${encoded}`;
  }
  if (provider === "UPS") {
    return `https://www.ups.com/track?tracknum=${encoded}`;
  }
  return null;
}
