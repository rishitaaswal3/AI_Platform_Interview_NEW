import { Toaster } from "sonner";
import type { Metadata } from "next";
import LoadingScreen from "@/components/LoadingScreen";

import "./globals.css";

export const metadata: Metadata = {
  title: "NextHire",
  description: "An AI-powered platform for preparing for mock interviews",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans antialiased pattern" suppressHydrationWarning>
        <LoadingScreen />
        {children}
        <Toaster />
      </body>
    </html>
  );
}