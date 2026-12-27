
"use client";

import { useEffect, useState } from "react";

export default function SplashScreen() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex min-h-screen flex-col items-center justify-center bg-black text-white">
      <div className="text-center">
        <h1 className="text-5xl font-extrabold tracking-wide">
          1688FFR <span className="text-orange-500">STORE</span>
        </h1>

        <p className="mt-4 text-lg font-semibold tracking-widest text-gray-200">
          SHOP SMART. SHOP EASY.
        </p>

        <div className="mt-10 flex justify-center">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-gray-600 border-t-orange-500" />
        </div>

        <p className="mt-5 text-sm text-gray-400">
          Preparing your shopping experience...
        </p>
      </div>
    </div>
  );
}
