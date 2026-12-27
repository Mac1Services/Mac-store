
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useCart } from "../cart-context";
import { supabase } from "../../lib/supabase";

export default function CheckoutPage() {
  const { items, total, deliveryTotal, removeFromCart } = useCart();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [region, setRegion] = useState("");
  const [town, setTown] = useState("");
  const [houseAddress, setHouseAddress] = useState("");
  const [gpsAddress, setGpsAddress] = useState("");
  const [instructions, setInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingLogin, setCheckingLogin] = useState(true);
  const [customerEmail, setCustomerEmail] = useState("");
  const [message, setMessage] = useState("");
  const [orderId, setOrderId] = useState<number | null>(null);

  const grandTotal = total + deliveryTotal;

  useEffect(() => {
    async function checkLogin() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        window.location.href = "/login?next=%2Fcheckout";
        return;
      }

      setCustomerEmail(data.user.email ?? "");

      console.log("CHECKOUT PAGE ACCOUNT:", data.user.email);
      console.log("CHECKOUT PAGE USER ID:", data.user.id);

      setCheckingLogin(false);
    }

    checkLogin();
  }, []);

  async function handlePlaceOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (items.length === 0) {
      setMessage("Your cart is empty.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        window.location.href = "/login?next=%2Fcheckout";
        return;
      }

      console.log("CHECKOUT ACCOUNT:", userData.user.email);
      console.log("CHECKOUT USER ID:", userData.user.id);

      const deliveryAddress = [
        `Region: ${region}`,
        `Town/City: ${town}`,
        `House Address: ${houseAddress}`,
        `GhanaPost GPS: ${gpsAddress}`,
        instructions ? `Instructions: ${instructions}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const orderItems = items.map((item) => ({
        product_id: item.product.id,
        quantity: item.quantity,
      }));

      const { data, error } = await supabase.rpc(
        "place_customer_order",
        {
          p_customer_name: fullName,
          p_phone: phone,
          p_delivery_address: deliveryAddress,
          p_payment_method: paymentMethod,
          p_items: orderItems,
        }
      );

      if (error) {
        throw error;
      }

      const newOrderId = Number(data);

      if (!Number.isFinite(newOrderId)) {
        throw new Error(
          "Order was submitted but no order number was returned. Please contact support before trying again."
        );
      }

      items.forEach((item) => removeFromCart(item.product.id));

      setOrderId(newOrderId);
      setMessage("Your order has been placed successfully!");
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.";

      setMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  }

  if (checkingLogin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-100">
        <p className="font-semibold text-black">
          Checking your account...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto max-w-2xl rounded-xl bg-white p-6 shadow">
        <h1 className="mb-6 text-3xl font-bold text-black">
          1688FFR STORE CHECKOUT
        </h1>

        <div className="mb-6 rounded-lg bg-orange-50 p-3 text-sm text-black">
          Logged in as: <strong>{customerEmail}</strong>
        </div>

        {orderId !== null ? (
          <div className="space-y-4 text-center">
            <h2 className="text-2xl font-bold text-green-600">
              Order Successful!
            </h2>

            <p className="text-black">
              Your order number is #{orderId}.
            </p>

            <p className="text-gray-600">
              Payment status: Pending confirmation.
            </p>

            <Link
              href="/account"
              className="block rounded-lg bg-orange-500 p-4 font-bold text-white"
            >
              View My Orders
            </Link>

            <Link
              href="/products"
              className="block font-bold text-orange-600"
            >
              Continue Shopping
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div>
            <p className="mb-5 text-gray-600">
              Your cart is empty. Please add products before checkout.
            </p>

            <Link
              href="/products"
              className="font-bold text-orange-600"
            >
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
                className="border-b py-3 text-black"
              >
                <div className="flex justify-between">
                  <span>
                    {item.product.name} × {item.quantity}
                  </span>

                  <span>
                    GH₵
                    {(item.product.price * item.quantity).toLocaleString()}
                  </span>
                </div>

                <p className="mt-1 text-sm text-gray-600">
                  Delivery: GH₵
                  {item.product.delivery_fee.toLocaleString()}
                </p>
              </div>
            ))}

            <div className="my-6 space-y-3 border-b pb-5 text-black">
              <div className="flex justify-between">
                <span>Products Subtotal</span>
                <span>GH₵{total.toLocaleString()}</span>
              </div>

              <div className="flex justify-between">
                <span>Delivery Fees</span>
                <span>GH₵{deliveryTotal.toLocaleString()}</span>
              </div>

              <div className="flex justify-between text-2xl font-bold text-orange-600">
                <span>Grand Total</span>
                <span>GH₵{grandTotal.toLocaleString()}</span>
              </div>
            </div>

            <h2 className="mb-4 text-xl font-bold text-black">
              Delivery Information
            </h2>

            <form onSubmit={handlePlaceOrder} className="space-y-4">
              <div>
                <label className="mb-1 block font-semibold text-black">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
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
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter your phone number"
                  className="w-full rounded-lg border p-3 text-black"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-black">
                  Region
                </label>
                <select
                  required
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full rounded-lg border p-3 text-black"
                >
                  <option value="">Select your region</option>
                  <option>Greater Accra</option>
                  <option>Ashanti</option>
                  <option>Central</option>
                  <option>Eastern</option>
                  <option>Western</option>
                  <option>Western North</option>
                  <option>Volta</option>
                  <option>Oti</option>
                  <option>Bono</option>
                  <option>Bono East</option>
                  <option>Ahafo</option>
                  <option>Northern</option>
                  <option>Savannah</option>
                  <option>North East</option>
                  <option>Upper East</option>
                  <option>Upper West</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-black">
                  Town / City
                </label>
                <input
                  type="text"
                  required
                  value={town}
                  onChange={(e) => setTown(e.target.value)}
                  placeholder="Enter your town or city"
                  className="w-full rounded-lg border p-3 text-black"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-black">
                  House Address
                </label>
                <textarea
                  required
                  value={houseAddress}
                  onChange={(e) => setHouseAddress(e.target.value)}
                  placeholder="House number, street and nearby landmark"
                  className="w-full rounded-lg border p-3 text-black"
                  rows={3}
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-black">
                  GhanaPost GPS Address
                </label>
                <input
                  type="text"
                  required
                  value={gpsAddress}
                  onChange={(e) => setGpsAddress(e.target.value)}
                  placeholder="Example: GA-123-4567"
                  className="w-full rounded-lg border p-3 text-black"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-black">
                  Delivery Instructions (Optional)
                </label>
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Additional directions for the delivery person"
                  className="w-full rounded-lg border p-3 text-black"
                  rows={2}
                />
              </div>

              <div>
                <label className="mb-2 block font-semibold text-black">
                  Payment Method
                </label>
                <select
                  required
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full rounded-lg border p-3 text-black"
                >
                  <option value="">Select payment method</option>
                  <option value="momo">Mobile Money</option>
                  <option value="card">Visa / Mastercard</option>
                  <option value="cash">Cash on Delivery</option>
                </select>
              </div>

              {message && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-orange-500 p-4 font-bold text-white hover:bg-orange-600 disabled:opacity-50"
              >
                {loading
                  ? "Placing Order..."
                  : `Place Order – GH₵${grandTotal.toLocaleString()}`}
              </button>

              <p className="text-center text-xs text-gray-500">
                Online payments are not yet connected. Orders will remain
                pending until payment is confirmed.
              </p>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
