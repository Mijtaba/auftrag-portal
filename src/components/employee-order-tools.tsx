import {
  addEmployeeTimelineAction,
  uploadAdminOrderFileAction,
} from "@/app/actions/orders";

export function EmployeeOrderTools({ orderId }: { orderId: string }) {
  return (
    <>
      <section className="card p-6">
        <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
          Verlauf aktualisieren
        </h2>
        <form action={addEmployeeTimelineAction} className="mt-5 space-y-4">
          <input type="hidden" name="orderId" value={orderId} />
          <textarea
            name="message"
            className="input min-h-24"
            placeholder="Arbeitsfortschritt dokumentieren"
            required
          />
          <button className="btn-primary w-full">Timeline ergänzen</button>
        </form>
      </section>

      <section className="card p-6">
        <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">
          Datei hochladen
        </h2>
        <form action={uploadAdminOrderFileAction} className="mt-5 space-y-4">
          <input type="hidden" name="orderId" value={orderId} />
          <select name="folder" className="input">
            <option value="03_Uploads">03_Uploads</option>
            <option value="06_Druckdaten">06_Druckdaten</option>
            <option value="08_Versand">08_Versand</option>
          </select>
          <input name="file" type="file" className="input" required />
          <button className="btn-secondary w-full">Datei hochladen</button>
        </form>
      </section>
    </>
  );
}
