
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "../cart-context";
import { supabase } from "../../lib/supabase";

type Product = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  delivery_fee: number;
  category: string | null;
  image_url: string | null;
  image_urls: string[] | null;
  stock: string;
};

export default function ProductsPage() {
  const { addToCart, items } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageIndexes, setImageIndexes] = useState<Record<number, number>>({});

  const cartCount = items.reduce(
    (total, item) => total + item.quantity,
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
      } else {
        setProducts(
          (data || []).map((product) => ({
            ...product,
            price: Number(product.price),
            delivery_fee: Number(product.delivery_fee || 0),
            stock: String(product.stock ?? ""),
            image_urls: Array.isArray(product.image_urls)
              ? product.image_urls
              : [],
          }))
        );
      }

      setLoading(false);
    }

    loadProducts();
  }, []);

  function isAvailable(stock: string) {
    const value = stock.trim().toLowerCase();

    return (
      value !== "" &&
      value !== "0" &&
      value !== "out of stock" &&
      value !== "unavailable"
    );
  }

  function changeImage(productId: number, direction: number, total: number) {
    setImageIndexes((current) => {
      const currentIndex = current[productId] || 0;

      return {
        ...current,
        [productId]: (currentIndex + direction + total) % total,
      };
    });
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8 flex items-center justify-between">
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
          <p className="py-10 text-center">
            Loading products...
          </p>
        )}

        {error && (
          <p className="py-10 text-center text-red-600">
            Error: {error}
          </p>
        )}

        {!loading && !error && products.length === 0 && (
          <p className="py-10 text-center text-gray-600">
            No products available yet.
          </p>
        )}

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">

          {products.map((product) => {
            const productImages =
              product.image_urls?.length
                ? product.image_urls
                : product.image_url
                ? [product.image_url]
                : [];

            const currentIndex = imageIndexes[product.id] || 0;

            return (
              <div
                key={product.id}
                className="rounded-xl bg-white p-5 shadow"
              >

                <Link
                  href={`/product/${product.id}`}
                  className="block"
                  aria-label={`View details for ${product.name}`}
                >
                  <div className="relative mb-4 flex h-56 items-center justify-center overflow-hidden rounded-lg bg-gray-100">

                    {productImages.length > 0 ? (
                      <img
                        src={productImages[currentIndex]}
                        alt={`${product.name} image ${currentIndex + 1}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-6xl">🛍️</span>
                    )}

                  </div>
                </Link>

                {productImages.length > 1 && (
                  <div className="mb-4 flex gap-2 overflow-x-auto">
                    {productImages.map((url, index) => (
                      <button
                        key={`${url}-${index}`}
                        type="button"
                        onClick={() =>
                          setImageIndexes((current) => ({
                            ...current,
                            [product.id]: index,
                          }))
                        }
                        className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 ${
                          currentIndex === index
                            ? "border-orange-500"
                            : "border-gray-200"
                        }`}
                        aria-label={`View image ${index + 1}`}
                      >
                        <img
                          src={url}
                          alt={`${product.name} thumbnail ${index + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}

                <p className="text-sm text-gray-500">
                  {product.category || "General"}
                </p>

                <Link
                  href={`/products/${product.id}`}
                  className="mt-1 block text-lg font-bold text-black hover:text-orange-600"
                >
                  {product.name}
                </Link>

                {product.description && (
                  <p className="mt-2 text-sm text-gray-600">
                    {product.description}
                  </p>
                )}

                <Link
                  href={`/products/${product.id}`}
                  className="mt-2 inline-block text-sm font-semibold text-orange-600 hover:underline"
                >
                  View Product Details →
                </Link>

                <p className="my-3 text-xl font-bold text-orange-600">
                  GH₵{product.price.toLocaleString()}
                </p>

                <p className="mb-2 text-sm text-gray-700">
                  Delivery: GH₵{product.delivery_fee.toLocaleString()}
                </p>

                <p className="mb-3 text-sm font-semibold text-gray-700">
                  Stock: {product.stock || "Not specified"}
                </p>

                {isAvailable(product.stock) ? (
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
            );
          })}

        </div>
      </div>
    </main>
  );
}
