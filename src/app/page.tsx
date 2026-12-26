
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useCart } from "./cart-context";

type Product = {
  id: number;
  name: string;
  price: number;
  delivery_fee: number;
  category: string | null;
  image_url: string | null;
  stock: number;
};

const categories = [
  "Phones & Electronics",
  "Fashion & Clothing",
  "Shoes & Bags",
  "Home & Appliances",
  "Beauty & Cosmetics",
  "Accessories",
];

export default function Home() {
  const { addToCart, items } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);

  const cartCount = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  useEffect(() => {
    async function loadProducts() {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, price, delivery_fee, category, image_url, stock")
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Product loading error:", error.message);
      } else {
        const formattedProducts: Product[] = (data || []).map(
          (product) => ({
            ...product,
            price: Number(product.price),
            delivery_fee: Number(product.delivery_fee ?? 0),
            stock: product.stock ?? 0,
          })
        );

        setProducts(formattedProducts);
      }

      setLoading(false);
    }

    loadProducts();
  }, []);

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      selectedCategory === "All" ||
      product.category?.toLowerCase() === selectedCategory.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  return (
    <main className="min-h-screen bg-gray-50">

      <header className="bg-black px-6 py-5 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/" className="text-2xl font-extrabold">
            MAC <span className="text-orange-500">STORE</span>
          </Link>

          <Link
            href="/cart"
            className="rounded-lg bg-orange-500 px-5 py-3 font-bold"
          >
            My Cart ({cartCount})
          </Link>
        </div>
      </header>

      <section className="bg-black px-6 py-20 text-center text-white">
        <p className="mb-3 font-semibold text-orange-500">
          WELCOME TO MAC STORE
        </p>

        <h1 className="text-4xl font-extrabold sm:text-6xl">
          Everything You Need,
          <span className="block text-orange-500">
            One Store.
          </span>
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-gray-300">
          Discover quality products at great prices.
          Shop with confidence at MAC STORE.
        </p>

        <Link
          href="/products"
          className="mt-8 inline-block rounded-lg bg-orange-500 px-9 py-4 font-bold text-white hover:bg-orange-600"
        >
          Shop Now
        </Link>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-12">

        <h2 className="mb-6 text-2xl font-extrabold text-black">
          Shop by Category
        </h2>

        <div className="mb-10 flex flex-wrap gap-3">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold ${
                selectedCategory === category
                  ? "border-orange-500 bg-orange-500 text-white"
                  : "border-gray-300 bg-white text-black"
              }`}
            >
              {category}
            </button>
          ))}

          <button
            onClick={() => setSelectedCategory("All")}
            className={`rounded-full border px-4 py-2 text-sm font-semibold ${
              selectedCategory === "All"
                ? "border-orange-500 bg-orange-500 text-white"
                : "border-gray-300 bg-white text-black"
            }`}
          >
            All Products
          </button>
        </div>

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <h2 className="text-2xl font-extrabold text-black">
            Featured Products
          </h2>

          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border bg-white p-3 text-black sm:max-w-xs"
          />
        </div>

        {loading ? (
          <p className="py-12 text-center text-gray-500">
            Loading products...
          </p>
        ) : filteredProducts.length === 0 ? (
          <p className="py-12 text-center text-gray-500">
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

                  <h3 className="mt-2 font-bold text-black">
                    {product.name}
                  </h3>

                  <p className="mt-3 text-xl font-extrabold text-orange-600">
                    GH₵{product.price.toLocaleString()}
                  </p>

                  <p className="mt-1 text-sm font-semibold text-gray-600">
                    Delivery: GH₵{product.delivery_fee.toLocaleString()}
                  </p>

                  {product.stock > 0 ? (
                    <button
                      onClick={() =>
                        addToCart({
                          id: product.id,
                          name: product.name,
                          price: product.price,
                          delivery_fee: product.delivery_fee,
                          category: product.category || "General",
                          emoji: "🛍️",
                        })
                      }
                      className="mt-4 w-full rounded-lg bg-orange-500 py-3 font-bold text-white hover:bg-black"
                    >
                      Add to Cart
                    </button>
                  ) : (
                    <button
                      disabled
                      className="mt-4 w-full rounded-lg bg-gray-400 py-3 font-bold text-white"
                    >
                      Out of Stock
                    </button>
                  )}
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

      <footer className="bg-black px-6 py-10 text-center text-gray-300">
        <h2 className="text-xl font-extrabold text-white">
          MAC <span className="text-orange-500">STORE</span>
        </h2>

        <p className="mt-3">
          Everything You Need, One Store.
        </p>

        <p className="mt-5 text-sm text-gray-400">
          © {new Date().getFullYear()} MAC STORE. All rights reserved.
        </p>
      </footer>

    </main>
  );
}
