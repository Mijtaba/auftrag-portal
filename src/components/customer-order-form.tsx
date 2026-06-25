"use client";

import { useActionState } from "react";
import {
  Building2,
  CheckCircle2,
  FileUp,
  LoaderCircle,
  Send,
} from "lucide-react";
import {
  submitCustomerOrder,
  type CustomerOrderState,
} from "@/app/actions/customer-order";
import { SignaturePad } from "./signature-pad";

const initialState: CustomerOrderState = {};

export function CustomerOrderForm() {
  const [state, action, pending] = useActionState(
    submitCustomerOrder,
    initialState,
  );

  if (state.success) {
    return (
      <div className="card p-8 text-center sm:p-12">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="size-8" />
        </span>
        <p className="mt-6 text-sm font-bold uppercase tracking-[0.18em] text-orange">
          Erfolgreich übermittelt
        </p>
        <h2 className="mt-3 font-[var(--font-manrope)] text-3xl font-extrabold">
          Vielen Dank für Ihren Auftrag.
        </h2>
        <p className="mt-4 text-lg font-bold text-forest">{state.orderNumber}</p>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-black/50">
          {state.message}
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="card space-y-9 p-6 sm:p-10">
      <FormSection
        number="01"
        title="Unternehmen und Kontakt"
        description="An wen dürfen wir uns bei Rückfragen wenden?"
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Firmenname">
            <input name="companyName" className="input" required />
          </Field>
          <Field label="Kontaktperson">
            <input name="contactPerson" className="input" required />
          </Field>
          <Field label="E-Mail-Adresse">
            <input name="email" type="email" className="input" required />
          </Field>
          <Field label="Telefon">
            <input name="phone" type="tel" className="input" required />
          </Field>
          <div className="md:col-span-2">
            <Field label="Anschrift">
              <textarea
                name="address"
                className="input min-h-24 resize-y"
                placeholder="Straße, Hausnummer, PLZ und Ort"
                required
              />
            </Field>
          </div>
        </div>
      </FormSection>

      <FormSection
        number="02"
        title="Auftragsdetails"
        description="Beschreiben Sie, was wir für Sie umsetzen dürfen."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Produktart">
            <select name="productType" className="input" required defaultValue="">
              <option value="" disabled>Produktart auswählen</option>
              <option value="Printprodukt">Printprodukt</option>
              <option value="Werbetechnik">Werbetechnik</option>
              <option value="Textildruck">Textildruck</option>
              <option value="Verpackung">Verpackung</option>
              <option value="Individuelle Anfertigung">Individuelle Anfertigung</option>
              <option value="Sonstiges">Sonstiges</option>
            </select>
          </Field>
          <Field label="Menge">
            <input name="quantity" type="number" min="1" step="1" className="input" required />
          </Field>
          <Field label="Wunschtermin">
            <input name="deadline" type="date" className="input" required />
          </Field>
          <div className="md:col-span-2">
            <Field label="Beschreibung">
              <textarea
                name="description"
                className="input min-h-36 resize-y"
                placeholder="Format, Material, Farben, Ausführung und weitere Wünsche"
                required
              />
            </Field>
          </div>
        </div>
      </FormSection>

      <FormSection
        number="03"
        title="Dateien"
        description="Laden Sie Entwürfe, Logos oder Referenzen hoch."
      >
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border border-dashed border-forest/25 bg-sage/25 px-6 py-9 text-center transition hover:bg-sage/45">
          <FileUp className="size-7 text-forest" />
          <span className="mt-3 text-sm font-bold">Dateien auswählen</span>
          <span className="mt-1 text-xs text-black/40">
            Maximal 8 Dateien, je 15 MB und insgesamt 40 MB
          </span>
          <input name="files" type="file" multiple className="sr-only" />
        </label>
      </FormSection>

      <FormSection
        number="04"
        title="Bestätigung"
        description="Bitte prüfen und unterschreiben Sie Ihre Anfrage."
      >
        <Field label="Unterschrift">
          <SignaturePad />
        </Field>
        <label className="mt-5 flex items-start gap-3 rounded-2xl bg-cream p-4">
          <input
            name="termsAccepted"
            type="checkbox"
            required
            className="mt-0.5 size-4 accent-forest"
          />
          <span className="text-sm leading-6 text-black/60">
            Ich bestätige die Richtigkeit meiner Angaben und akzeptiere die
            Geschäfts- und Datenschutzbedingungen.
          </span>
        </label>
      </FormSection>

      {state.error && (
        <p className="rounded-2xl bg-red-50 px-5 py-4 text-sm font-medium text-red-700">
          {state.error}
        </p>
      )}

      <button className="btn-primary w-full py-4" disabled={pending}>
        {pending ? (
          <LoaderCircle className="size-5 animate-spin" />
        ) : (
          <Send className="size-5" />
        )}
        {pending ? "Auftrag wird verarbeitet …" : "Auftrag verbindlich übermitteln"}
      </button>
    </form>
  );
}

function FormSection({
  number,
  title,
  description,
  children,
}: {
  number: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-6 flex items-start gap-4 border-b border-black/5 pb-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-forest text-xs font-extrabold text-white">
          {number}
        </span>
        <div>
          <h2 className="font-[var(--font-manrope)] text-xl font-extrabold">{title}</h2>
          <p className="mt-1 text-sm text-black/40">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold">{label}</span>
      {children}
    </label>
  );
}
