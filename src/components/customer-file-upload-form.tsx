"use client";

import { useActionState } from "react";
import { LoaderCircle, Upload } from "lucide-react";
import { uploadCustomerOrderFileAction } from "@/app/actions/orders";

export function CustomerFileUploadForm({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState(
    uploadCustomerOrderFileAction,
    {},
  );

  return (
    <form action={action} className="mt-5 space-y-4">
      <input type="hidden" name="orderId" value={orderId} />
      <input
        name="file"
        type="file"
        className="input file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-bold"
        required
      />
      {state.error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {state.success}
        </p>
      )}
      <button className="btn-secondary w-full" disabled={pending}>
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : (
          <Upload className="size-4" />
        )}
        {pending ? "Wird hochgeladen …" : "Datei hochladen"}
      </button>
    </form>
  );
}
