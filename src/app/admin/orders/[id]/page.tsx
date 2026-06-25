import { notFound } from "next/navigation";
import { AdminOrderDetail } from "@/components/admin-order-detail";
import { db } from "@/lib/db";
import { listOrderFiles } from "@/lib/nextcloud";
import { requireRoles } from "@/lib/auth";
import { orderScope } from "@/lib/permissions";

export default async function AdminOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireRoles(["ADMIN", "EMPLOYEE"]);
  const [order, employees] = await Promise.all([
    db.order.findFirst({
    where: { id: (await params).id, ...orderScope(user) },
    include: {
      customer: { include: { user: true } },
      timeline: {
        include: { createdBy: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
      files: { orderBy: { createdAt: "desc" } },
      shipments: { orderBy: { createdAt: "desc" } },
      messages: {
        include: { sender: { select: { name: true, role: true } } },
        orderBy: { createdAt: "asc" },
      },
      designDecisions: {
        include: {
          user: { select: { name: true } },
          designFile: { select: { fileName: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
    }),
    user.role === "ADMIN"
      ? db.user.findMany({
          where: { role: "EMPLOYEE" },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  if (!order) notFound();
  const internalNotes =
    user.role === "ADMIN"
      ? await db.orderInternalNote.findMany({
          where: { orderId: order.id },
          include: { author: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        })
      : [];
  const cloudResult = await listOrderFiles(order.orderNumber)
    .then((files) => ({ files, error: undefined }))
    .catch((error) => {
      console.error("Could not list Nextcloud order files.", error);
      return { files: [], error: "NEXTCLOUD_UNAVAILABLE" };
    });

  return (
    <AdminOrderDetail
      order={{ ...order, internalNotes }}
      role={user.role === "ADMIN" ? "admin" : "employee"}
      nextcloudFiles={cloudResult.files}
      nextcloudError={cloudResult.error}
      employees={employees}
    />
  );
}
