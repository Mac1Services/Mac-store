
"use client";

import { useEffect, useState } from "react";
import { useCart } from "../cart-context";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type Product = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  delivery_fee: number;
  category: string | null;
  image_url: string | null;
  stock: number;
  emoji: string;
};

export default function ProductsPage() {
  const { addToCart, items } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const cartCount = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  useEffect(() => {
    async function loadProducts() {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      const formattedProducts: Product[] = (data || []).map(
        (product) => ({
          id: product.id,
          name: product.name,
          description: product.description,
          price: Number(product.price),
          delivery_fee: Number(product.delivery_fee ?? 0),
          category: product.category,
          image_url: product.image_url,
          stock: product.stock ?? 0,
          emoji: "🛍️",
        })
      );

      setProducts(formattedProducts);
      setLoading(false);
    }

    loadProducts();
  }, []);

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-black sm:text-3xl">
            MAC STORE PRODUCTS
          </h1>

          <Link
            href="/cart"
            className="rounded-lg bg-orange-500 px-5 py-3 font-bold text-white"
          >
            Cart ({cartCount})
          </Link>
        </div>

        {loading && (
          <p className="py-10 text-center text-gray-600">
            Loading products...
          </p>
        )}

        {error && (
          <p className="py-10 text-center text-red-600">
            Could not load products: {error}
          </p>
        )}

        {!loading && !error && products.length === 0 && (
          <p className="py-10 text-center text-gray-600">
            No products available yet. Please check back soon.
          </p>
        )}

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <div
              key={product.id}
              className="rounded-xl bg-white p-5 shadow"
            >
              <div className="mb-4 flex h-44 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-6xl">
                    {product.emoji}
                  </span>
                )}
              </div>

              <p className="text-sm text-gray-500">
                {product.category || "General"}
              </p>

              <h2 className="mt-1 text-lg font-bold text-black">
                {product.name}
              </h2>

              {product.description && (
                <p className="mt-2 text-sm text-gray-600">
                  {product.description}
                </p>
              )}

              <p className="my-3 text-xl font-bold text-orange-600">
                GH₵{product.price.toLocaleString()}
              </p>

              <p className="mb-3 text-sm font-semibold text-gray-700">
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
                      emoji: product.emoji,
                    })
                  }
                  className="w-full rounded-lg bg-black px-4 py-3 font-bold text-white hover:bg-orange-500"
                >
                  Add to Cart
                </button>
              ) : (
                <button
                  disabled
                  className="w-full rounded-lg bg-gray-400 px-4 py-3 font-bold text-white"
                >
                  Out of Stock
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
