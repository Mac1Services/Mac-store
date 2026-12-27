
import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "./cart-context";
import SplashScreen from "./splash-screen";

export const metadata: Metadata = {
  title: "1688FFR STORE | Online Shopping in Ghana",
  description:
    "Welcome to 1688FFR STORE Ghana. Shop quality and affordable products online. Shop Smart. Shop Easy. Everything You Need, One Store.",
  verification: {
    google: "8Id9gHwi8qGPoSKK41F9i9a0wn5cJif1R3xfmRYYmpM",
  },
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
