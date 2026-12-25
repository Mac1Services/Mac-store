
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
type Product = {
  id: number;
  name: string;
  price: number;
  category: string | null;
  image_url: string | null;
};

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function loadProducts() {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, price, category, image_url")
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (!error && data) {
        setProducts(data);
      }
    }

    loadProducts();
  }, []);

  const filteredProducts = products.filter((product) =>
    `${product.name} ${product.category || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-black px-6 py-5 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <h1 className="text-2xl font-extrabold">
            MAC <span className="text-orange-500">STORE</span>
          </h1>

          <Link
            href="/cart"
            className="rounded-lg bg-orange-500 px-4 py-2 font-bold"
          >
            My Cart
          </Link>
        </div>
      </header>

      <section className="bg-black px-6 py-16 text-center text-white">
        <h2 className="text-4xl font-extrabold sm:text-5xl">
          Everything You Need,
          <span className="block text-orange-500">One Store.</span>
        </h2>

        <p className="mt-4 text-gray-300">
          Shop your favourite products at great prices.
        </p>

        <Link
          href="/products"
          className="mt-7 inline-block rounded-lg bg-orange-500 px-8 py-3 font-bold text-white"
        >
          Shop Now
        </Link>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <h2 className="text-2xl font-bold text-black">
            Latest Products
          </h2>

          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border bg-white p-3 text-black sm:max-w-xs"
          />
        </div>

        {filteredProducts.length === 0 ? (
          <p className="py-10 text-center text-gray-500">
            No products found.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="overflow-hidden rounded-xl bg-white shadow"
              >
                <div className="flex h-48 items-center justify-center bg-gray-100">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-5xl">🛍️</span>
                  )}
                </div>

                <div className="p-4">
                  <p className="text-sm text-gray-500">
                    {product.category || "General"}
                  </p>

                  <h3 className="mt-1 font-bold text-black">
                    {product.name}
                  </h3>

                  <p className="my-3 text-xl font-bold text-orange-600">
                    GH₵{Number(product.price).toLocaleString()}
                  </p>

                  <Link
                    href="/products"
                    className="block rounded-lg bg-black py-3 text-center font-bold text-white hover:bg-orange-500"
                  >
                    View Products
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-10 text-center">
          <Link
            href="/products"
            className="inline-block rounded-lg bg-orange-500 px-8 py-3 font-bold text-white"
          >
            View All Products
          </Link>
        </div>
      </section>

      <footer className="bg-black px-6 py-8 text-center text-gray-300">
        <p className="font-bold text-white">
          MAC <span className="text-orange-500">STORE</span>
        </p>
        <p className="mt-2 text-sm">
          Everything You Need, One Store.
        </p>
        <p className="mt-4 text-xs">
          © {new Date().getFullYear()} MAC STORE. All rights reserved.
        </p>
      </footer>
    </main>
  );
}
