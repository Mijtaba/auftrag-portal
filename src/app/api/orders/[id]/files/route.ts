import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { downloadFile, NextcloudError } from "@/lib/nextcloud";
import { orderScope } from "@/lib/permissions";

export const dynamic = "force-dynamic";

function safeFileName(value: string) {
  return value.replace(/[\r\n"]/g, "_");
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSession();
  if (!user) {
    return Response.json({ error: "Nicht angemeldet." }, { status: 401 });
  }

  const order = await db.order.findFirst({
    where: { id: (await params).id, ...orderScope(user) },
    select: { id: true, nextcloudPath: true },
  });
  if (!order) {
    return Response.json({ error: "Datei nicht gefunden." }, { status: 404 });
  }

  const requestedPath = request.nextUrl.searchParams.get("path");
  if (!requestedPath) {
    return Response.json({ error: "Dateipfad fehlt." }, { status: 400 });
  }

  const databaseFile = await db.orderFile.findFirst({
    where: { orderId: order.id, nextcloudPath: requestedPath },
    select: { id: true },
  });
  const belongsToOrder =
    Boolean(databaseFile) ||
    Boolean(
      order.nextcloudPath &&
        requestedPath.startsWith(`${order.nextcloudPath.replace(/\/+$/, "")}/`),
    );

  if (!belongsToOrder) {
    return Response.json({ error: "Zugriff verweigert." }, { status: 403 });
  }

  try {
    const downloaded = await downloadFile(requestedPath);
    const disposition =
      request.nextUrl.searchParams.get("download") === "1"
        ? "attachment"
        : "inline";

    return new Response(downloaded.contents, {
      headers: {
        "Content-Type": downloaded.file.mimeType || "application/octet-stream",
        "Content-Length": String(downloaded.contents.byteLength),
        "Content-Disposition": `${disposition}; filename="${safeFileName(downloaded.file.name)}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Nextcloud file download failed", error);
    const status =
      error instanceof NextcloudError && error.status === 404 ? 404 : 502;
    return Response.json(
      { error: "Die Datei konnte nicht aus Nextcloud geladen werden." },
      { status },
    );
  }
}
