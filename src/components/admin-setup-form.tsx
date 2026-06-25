"use client";

import { useActionState } from "react";
import { LoaderCircle, ShieldCheck } from "lucide-react";
import {
  createFirstAdminAction,
  type AdminSetupState,
} from "@/app/actions/auth";

const initialState: AdminSetupState = {};

export function AdminSetupForm() {
  const [state, action, pending] = useActionState(
    createFirstAdminAction,
    initialState,
  );

  return (
    <form action={action} className="mt-8 space-y-5">
      <label className="block">
        <span className="mb-2 block text-sm font-bold">Name</span>
        <input name="name" className="input" autoComplete="name" required />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-bold">E-Mail-Adresse</span>
        <input
          name="email"
          type="email"
          className="input"
          autoComplete="email"
          required
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-bold">Passwort</span>
        <input
          name="password"
          type="password"
          className="input"
          autoComplete="new-password"
          minLength={12}
          required
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-bold">Passwort bestätigen</span>
        <input
          name="confirmation"
          type="password"
          className="input"
          autoComplete="new-password"
          minLength={12}
          required
        />
      </label>
      {state.error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : (
          <ShieldCheck className="size-4" />
        )}
        Erstes Administratorkonto erstellen
      </button>
    </form>
  );
}
