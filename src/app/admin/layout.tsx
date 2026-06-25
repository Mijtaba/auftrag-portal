import { requireRoles } from "@/lib/auth";
import { PortalShell } from "@/components/portal-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRoles(["ADMIN", "EMPLOYEE"]);
  return <PortalShell user={user} admin>{children}</PortalShell>;
}
