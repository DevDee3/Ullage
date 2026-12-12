import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource/rubik-mono-one/400";
import "@fontsource/space-grotesk/500";
import "@fontsource/space-grotesk/700";
import "./globals.css";
import { Signs } from "@/components/Signs";
import { TankProvider } from "@/components/TankProvider";

export const metadata: Metadata = { title: "Ullage", description: "A gas sponsor you are invited to drain." };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <TankProvider>
          <Signs />
          <main>{children}</main>
        </TankProvider>
      </body>
    </html>
  );
}
