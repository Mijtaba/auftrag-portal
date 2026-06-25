import { PackageCheck } from "lucide-react";
import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-3">
      <span className="grid size-11 place-items-center rounded-2xl bg-forest text-white">
        <PackageCheck className="size-5" />
      </span>
      <span>
        <span className="block font-[var(--font-manrope)] text-lg font-extrabold tracking-tight">
          Auftrag Portal
        </span>
        <span className="block text-[10px] font-bold uppercase tracking-[0.22em] text-black/40">
          Klar. Direkt. Verbunden.
        </span>
      </span>
    </Link>
  );
}
