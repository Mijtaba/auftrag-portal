"use client";

import { useActionState } from "react";
import { LoaderCircle, UserPlus } from "lucide-react";
import {
  createCustomerAction,
  type CreateCustomerState,
} from "@/app/actions/customers";

const initialState: CreateCustomerState = {};

export function CreateCustomerForm({
  returnToOrder = false,
}: {
  returnToOrder?: boolean;
}) {
  const [state, action, pending] = useActionState(
    createCustomerAction,
    initialState,
  );

  return (
    <form action={action} className="card mt-8 space-y-6 p-7 sm:p-10">
      <input
        type="hidden"
        name="returnToOrder"
        value={returnToOrder ? "true" : "false"}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Firmenname">
          <input name="companyName" className="input" required />
        </Field>
        <Field label="Kontaktperson">
          <input name="contactName" className="input" required />
        </Field>
        <Field label="E-Mail-Adresse">
          <input name="email" type="email" className="input" required />
        </Field>
        <Field label="Telefon">
          <input name="phone" type="tel" className="input" />
        </Field>
      </div>
      <Field label="Anschrift">
        <textarea name="address" className="input min-h-24 resize-y" />
      </Field>
      <Field label="Temporäres Passwort">
        <input
          name="temporaryPassword"
          type="password"
          className="input"
          minLength={12}
          autoComplete="new-password"
          required
        />
      </Field>
      <p className="text-xs leading-5 text-black/40">
        Der Kunde muss dieses Passwort nach der ersten Anmeldung ändern.
      </p>
      {state.error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button className="btn-primary" disabled={pending}>
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : (
          <UserPlus className="size-4" />
        )}
        Kunde anlegen
      </button>
    </form>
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
