import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
});

export const metadata: Metadata = {
  title: "Lo importante · Correos del conjunto",
  description: "Avisos de los correos importantes del conjunto residencial",
  applicationName: "Correos del conjunto",
  appleWebApp: {
    capable: true,
    title: "Conjunto",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/icon.png",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e9eef4" },
    { media: "(prefers-color-scheme: dark)", color: "#0f151e" },
  ],
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${jakarta.variable} h-full`}>
      <body className={`${jakarta.className} min-h-full flex flex-col antialiased`}>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
