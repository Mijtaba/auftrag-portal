import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const user = await getSession();
  redirect(user ? (user.role === "CUSTOMER" ? "/portal" : "/admin") : "/login");
}
