import { redirect } from "next/navigation";
import { ChangePasswordForm } from "@/components/change-password-form";
import { Logo } from "@/components/logo";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function ChangePasswordPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const user = await db.user.findUnique({
    where: { id: session.id },
    select: { mustChangePassword: true, role: true },
  });
  if (!user) redirect("/login");
  if (!user.mustChangePassword) {
    redirect(user.role === "CUSTOMER" ? "/portal" : "/admin");
  }

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <section className="card w-full max-w-md p-8 sm:p-10">
        <Logo />
        <p className="mt-10 text-xs font-bold uppercase tracking-[0.18em] text-orange">
          Sicherheit
        </p>
        <h1 className="mt-3 font-[var(--font-manrope)] text-3xl font-extrabold">
          Neues Passwort festlegen
        </h1>
        <p className="mt-3 text-sm leading-6 text-black/50">
          Verwenden Sie mindestens zwölf Zeichen sowie Groß- und Kleinbuchstaben
          und eine Zahl.
        </p>
        <ChangePasswordForm />
      </section>
    </main>
  );
}
