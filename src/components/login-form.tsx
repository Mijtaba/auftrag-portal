"use client";

import { useActionState } from "react";
import { ArrowRight, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { loginAction } from "@/app/actions/auth";

export function LoginForm({ area }: { area: "customer" | "admin" }) {
  const [state, action, pending] = useActionState(loginAction, {});

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="area" value={area} />
      <label className="block">
        <span className="mb-2 block text-sm font-semibold">E-Mail-Adresse</span>
        <span className="relative block">
          <Mail className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-black/35" />
          <input
            className="input pl-11"
            name="email"
            type="email"
            autoComplete="email"
            placeholder={area === "admin" ? "admin@unternehmen.de" : "name@unternehmen.de"}
            required
          />
        </span>
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-semibold">Passwort</span>
        <span className="relative block">
          <LockKeyhole className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-black/35" />
          <input
            className="input pl-11"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Mindestens 8 Zeichen"
            required
          />
        </span>
      </label>
      {state.error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</p>
      )}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
        {area === "admin" ? "Adminbereich öffnen" : "Zum Kundenportal"}
      </button>
    </form>
  );
}
