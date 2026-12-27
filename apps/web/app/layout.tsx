import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/auth-provider";
import "./globals.css";
import "./integration.css";
import "./feed-loading.css";

export const metadata: Metadata = {
  title: "UniUni | Lost & Found",
  description:
    "A student community for sharing lost and found items and helping belongings find their way home.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
