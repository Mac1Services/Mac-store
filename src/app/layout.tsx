
import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "./cart-context";

export const metadata: Metadata = {
  title: "MAC STORE",
  description: "Everything You Need, One Store.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <CartProvider>
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
