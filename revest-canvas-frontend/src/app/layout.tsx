import type { Metadata } from "next";
import "./globals.css";
import HeroUIProvider from "./HeroUIProvider";

export const metadata: Metadata = {
  title: "Revest Canvas",
  description: "Page builder with craft.js",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans">
        <HeroUIProvider>
          {children}
        </HeroUIProvider>
      </body>
    </html>
  );
}
