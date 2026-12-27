
"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useCart } from "../cart-context";
import { supabase } from "../../lib/supabase";

type PaymentProvider = "mtn" | "atl" | "vod";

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
  const [provider, setProvider] = useState<PaymentProvider | "">("");
  const [paymentPhone, setPaymentPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingLogin, setCheckingLogin] = useState(true);
  const [customerEmail, setCustomerEmail] = useState("");
  const [message, setMessage] = useState("");
  const [orderId, setOrderId] = useState<number | null>(null);
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentComplete, setPaymentComplete] = useState(false);
  const [isCashOrder, setIsCashOrder] = useState(false);

  const callbackHandled = useRef(false);
  const grandTotal = total + deliveryTotal;

  function clearCart() {
    items.forEach((item) => removeFromCart(item.product.id));
  }

  async function verifyPayment(reference: string) {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      setMessage("Please log in again to verify your payment.");
      return;
    }

    setLoading(true);
    setMessage("Checking your payment with Paystack...");

    try {
      const response = await fetch("/api/paystack/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ reference }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setMessage(
          result.message ||
            result.error ||
            "Payment has not been confirmed yet. Please approve the prompt on your phone and check again."
        );
        return;
      }

      clearCart();
      setOrderId(Number(result.orderId));
      setPaymentComplete(true);
      setMessage("Your payment has been successfully confirmed.");
      window.history.replaceState({}, "", "/checkout");
    } catch {
      setMessage("Unable to check payment. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function checkLogin() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        window.location.href = "/login?next=%2Fcheckout";
        return;
      }

      setCustomerEmail(data.user.email ?? "");
      setCheckingLogin(false);
    }

    checkLogin();
  }, []);

  // Handles customers returning from Paystack card checkout.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference");

    if (reference && !callbackHandled.current) {
      callbackHandled.current = true;
      setPaymentReference(reference);
      verifyPayment(reference);
    }
    // This callback is intentionally processed only once on page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handlePlaceOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (items.length === 0) {
      setMessage("Your cart is empty.");
      return;
    }

    if (paymentMethod === "momo") {
      if (!provider) {
        setMessage("Please select your Mobile Money network.");
        return;
      }

      if (!paymentPhone.trim()) {
        setMessage("Please enter your Mobile Money phone number.");
        return;
      }
    }

    setLoading(true);
    setMessage("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        window.location.href = "/login?next=%2Fcheckout";
        return;
      }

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

      if (error) throw error;

      const newOrderId = Number(data);

      if (!Number.isSafeInteger(newOrderId) || newOrderId <= 0) {
        throw new Error("No valid order number was returned.");
      }

      setOrderId(newOrderId);

      // Cash orders do not need online payment verification.
      if (paymentMethod === "cash") {
        clearCart();
        setIsCashOrder(true);
        setPaymentComplete(true);
        setMessage("Your Cash on Delivery order has been placed.");
        return;
      }

      // Start the Paystack payment.
      const paymentResponse = await fetch("/api/paystack", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          orderId: newOrderId,
          phone: paymentMethod === "momo" ? paymentPhone : undefined,
          provider: paymentMethod === "momo" ? provider : undefined,
        }),
      });

      const paymentResult = await paymentResponse.json();

      if (!paymentResponse.ok) {
        throw new Error(
          paymentResult.error ||
            "Could not start payment. Please contact support with your order number."
        );
      }

      setPaymentReference(paymentResult.reference || "");

      if (paymentResult.type === "card") {
        if (!paymentResult.authorization_url) {
          throw new Error("Paystack did not return a checkout link.");
        }

        window.location.assign(paymentResult.authorization_url);
        return;
      }

      if (paymentResult.type === "momo") {
        setMessage(
          paymentResult.displayText ||
            "A payment request has been sent. Please check your phone and approve it."
        );
        return;
      }

      throw new Error("Unexpected payment response.");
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

        {paymentComplete ? (
          <div className="space-y-4 text-center">
            <h2 className="text-2xl font-bold text-green-600">
              {isCashOrder ? "Order Placed!" : "Payment Successful!"}
            </h2>

            <p className="text-black">
              Your order number is #{orderId}.
            </p>

            <p className="text-gray-600">
              {isCashOrder
                ? "Payment will be collected when your order is delivered."
                : "Your payment has been confirmed."}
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
        ) : paymentReference ? (
          <div className="space-y-4 text-center">
            <h2 className="text-2xl font-bold text-black">
              Complete Your Payment
            </h2>

            <p className="text-black">
              Order number: #{orderId}
            </p>

            <p className="rounded-lg bg-orange-50 p-4 text-black">
              {message}
            </p>

            <button
              type="button"
              onClick={() => verifyPayment(paymentReference)}
              disabled={loading}
              className="w-full rounded-lg bg-orange-500 p-4 font-bold text-white disabled:opacity-50"
            >
              {loading ? "Checking..." : "I've Approved — Check Payment"}
            </button>

            <p className="text-sm text-gray-600">
              Your cart will be cleared only after Paystack confirms payment.
            </p>

            <Link
              href="/account"
              className="block font-bold text-orange-600"
            >
              View My Orders
            </Link>
          </div>
        ) : orderId !== null && !paymentComplete ? (
          <div className="space-y-4 text-center">
            <h2 className="text-xl font-bold text-black">
              Order Created
            </h2>
            <p className="text-black">
              Your order number is #{orderId}.
            </p>
            <p className="text-gray-600">{message}</p>
            <p className="text-sm text-gray-600">
              Your cart has been kept. Please contact support before trying to pay again.
            </p>
            <Link
              href="/account"
              className="block font-bold text-orange-600"
            >
              View My Orders
            </Link>
          </div>
        ) : items.length === 0 ? (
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
                  placeholder="Enter your delivery phone number"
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
                  onChange={(e) => {
                    setPaymentMethod(e.target.value);
                    setProvider("");
                  }}
                  className="w-full rounded-lg border p-3 text-black"
                >
                  <option value="">Select payment method</option>
                  <option value="momo">Mobile Money</option>
                  <option value="card">Visa / Mastercard</option>
                  <option value="cash">Cash on Delivery</option>
                </select>
              </div>

              {paymentMethod === "momo" && (
                <>
                  <div>
                    <label className="mb-1 block font-semibold text-black">
                      Mobile Money Network
                    </label>
                    <select
                      required
                      value={provider}
                      onChange={(e) =>
                        setProvider(e.target.value as PaymentProvider | "")
                      }
                      className="w-full rounded-lg border p-3 text-black"
                    >
                      <option value="">Select your network</option>
                      <option value="mtn">MTN Mobile Money</option>
                      <option value="vod">Telecel Cash</option>
                      <option value="atl">AirtelTigo Money</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-semibold text-black">
                      Mobile Money Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={paymentPhone}
                      onChange={(e) => setPaymentPhone(e.target.value)}
                      placeholder="Enter the number registered to MoMo"
                      className="w-full rounded-lg border p-3 text-black"
                    />
                  </div>

                  <p className="rounded-lg bg-orange-50 p-3 text-sm text-black">
                    You will receive a payment prompt on your phone. Approve
                    it using your Mobile Money PIN.
                  </p>
                </>
              )}

              {paymentMethod === "card" && (
                <p className="rounded-lg bg-orange-50 p-3 text-sm text-black">
                  You will be redirected to Paystack's secure checkout to pay
                  with Visa or Mastercard.
                </p>
              )}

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
                  ? "Processing..."
                  : `Continue – GH₵${grandTotal.toLocaleString()}`}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
