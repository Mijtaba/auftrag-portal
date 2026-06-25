import { OrderStatus } from "@prisma/client";
import {
  addInternalNoteAction,
  addOrderEventAction,
  assignEmployeeAction,
  sendOrderMessageAction,
  uploadAdminOrderFileAction,
  uploadDesignPdfAction,
} from "@/app/actions/orders";
import { createShipmentAction } from "@/app/actions/shipments";
import { statusLabels } from "@/lib/utils";

const folders = [
  "01_Vertrag",
  "02_Kundendaten",
  "03_Uploads",
  "05_Freigabe",
  "06_Druckdaten",
  "07_Rechnung",
  "08_Versand",
] as const;

export function AdminOrderTools({
  orderId,
  currentStatus,
  assignedEmployeeId,
  employees = [],
}: {
  orderId: string;
  currentStatus: OrderStatus;
  assignedEmployeeId?: string | null;
  employees?: { id: string; name: string }[];
}) {
  return (
    <>
      <section className="card p-6">
        <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
          Mitarbeiter zuweisen
        </h2>
        <form action={assignEmployeeAction} className="mt-5 space-y-4">
          <input type="hidden" name="orderId" value={orderId} />
          <select
            name="employeeId"
            className="input"
            defaultValue={assignedEmployeeId ?? ""}
          >
            <option value="">Nicht zugewiesen</option>
            {employees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.name}
              </option>
            ))}
          </select>
          <button className="btn-secondary w-full">Zuweisung speichern</button>
        </form>
      </section>

      <section className="card p-6">
        <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
          Status & Verlauf
        </h2>
        <form action={addOrderEventAction} className="mt-5 space-y-4">
          <input type="hidden" name="orderId" value={orderId} />
          <select name="status" defaultValue={currentStatus} className="input">
            {Object.values(OrderStatus).map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>
          <input
            name="title"
            className="input"
            placeholder="Titel der Aktualisierung"
            required
          />
          <textarea
            name="message"
            className="input min-h-24"
            placeholder="Nachricht für den Verlauf"
          />
          <p className="text-xs text-black/40">
            Die passende E-Mail wird automatisch anhand des Timeline-Ereignisses versendet.
          </p>
          <button className="btn-primary w-full">Aktualisierung speichern</button>
        </form>
      </section>

      <section className="card p-6">
        <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
          Sendung anlegen
        </h2>
        <p className="mt-1 text-xs text-black/40">
          Der Auftrag wird automatisch als versendet markiert und der Kunde per E-Mail informiert.
        </p>
        <form action={createShipmentAction} className="mt-5 space-y-4">
          <input type="hidden" name="orderId" value={orderId} />
          <select name="provider" className="input" required defaultValue="">
            <option value="" disabled>
              Paketdienst auswählen
            </option>
            <option value="DHL">DHL</option>
            <option value="UPS">UPS</option>
          </select>
          <input
            name="trackingNumber"
            className="input"
            placeholder="Trackingnummer"
            required
          />
          <button className="btn-primary w-full">Sendung speichern</button>
        </form>
      </section>

      <section className="card p-6">
        <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
          Design-PDF bereitstellen
        </h2>
        <p className="mt-1 text-xs text-black/40">
          Wird automatisch als 04_Design/design-vN.pdf gespeichert.
        </p>
        <form action={uploadDesignPdfAction} className="mt-5 space-y-4">
          <input type="hidden" name="orderId" value={orderId} />
          <input
            name="file"
            type="file"
            accept="application/pdf"
            className="input file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-bold"
            required
          />
          <button className="btn-primary w-full">
            Design hochladen & Freigabe starten
          </button>
        </form>
      </section>

      <section className="card p-6">
        <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
          Datei hochladen
        </h2>
        <form action={uploadAdminOrderFileAction} className="mt-5 space-y-4">
          <input type="hidden" name="orderId" value={orderId} />
          <select name="folder" className="input">
            {folders.map((folder) => (
              <option key={folder} value={folder}>
                {folder}
              </option>
            ))}
          </select>
          <input
            name="file"
            type="file"
            className="input file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-bold"
            required
          />
          <button className="btn-secondary w-full">In Nextcloud hochladen</button>
        </form>
      </section>

      <section className="card p-6">
        <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
          Interne Notiz
        </h2>
        <p className="mt-1 text-xs text-black/40">
          Nur für Administratoren sichtbar.
        </p>
        <form action={addInternalNoteAction} className="mt-5 space-y-4">
          <input type="hidden" name="orderId" value={orderId} />
          <textarea
            name="message"
            className="input min-h-24"
            placeholder="Interne Notiz hinzufügen"
            required
          />
          <button className="btn-secondary w-full">Notiz speichern</button>
        </form>
      </section>

      <section className="card p-6">
        <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
          Nachricht an Kunden
        </h2>
        <form action={sendOrderMessageAction} className="mt-5 space-y-4">
          <input type="hidden" name="orderId" value={orderId} />
          <textarea
            name="message"
            className="input min-h-24"
            placeholder="Nachricht schreiben"
            required
          />
          <button className="btn-primary w-full">Nachricht & E-Mail senden</button>
        </form>
      </section>
    </>
  );
}
