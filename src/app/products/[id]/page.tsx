
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCart } from "../../cart-context";
import { supabase } from "../../../lib/supabase";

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

export default function ProductDetailsPage() {
  const params = useParams();
  const productId = params.id;

  const { addToCart, items } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(0);

  const cartCount = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  useEffect(() => {
    async function loadProduct() {
      if (!productId) return;

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", Number(productId))
        .eq("is_published", true)
        .single();

      if (error) {
        setError("Product not found or no longer available.");
      } else {
        setProduct({
          ...data,
          price: Number(data.price),
          delivery_fee: Number(data.delivery_fee || 0),
          stock: String(data.stock ?? ""),
          image_urls: Array.isArray(data.image_urls)
            ? data.image_urls
            : [],
        });
      }

      setLoading(false);
    }

    loadProduct();
  }, [productId]);

  function isAvailable(stock: string) {
    const value = stock.trim().toLowerCase();

    return (
      value !== "" &&
      value !== "0" &&
      value !== "out of stock" &&
      value !== "unavailable"
    );
  }

  const productImages = product
    ? product.image_urls?.length
      ? product.image_urls
      : product.image_url
        ? [product.image_url]
        : []
    : [];

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">

        <div className="mb-8 flex items-center justify-between">
          <Link href="/products" className="font-bold text-orange-600">
            ← Back to Products
          </Link>

          <Link
            href="/cart"
            className="rounded-lg bg-orange-500 px-5 py-3 font-bold text-white"
          >
            Cart ({cartCount})
          </Link>
        </div>

        {loading && (
          <p className="py-16 text-center text-gray-600">
            Loading product details...
          </p>
        )}

        {error && (
          <p className="py-16 text-center font-semibold text-red-600">
            {error}
          </p>
        )}

        {!loading && product && (
          <div className="grid gap-10 rounded-2xl bg-white p-5 shadow sm:p-8 md:grid-cols-2">

            <div>
              <div className="flex h-80 items-center justify-center overflow-hidden rounded-xl bg-gray-100 sm:h-[450px]">
                {productImages.length > 0 ? (
                  <img
                    src={productImages[selectedImage]}
                    alt={product.name}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <span className="text-7xl">🛍️</span>
                )}
              </div>

              {productImages.length > 1 && (
                <div className="mt-4 flex gap-3 overflow-x-auto">
                  {productImages.map((url, index) => (
                    <button
                      key={`${url}-${index}`}
                      type="button"
                      onClick={() => setSelectedImage(index)}
                      className={`h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                        selectedImage === index
                          ? "border-orange-500"
                          : "border-gray-200"
                      }`}
                    >
                      <img
                        src={url}
                        alt={`${product.name} image ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              {productImages.length > 1 && (
                <p className="mt-2 text-center text-sm text-gray-500">
                  {selectedImage + 1} of {productImages.length} images
                </p>
              )}
            </div>

            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-orange-600">
                {product.category || "General"}
              </p>

              <h1 className="mt-3 text-3xl font-bold text-black">
                {product.name}
              </h1>

              <p className="mt-5 text-3xl font-bold text-orange-600">
                GH₵{product.price.toLocaleString()}
              </p>

              <p className="mt-3 text-gray-700">
                Delivery fee: GH₵{product.delivery_fee.toLocaleString()}
              </p>

              <p className="mt-3 font-semibold text-gray-700">
                Stock: {product.stock || "Not specified"}
              </p>

              <div className="mt-8 border-t pt-6">
                <h2 className="mb-3 text-xl font-bold text-black">
                  Product Description
                </h2>

                <p className="whitespace-pre-wrap leading-7 text-gray-600">
                  {product.description || "No description provided for this product."}
                </p>
              </div>

              <div className="mt-8">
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
                    className="w-full rounded-xl bg-black px-6 py-4 font-bold text-white hover:bg-orange-500"
                  >
                    Add to Cart
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full rounded-xl bg-gray-400 px-6 py-4 font-bold text-white"
                  >
                    Out of Stock
                  </button>
                )}
              </div>
            </div>

          </div>
        )}
      </div>
    </main>
  );
}
