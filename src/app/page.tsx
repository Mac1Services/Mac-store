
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
  image_urls: string[] | null;
  stock: string;
};

const categories = [
  "Phones & Electronics",
  "Fashion & Clothing",
  "Shoes & Bags",
  "Home & Appliances",
  "Beauty & Cosmetics",
  "Accessories",
];

function isProductAvailable(stock: string) {
  const value = stock.trim().toLowerCase();

  return (
    value !== "" &&
    value !== "0" &&
    value !== "0 pieces" &&
    value !== "out of stock" &&
    value !== "unavailable"
  );
}

export default function Home() {
  const { addToCart, items } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const cartCount = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setUserEmail(session?.user.email ?? null);
        setAuthLoading(false);
      }
    });

    async function loadSession() {
      const { data, error } = await supabase.auth.getSession();

      if (mounted) {
        if (error) {
          console.error("Session loading error:", error.message);
        }

        setUserEmail(data.session?.user.email ?? null);
        setAuthLoading(false);
      }
    }

    loadSession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert("Logout failed: " + error.message);
      return;
    }

    setUserEmail(null);
    window.location.href = "/";
  }

  useEffect(() => {
    async function loadProducts() {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id, name, price, delivery_fee, category, image_url, image_urls, stock"
        )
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
            stock: String(product.stock ?? ""),
            image_urls: product.image_urls ?? [],
          })
        );

        setProducts(formattedProducts);
      }

      setLoading(false);
    }

    loadProducts();
  }, []);

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      selectedCategory === "All" ||
      product.category?.toLowerCase() ===
        selectedCategory.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  return (
    <main className="min-h-screen bg-white text-gray-900">

      <div className="bg-orange-500 px-4 py-2 text-center text-sm font-semibold text-white">
        Welcome to 1688FFR STORE — Quality shopping made simple.
      </div>

      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="text-2xl font-black tracking-tight">
            1688FFR <span className="text-orange-500">STORE</span>
          </Link>

          <nav className="flex flex-wrap items-center gap-4 text-sm font-semibold sm:gap-6">
            <Link href="/" className="hover:text-orange-500">Home</Link>
            <Link href="/products" className="hover:text-orange-500">Shop</Link>

            {authLoading ? (
              <span className="text-gray-400">Checking account...</span>
            ) : userEmail ? (
              <>
                <Link href="/account" className="hover:text-orange-500">
                  My Account
                </Link>

                <span className="hidden text-xs text-gray-500 md:inline">
                  {userEmail}
                </span>

                <button
                  onClick={handleLogout}
                  className="font-bold text-red-600 hover:text-red-800"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="hover:text-orange-500">
                  Login
                </Link>

                <Link href="/register" className="hover:text-orange-500">
                  Create Account
                </Link>
              </>
            )}

            <Link
              href="/cart"
              className="rounded-lg bg-orange-500 px-4 py-2.5 font-bold text-white transition hover:bg-black"
            >
              Cart ({cartCount})
            </Link>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden bg-black">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-20 md:grid-cols-2 md:py-28">
          <div className="relative z-10">
            <p className="mb-5 inline-block rounded-full bg-orange-500/15 px-4 py-2 text-sm font-bold text-orange-400">
              YOUR TRUSTED ONLINE STORE
            </p>

            <h1 className="text-4xl font-black leading-tight text-white sm:text-5xl lg:text-6xl">
              Everything You Need.
              <span className="mt-2 block text-orange-500">
                One Store.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-7 text-gray-300 sm:text-lg">
              Discover quality products, great prices and convenient
              shopping. Find what you love and shop with confidence
              at 1688FFR STORE.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/products"
                className="rounded-lg bg-orange-500 px-8 py-4 font-bold text-white shadow-lg transition hover:bg-white hover:text-black"
              >
                Start Shopping
              </Link>

              {userEmail ? (
                <Link
                  href="/account"
                  className="rounded-lg border border-white px-8 py-4 font-bold text-white transition hover:bg-white hover:text-black"
                >
                  My Account
                </Link>
              ) : (
                <Link
                  href="/register"
                  className="rounded-lg border border-white px-8 py-4 font-bold text-white transition hover:bg-white hover:text-black"
                >
                  Create Account
                </Link>
              )}
            </div>
          </div>

          <div className="relative flex min-h-64 items-center justify-center">
            <div className="absolute h-64 w-64 rounded-full bg-orange-500/20 blur-3xl" />

            <div className="relative rounded-3xl border border-white/10 bg-white/5 p-10 text-center shadow-2xl backdrop-blur-sm sm:p-14">
              <p className="text-7xl sm:text-8xl">🛍️</p>
              <h2 className="mt-6 text-3xl font-black text-white">
                1688FFR <span className="text-orange-500">STORE</span>
              </h2>
              <p className="mt-3 text-gray-300">
                Everything You Need, One Store.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-gray-100 bg-gray-50">
        <div className="mx-auto grid max-w-7xl gap-6 px-6 py-8 sm:grid-cols-3">
          <Link href="/products" className="flex items-center gap-4 rounded-xl p-4 transition hover:bg-white hover:shadow-md">
            <span className="text-3xl">🛒</span>
            <div>
              <h3 className="font-bold">Easy Shopping</h3>
              <p className="text-sm text-gray-500">Shop from anywhere.</p>
            </div>
          </Link>

          <Link href="/cart" className="flex items-center gap-4 rounded-xl p-4 transition hover:bg-white hover:shadow-md">
            <span className="text-3xl">💳</span>
            <div>
              <h3 className="font-bold">Simple Checkout</h3>
              <p className="text-sm text-gray-500">Convenient ordering.</p>
            </div>
          </Link>

          <Link href="/account" className="flex items-center gap-4 rounded-xl p-4 transition hover:bg-white hover:shadow-md">
            <span className="text-3xl">📦</span>
            <div>
              <h3 className="font-bold">Order Tracking</h3>
              <p className="text-sm text-gray-500">Access your account and orders.</p>
            </div>
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="mb-10 text-center">
          <p className="font-bold uppercase tracking-widest text-orange-500">
            Find what you love
          </p>
          <h2 className="mt-2 text-3xl font-black sm:text-4xl">
            Shop Our Products
          </h2>
          <p className="mt-3 text-gray-500">
            Explore our available products and find something special.
          </p>
        </div>

        <h3 className="mb-4 text-lg font-extrabold">
          Browse Categories
        </h3>

        <div className="mb-10 flex flex-wrap gap-3">
          <button
            onClick={() => setSelectedCategory("All")}
            className={`rounded-full border px-5 py-2.5 text-sm font-bold transition ${
              selectedCategory === "All"
                ? "border-orange-500 bg-orange-500 text-white"
                : "border-gray-200 bg-white text-gray-700 hover:border-orange-500"
            }`}
          >
            All Products
          </button>

          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full border px-5 py-2.5 text-sm font-bold transition ${
                selectedCategory === category
                  ? "border-orange-500 bg-orange-500 text-white"
                  : "border-gray-200 bg-white text-gray-700 hover:border-orange-500"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-2xl font-black">Featured Products</h3>
            <p className="mt-1 text-sm text-gray-500">
              {filteredProducts.length} product(s) available
            </p>
          </div>

          <input
            type="search"
            placeholder="Search for a product..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-5 py-3 text-black outline-none transition focus:border-orange-500 focus:bg-white sm:max-w-sm"
          />
        </div>

        {loading ? (
          <div className="py-20 text-center">
            <p className="font-semibold text-gray-500">Loading products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-2xl bg-gray-50 px-6 py-16 text-center">
            <p className="text-5xl">🔎</p>
            <h3 className="mt-4 text-xl font-bold">No products found</h3>
            <p className="mt-2 text-gray-500">
              Try another search or choose a different category.
            </p>
            <button
              onClick={() => {
                setSearch("");
                setSelectedCategory("All");
              }}
              className="mt-5 rounded-lg bg-orange-500 px-6 py-3 font-bold text-white hover:bg-black"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredProducts.map((product) => {
              const productImage =
                product.image_urls?.[0] || product.image_url;

              const available = isProductAvailable(product.stock);
              const productLink = `/products/${product.id}`;

              return (
                <div
                  key={product.id}
                  className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
                  <Link
                    href={productLink}
                    className="block"
                    aria-label={`View ${product.name} details`}
                  >
                    <div className="relative flex h-56 items-center justify-center overflow-hidden bg-gray-50">
                      {productImage ? (
                        <img
                          src={productImage}
                          alt={product.name}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <span className="text-6xl">🛍️</span>
                      )}

                      <span
                        className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold ${
                          available
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {available ? "Available" : "Out of Stock"}
                      </span>
                    </div>

                    <div className="px-5 pt-5">
                      <p className="text-xs font-bold uppercase tracking-wide text-orange-500">
                        {product.category || "General"}
                      </p>

                      <h3 className="mt-2 min-h-12 text-lg font-extrabold text-gray-900 hover:text-orange-600">
                        {product.name}
                      </h3>

                      <p className="mt-3 text-2xl font-black text-orange-600">
                        GH₵{product.price.toLocaleString()}
                      </p>
                    </div>
                  </Link>

                  <div className="px-5 pb-5">
                    <div className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-sm text-gray-500">
                      <p>
                        Delivery:{" "}
                        <span className="font-semibold text-gray-800">
                          GH₵{product.delivery_fee.toLocaleString()}
                        </span>
                      </p>

                      <p>
                        Stock:{" "}
                        <span className="font-semibold text-gray-800">
                          {product.stock || "Not specified"}
                        </span>
                      </p>
                    </div>

                    {available ? (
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
                        className="mt-5 w-full rounded-xl bg-orange-500 py-3 font-bold text-white transition hover:bg-black"
                      >
                        Add to Cart
                      </button>
                    ) : (
                      <button
                        disabled
                        className="mt-5 w-full cursor-not-allowed rounded-xl bg-gray-300 py-3 font-bold text-gray-600"
                      >
                        Out of Stock
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-12 text-center">
          <Link
            href="/products"
            className="inline-block rounded-xl bg-black px-9 py-4 font-bold text-white transition hover:bg-orange-500"
          >
            View All Products
          </Link>
        </div>
      </section>

      <section className="bg-orange-500 px-6 py-16 text-center text-white">
        <h2 className="text-3xl font-black sm:text-4xl">
          Ready to Start Shopping?
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-white/90">
          Create your 1688FFR STORE account and enjoy convenient
          shopping and access to your orders.
        </p>

        {userEmail ? (
          <Link
            href="/account"
            className="mt-7 inline-block rounded-xl bg-black px-9 py-4 font-bold text-white transition hover:bg-white hover:text-black"
          >
            Go to My Account
          </Link>
        ) : (
          <Link
            href="/register"
            className="mt-7 inline-block rounded-xl bg-black px-9 py-4 font-bold text-white transition hover:bg-white hover:text-black"
          >
            Create Your Account
          </Link>
        )}
      </section>

      <footer className="bg-black px-6 py-12 text-gray-300">
        <div className="mx-auto grid max-w-7xl gap-10 sm:grid-cols-3">
          <div>
            <h2 className="text-2xl font-black text-white">
              1688FFR <span className="text-orange-500">STORE</span>
            </h2>
            <p className="mt-4 max-w-xs text-sm leading-6 text-gray-400">
              Everything You Need, One Store. Your convenient
              destination for online shopping.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-white">Quick Links</h3>
            <div className="mt-4 flex flex-col gap-3 text-sm">
              <Link href="/" className="hover:text-orange-500">Home</Link>
              <Link href="/products" className="hover:text-orange-500">Shop Products</Link>
              <Link href="/cart" className="hover:text-orange-500">My Cart</Link>
              <Link href="/account" className="hover:text-orange-500">My Account</Link>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-white">Customer Account</h3>
            <div className="mt-4 flex flex-col gap-3 text-sm">
              {userEmail ? (
                <>
                  <span className="text-gray-400">{userEmail}</span>
                  <button
                    onClick={handleLogout}
                    className="text-left hover:text-orange-500"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login" className="hover:text-orange-500">Login</Link>
                  <Link href="/register" className="hover:text-orange-500">Create Account</Link>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-gray-800 pt-6 text-center text-sm text-gray-500">
          © {new Date().getFullYear()} 1688FFR STORE. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
