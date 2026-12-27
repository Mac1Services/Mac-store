
import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "./cart-context";
import SplashScreen from "./splash-screen";

export const metadata: Metadata = {
  title: "MAC STORE",
  description: "Shop Smart. Shop Easy. Everything You Need, One Store.",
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
          <SplashScreen />
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
