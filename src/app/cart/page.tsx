
"use client";

import Link from "next/link";
import { useCart } from "../cart-context";

export default function CartPage() {
  const { items, removeFromCart, updateQuantity, total } = useCart();

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-black">
            MY SHOPPING CART
          </h1>

          <Link
            href="/products"
            className="rounded-lg bg-black px-5 py-3 font-bold text-white"
          >
            Shop More
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-center shadow">
            <p className="mb-5 text-lg text-gray-600">
              Your cart is empty.
            </p>

            <Link
              href="/products"
              className="rounded-lg bg-orange-500 px-6 py-3 font-bold text-white"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="rounded-xl bg-white p-6 shadow">
            {items.map((item) => (
              <div
                key={item.product.id}
                className="flex flex-wrap items-center justify-between gap-4 border-b py-5"
              >
                <div>
                  <p className="text-2xl">{item.product.emoji}</p>

                  <h2 className="font-bold text-black">
                    {item.product.name}
                  </h2>

                  <p className="text-orange-600">
                    GH₵{item.product.price.toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() =>
                      updateQuantity(
                        item.product.id,
                        item.quantity - 1
                      )
                    }
                    className="rounded bg-gray-200 px-3 py-2 text-black"
                  >
                    -
                  </button>

                  <span className="font-bold text-black">
                    {item.quantity}
                  </span>

                  <button
                    onClick={() =>
                      updateQuantity(
                        item.product.id,
                        item.quantity + 1
                      )
                    }
                    className="rounded bg-gray-200 px-3 py-2 text-black"
                  >
                    +
                  </button>

                  <button
                    onClick={() =>
                      removeFromCart(item.product.id)
                    }
                    className="rounded bg-red-500 px-3 py-2 text-white"
                  >
                    Remove
                  </button>
                </div>

                <p className="font-bold text-black">
                  GH₵
                  {(
                    item.product.price * item.quantity
                  ).toLocaleString()}
                </p>
              </div>
            ))}

            <div className="mt-6 text-right">
              <h2 className="text-2xl font-bold text-black">
                Total: GH₵{total.toLocaleString()}
              </h2>

              <Link
                href="/checkout"
                className="mt-5 inline-block rounded-lg bg-orange-500 px-8 py-3 font-bold text-white hover:bg-orange-600"
              >
                Proceed to Checkout
              </Link>
            </div>
          </div>
        )}

        <Link
          href="/products"
          className="mt-6 inline-block font-bold text-black underline"
        >
          ← Continue Shopping
        </Link>
      </div>
    </main>
  );
}
