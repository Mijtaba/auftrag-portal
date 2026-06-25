"use client";

import { useActionState } from "react";
import { KeyRound, LoaderCircle } from "lucide-react";
import {
  changePasswordAction,
  type ChangePasswordState,
} from "@/app/actions/auth";

const initialState: ChangePasswordState = {};

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(
    changePasswordAction,
    initialState,
  );

  return (
    <form action={action} className="mt-8 space-y-5">
      <label className="block">
        <span className="mb-2 block text-sm font-bold">Neues Passwort</span>
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          className="input"
          minLength={12}
          required
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-bold">Passwort bestätigen</span>
        <input
          name="confirmation"
          type="password"
          autoComplete="new-password"
          className="input"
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
          <KeyRound className="size-4" />
        )}
        Passwort speichern
      </button>
    </form>
  );
}
