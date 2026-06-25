import type { TimelineType } from "@prisma/client";
import {
  CircleCheckBig,
  FileCheck2,
  FileSignature,
  FileUp,
  MessageSquare,
  PackageCheck,
  Palette,
  PenTool,
  RefreshCw,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { formatDateTime } from "@/lib/utils";

export type TimelineItem = {
  id: string;
  type: TimelineType;
  message: string;
  createdAt: Date | string;
  createdBy?: { name: string } | null;
};

const timelinePresentation: Record<
  TimelineType,
  { label: string; icon: LucideIcon; style: string }
> = {
  ORDER_CREATED: {
    label: "Auftrag erstellt",
    icon: PackageCheck,
    style: "bg-forest text-white",
  },
  CONTRACT_SIGNED: {
    label: "Vertrag unterschrieben",
    icon: FileSignature,
    style: "bg-indigo-600 text-white",
  },
  FILE_UPLOADED: {
    label: "Datei hochgeladen",
    icon: FileUp,
    style: "bg-slate-700 text-white",
  },
  STATUS_CHANGED: {
    label: "Status geändert",
    icon: RefreshCw,
    style: "bg-orange text-white",
  },
  DESIGN_UPLOADED: {
    label: "Design hochgeladen",
    icon: Palette,
    style: "bg-violet-600 text-white",
  },
  DESIGN_APPROVED: {
    label: "Design freigegeben",
    icon: FileCheck2,
    style: "bg-emerald-600 text-white",
  },
  MESSAGE: {
    label: "Nachricht",
    icon: MessageSquare,
    style: "bg-blue-600 text-white",
  },
  SHIPMENT_CREATED: {
    label: "Sendung angelegt",
    icon: Truck,
    style: "bg-cyan-700 text-white",
  },
  TRACKING_UPDATE: {
    label: "Tracking aktualisiert",
    icon: PenTool,
    style: "bg-cyan-500 text-white",
  },
  DELIVERED: {
    label: "Geliefert",
    icon: CircleCheckBig,
    style: "bg-green-700 text-white",
  },
};

export function Timeline({
  items,
  emptyText = "Noch keine Aktivitäten vorhanden.",
}: {
  items: TimelineItem[];
  emptyText?: string;
}) {
  if (!items.length) {
    return <p className="rounded-2xl bg-cream p-5 text-sm text-black/40">{emptyText}</p>;
  }

  return (
    <ol>
      {items.map((item, index) => {
        const presentation = timelinePresentation[item.type];
        const Icon = presentation.icon;
        return (
          <li
            key={item.id}
            className="relative grid grid-cols-[40px_1fr] gap-4 pb-8 last:pb-0"
          >
            {index < items.length - 1 && (
              <span className="absolute left-[19px] top-10 h-full w-px bg-sage" />
            )}
            <span
              className={`relative z-10 grid size-10 place-items-center rounded-full ${presentation.style}`}
            >
              <Icon className="size-4" />
            </span>
            <div className="pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold">{presentation.label}</p>
                <time className="text-xs text-black/40">
                  {formatDateTime(item.createdAt)}
                </time>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-black/55">
                {item.message}
              </p>
              {item.createdBy && (
                <p className="mt-2 text-xs font-semibold text-black/30">
                  {item.createdBy.name}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// Backwards-compatible semantic alias for order screens.
export function OrderTimeline({ events }: { events: TimelineItem[] }) {
  return <Timeline items={events} />;
}
