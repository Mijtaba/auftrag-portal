import { Bell, LayoutDashboard, LogOut, Package, Settings, Users } from "lucide-react";
import Link from "next/link";
import type { SessionUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import { Logo } from "./logo";

export function PortalShell({
  user,
  admin = false,
  children,
}: {
  user: SessionUser;
  admin?: boolean;
  children: React.ReactNode;
}) {
  const root = admin ? "/admin" : "/portal";
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="hidden border-r border-black/5 bg-white/70 p-6 backdrop-blur lg:flex lg:flex-col">
        <Logo href={root} />
        <nav className="mt-12 space-y-2">
          <Link href={root} className="flex items-center gap-3 rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-white">
            <LayoutDashboard className="size-4" /> Übersicht
          </Link>
          <Link href={`${root}/orders`} className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-black/55 hover:bg-sage/50 hover:text-forest">
            <Package className="size-4" /> Aufträge
          </Link>
          {admin && user.role === "ADMIN" && (
            <Link href="/admin/customers" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-black/55 hover:bg-sage/50 hover:text-forest">
              <Users className="size-4" /> Kunden
            </Link>
          )}
          <Link href={`${root}/settings`} className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-black/55 hover:bg-sage/50 hover:text-forest">
            <Settings className="size-4" /> Einstellungen
          </Link>
        </nav>
        <div className="mt-auto rounded-2xl bg-sage/60 p-4">
          <p className="text-sm font-bold">{user.name}</p>
          <p className="mt-1 truncate text-xs text-black/45">{user.email}</p>
          <form action={logoutAction}>
            <button className="mt-4 flex items-center gap-2 text-xs font-bold text-forest">
              <LogOut className="size-3.5" /> Abmelden
            </button>
          </form>
        </div>
      </aside>
      <div>
        <header className="flex h-20 items-center justify-between border-b border-black/5 bg-white/50 px-5 backdrop-blur sm:px-10">
          <div className="lg:hidden"><Logo href={root} /></div>
          <p className="hidden text-sm text-black/45 lg:block">
            {admin
              ? user.role === "EMPLOYEE"
                ? "Mitarbeiterbereich"
                : "Verwaltungsbereich"
              : "Kundenbereich"}
          </p>
          <div className="flex items-center gap-3">
            <button className="grid size-10 place-items-center rounded-full border border-black/10 bg-white">
              <Bell className="size-4" />
            </button>
            <div className="grid size-10 place-items-center rounded-full bg-orange font-bold text-white">
              {user.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}
            </div>
          </div>
        </header>
        <main className="p-5 sm:p-10">{children}</main>
      </div>
    </div>
  );
}
