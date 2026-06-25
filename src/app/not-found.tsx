import Link from "next/link";
import { PackageX } from "lucide-react";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="text-center">
        <PackageX className="mx-auto size-12 text-orange" />
        <h1 className="mt-5 font-[var(--font-manrope)] text-4xl font-extrabold">Nicht gefunden</h1>
        <p className="mt-3 text-black/45">Der gewünschte Auftrag oder die Seite existiert nicht.</p>
        <Link href="/" className="btn-primary mt-7">Zur Übersicht</Link>
      </div>
    </main>
  );
}
