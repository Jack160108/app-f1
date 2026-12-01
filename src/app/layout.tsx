import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pitwall",
  description: "Risultati e classifiche della Formula 1",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="it" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
