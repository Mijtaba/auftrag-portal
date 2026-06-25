import { notFound } from "next/navigation";
import { AdminOrderDetail } from "@/components/admin-order-detail";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { listOrderFiles } from "@/lib/nextcloud";

export default async function CustomerOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser("CUSTOMER");
  const order = await db.order.findFirst({
    where: {
      id: (await params).id,
      customer: { userId: user.id },
    },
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
  });

  if (!order) notFound();
  const cloudResult = await listOrderFiles(order.orderNumber)
    .then((files) => ({ files, error: undefined }))
    .catch((error) => {
      console.error("Could not list Nextcloud order files.", error);
      return { files: [], error: "NEXTCLOUD_UNAVAILABLE" };
    });

  return (
    <AdminOrderDetail
      order={{ ...order, internalNotes: [] }}
      role="customer"
      nextcloudFiles={cloudResult.files}
      nextcloudError={cloudResult.error}
    />
  );
}
