
"use client";

import Link from "next/link";
import { useCart } from "../cart-context";

export default function CheckoutPage() {
  const { items, total } = useCart();

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto max-w-2xl rounded-xl bg-white p-6 shadow">
        <h1 className="mb-6 text-3xl font-bold text-black">
          MAC STORE CHECKOUT
        </h1>

        {items.length === 0 ? (
          <div>
            <p className="mb-5 text-gray-600">
              Your cart is empty. Please add products before checkout.
            </p>
            <Link href="/products" className="font-bold text-orange-600">
              Shop Now
            </Link>
          </div>
        ) : (
          <>
            <h2 className="mb-4 text-xl font-bold text-black">
              Order Summary
            </h2>

            {items.map((item) => (
              <div
                key={item.product.id}
                className="flex justify-between border-b py-3 text-black"
              >
                <span>
                  {item.product.name} × {item.quantity}
                </span>
                <span>
                  GH₵{(item.product.price * item.quantity).toLocaleString()}
                </span>
              </div>
            ))}

            <h2 className="my-6 text-2xl font-bold text-orange-600">
              Total: GH₵{total.toLocaleString()}
            </h2>

            <form className="space-y-4">
              <div>
                <label className="mb-1 block font-semibold text-black">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter your full name"
                  className="w-full rounded-lg border p-3 text-black"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-black">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Enter your phone number"
                  className="w-full rounded-lg border p-3 text-black"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-black">
                  Delivery Address
                </label>
                <textarea
                  required
                  placeholder="Enter your delivery address"
                  className="w-full rounded-lg border p-3 text-black"
                  rows={3}
                />
              </div>

              <div>
                <label className="mb-2 block font-semibold text-black">
                  Payment Method
                </label>
                <select
                  required
                  className="w-full rounded-lg border p-3 text-black"
                  defaultValue=""
                >
                  <option value="" disabled>
                    Select payment method
                  </option>
                  <option value="momo">Mobile Money</option>
                  <option value="card">Visa / Mastercard</option>
                  <option value="cash">Cash on Delivery</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() =>
                  alert("Payment processing will be connected next.")
                }
                className="w-full rounded-lg bg-orange-500 p-4 font-bold text-white hover:bg-orange-600"
              >
                Place Order
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
