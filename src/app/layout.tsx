import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Auftrag Portal",
    template: "%s | Auftrag Portal",
  },
  description: "Kundenportal für Aufträge, Dokumente und Lieferstatus.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
