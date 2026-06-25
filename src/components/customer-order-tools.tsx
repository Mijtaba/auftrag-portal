import type { OrderStatus } from "@prisma/client";
import { Download, Eye, FileCheck2 } from "lucide-react";
import {
  approveDesignAction,
  requestDesignChangesAction,
  sendOrderMessageAction,
  uploadCustomerOrderFileAction,
} from "@/app/actions/orders";

type DesignFile = {
  id: string;
  fileName: string;
  shareLink: string | null;
};

export function CustomerOrderTools({
  orderId,
  status,
  designFile,
}: {
  orderId: string;
  status: OrderStatus;
  designFile?: DesignFile;
}) {
  return (
    <>
      {status === "DESIGN_REVIEW" && designFile && (
        <section className="overflow-hidden rounded-3xl bg-forest text-white shadow-card">
          <div className="p-6">
            <div className="flex items-center gap-3">
              <FileCheck2 className="size-5 text-sage" />
              <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
                Designfreigabe
              </h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-white/65">
              Prüfen Sie {designFile.fileName} sorgfältig vor Ihrer Entscheidung.
            </p>
            {designFile.shareLink && (
              <div className="mt-5 flex gap-3">
                <a
                  href={designFile.shareLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-bold hover:bg-white/20"
                >
                  <Eye className="size-4" />
                  Vorschau
                </a>
                <a
                  href={designFile.shareLink}
                  download
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-bold hover:bg-white/20"
                >
                  <Download className="size-4" />
                  Download
                </a>
              </div>
            )}
          </div>

          {designFile.shareLink && (
            <iframe
              src={designFile.shareLink}
              title={`Vorschau ${designFile.fileName}`}
              className="h-96 w-full bg-white"
            />
          )}

          <div className="space-y-4 bg-black/10 p-6">
            <form action={approveDesignAction}>
              <input type="hidden" name="orderId" value={orderId} />
              <input type="hidden" name="designFileId" value={designFile.id} />
              <button className="w-full rounded-xl bg-white px-5 py-3 text-sm font-bold text-forest">
                Freigeben
              </button>
            </form>

            <form action={requestDesignChangesAction} className="space-y-3">
              <input type="hidden" name="orderId" value={orderId} />
              <input type="hidden" name="designFileId" value={designFile.id} />
              <textarea
                name="message"
                className="input min-h-24 text-ink"
                placeholder="Welche Änderungen sind nötig?"
                required
              />
              <button className="w-full rounded-xl border border-white/25 px-5 py-3 text-sm font-bold hover:bg-white/10">
                Änderungen nötig
              </button>
            </form>
          </div>
        </section>
      )}

      <section className="card p-6">
        <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
          Datei hochladen
        </h2>
        <form action={uploadCustomerOrderFileAction} className="mt-5 space-y-4">
          <input type="hidden" name="orderId" value={orderId} />
          <input
            name="file"
            type="file"
            className="input file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-bold"
            required
          />
          <button className="btn-secondary w-full">Datei hochladen</button>
        </form>
      </section>

      <section className="card p-6">
        <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
          Nachricht senden
        </h2>
        <form action={sendOrderMessageAction} className="mt-5 space-y-4">
          <input type="hidden" name="orderId" value={orderId} />
          <textarea
            name="message"
            className="input min-h-24"
            placeholder="Ihre Nachricht an unser Team"
            required
          />
          <button className="btn-primary w-full">Nachricht senden</button>
        </form>
      </section>
    </>
  );
}
