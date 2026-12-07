import type { Metadata, Viewport } from "next";
import "./globals.css";
import { FitnessProvider } from "@/providers/fitness-provider";
import { AppShell } from "@/components/layout/app-shell";

export const metadata: Metadata = {
  title: "MyOwnFitness — Personal Body Recomposition Workspace",
  description:
    "Private personal fitness, body recomposition, nutrition, workout, and skin health tracking application.",
};

export const viewport: Viewport = {
  themeColor: "#0b0c0e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body>
        <FitnessProvider>
          <AppShell>{children}</AppShell>
        </FitnessProvider>
      </body>
    </html>
  );
}
