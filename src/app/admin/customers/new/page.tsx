import { CreateCustomerForm } from "@/components/create-customer-form";
import { requireUser } from "@/lib/auth";

export default async function NewCustomerPage({
  searchParams,
}: {
  searchParams: Promise<{ returnToOrder?: string }>;
}) {
  await requireUser("ADMIN");
  const returnToOrder = (await searchParams).returnToOrder === "true";

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm font-bold text-orange">Neuer Datensatz</p>
      <h1 className="mt-2 font-[var(--font-manrope)] text-4xl font-extrabold">
        Kunde anlegen
      </h1>
      <p className="mt-3 text-black/50">
        Kundenprofil und Login-Konto gemeinsam erstellen.
      </p>
      <CreateCustomerForm returnToOrder={returnToOrder} />
    </div>
  );
}
