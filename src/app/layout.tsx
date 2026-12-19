import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Froid-Pass — Brévane 2.0",
  description:
    "Le client devient le capteur : relevé HACCP 10s, prévention pannes, brief technicien et Froid-as-a-Service.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Froid-Pass",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1F3A3D",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
