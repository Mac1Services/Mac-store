
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type Order = {
  id: number;
  customer_name: string;
  total_amount: number;
  payment_status: string;
  order_status: string;
  payment_method: string;
  payment_reference: string | null;
  created_at: string;
};

type OrderItem = {
  id: number;
  order_id: number;
  product_name: string;
  quantity: number;
  price: number;
};

type CancellationRequest = {
  id: number;
  order_id: number;
  reason: string;
  status: string;
  admin_note: string | null;
  created_at: string;
};

export default function AccountPage() {
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [cancellationRequests, setCancellationRequests] =
    useState<CancellationRequest[]>([]);

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [payingOrderId, setPayingOrderId] = useState<number | null>(null);
  const [paymentPhone, setPaymentPhone] = useState("");
  const [provider, setProvider] = useState("mtn");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);

  const [cancellingOrderId, setCancellingOrderId] =
    useState<number | null>(null);

  const [requestOrderId, setRequestOrderId] =
    useState<number | null>(null);
  const [cancellationReason, setCancellationReason] = useState("");
  const [requestSubmitting, setRequestSubmitting] = useState(false);

  async function loadAccount() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      window.location.href = "/login";
      return;
    }

    setEmail(user.email || "");

    const { data: profile } = await supabase
      .from("customer_profiles")
      .select("full_name")
      .eq("user_id", user.id)
      .maybeSingle();

    setFullName(
      profile?.full_name || user.user_metadata?.full_name || ""
    );

    const { data: orderData, error } = await supabase
      .from("orders")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Could not load your orders: " + error.message);
      setLoading(false);
      return;
    }

    const customerOrders = (orderData || []) as Order[];
    setOrders(customerOrders);

    if (customerOrders.length > 0) {
      const orderIds = customerOrders.map((order) => order.id);

      const { data: items, error: itemsError } = await supabase
        .from("order_items")
        .select("*")
        .in("order_id", orderIds);

      if (itemsError) {
        setMessage(
          "Could not load purchased products: " + itemsError.message
        );
      } else {
        setOrderItems((items || []) as OrderItem[]);
      }

      const { data: requests, error: requestsError } = await supabase
        .from("order_cancellation_requests")
        .select("*")
        .in("order_id", orderIds)
        .order("created_at", { ascending: false });

      if (requestsError) {
        setMessage(
          "Could not load cancellation requests: " +
          requestsError.message
        );
      } else {
        setCancellationRequests(
          (requests || []) as CancellationRequest[]
        );
      }
    } else {
      setOrderItems([]);
      setCancellationRequests([]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadAccount();
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  async function handleCancelOrder(orderId: number) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this order? This action cannot be undone."
    );

    if (!confirmed) return;

    setCancellingOrderId(orderId);
    setMessage("");

    try {
      const { error } = await supabase.rpc(
        "cancel_customer_order",
        {
          p_order_id: orderId,
        }
      );

      if (error) {
        setMessage(
          "Could not cancel this order: " + error.message
        );
        return;
      }

      await loadAccount();

      setMessage(
        `Order #${orderId} has been cancelled successfully.`
      );
    } catch (error) {
      console.error("Cancellation error:", error);
      setMessage("Something went wrong. Please try again.");
    } finally {
      setCancellingOrderId(null);
    }
  }

  async function handleRequestCancellation(orderId: number) {
    if (cancellationReason.trim().length < 5) {
      setMessage("Please enter a reason of at least 5 characters.");
      return;
    }

    if (cancellationReason.trim().length > 1000) {
      setMessage("Your reason cannot exceed 1000 characters.");
      return;
    }

    setRequestSubmitting(true);
    setMessage("");

    try {
      const { error } = await supabase.rpc(
        "request_order_cancellation",
        {
          p_order_id: orderId,
          p_reason: cancellationReason.trim(),
        }
      );

      if (error) {
        setMessage(
          "Could not submit cancellation request: " + error.message
        );
        return;
      }

      setCancellationReason("");
      setRequestOrderId(null);

      await loadAccount();

      setMessage(
        `Your cancellation request for Order #${orderId} has been submitted successfully.`
      );
    } catch (error) {
      console.error("Cancellation request error:", error);
      setMessage("Something went wrong. Please try again.");
    } finally {
      setRequestSubmitting(false);
    }
  }

  async function handleRetryPayment(order: Order) {
    setPaymentLoading(true);
    setPaymentMessage("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        setPaymentMessage("Please log in again.");
        return;
      }

      const response = await fetch("/api/paystack", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          orderId: order.id,
          phone: paymentPhone,
          provider,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setPaymentMessage(
          result.error || "Unable to start payment."
        );
        return;
      }

      if (result.type === "card") {
        if (!result.authorization_url) {
          setPaymentMessage("Paystack did not return a payment link.");
          return;
        }

        window.location.href = result.authorization_url;
        return;
      }

      if (result.type === "momo") {
        setPaymentReference(result.reference);
        setPaymentMessage(
          result.displayText ||
          "Please check your phone and approve the payment."
        );
      } else {
        setPaymentMessage("Unexpected payment response.");
      }
    } catch (error) {
      console.error("Retry payment error:", error);
      setPaymentMessage("Something went wrong. Please try again.");
    } finally {
      setPaymentLoading(false);
    }
  }

  async function handleVerifyPayment() {
    if (!paymentReference) return;

    setPaymentLoading(true);
    setPaymentMessage("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        setPaymentMessage("Please log in again.");
        return;
      }

      const response = await fetch("/api/paystack/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          reference: paymentReference,
        }),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setPaymentMessage("Payment successful! Refreshing your orders...");
        window.location.reload();
        return;
      }

      setPaymentMessage(
        result.error || result.message ||
        "Payment is not confirmed yet. Please try checking again."
      );
    } catch (error) {
      console.error("Payment verification error:", error);
      setPaymentMessage("Could not verify payment. Please try again.");
    } finally {
      setPaymentLoading(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        Loading your account...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100">
      <header className="bg-black px-6 py-5 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link href="/" className="text-2xl font-extrabold">
            1688FFR <span className="text-orange-500">STORE</span>
          </Link>

          <button
            onClick={handleLogout}
            className="rounded-lg bg-orange-500 px-4 py-2 font-bold"
          >
            Logout
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-10">
        <div className="rounded-xl bg-white p-6 shadow">
          <h1 className="text-2xl font-extrabold text-black">
            My Account
          </h1>

          <p className="mt-4 text-gray-600">
            Welcome, {fullName || "Customer"}!
          </p>

          <p className="mt-2 text-gray-600">
            Email: {email}
          </p>
        </div>

        <div className="mt-8 rounded-xl bg-white p-6 shadow">
          <h2 className="text-xl font-extrabold text-black">
            My Orders
          </h2>

          {message && (
            <p className="mt-4 rounded-lg bg-orange-50 p-3 text-sm text-orange-800">
              {message}
            </p>
          )}

          {orders.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-gray-600">
                You haven't placed any orders yet.
              </p>

              <Link
                href="/products"
                className="mt-5 inline-block rounded-lg bg-orange-500 px-6 py-3 font-bold text-white"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {orders.map((order) => {
                const cancellationRequest =
                  cancellationRequests.find(
                    (request) => request.order_id === order.id
                  );

                return (
                  <div
                    key={order.id}
                    className="rounded-lg border p-5"
                  >
                    <div className="flex flex-wrap justify-between gap-3">
                      <p className="font-bold text-black">
                        Order #{order.id}
                      </p>

                      <p className="text-sm text-gray-500">
                        {new Date(order.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    <p className="mt-3 font-bold text-orange-600">
                      Total: GH₵
                      {Number(order.total_amount).toFixed(2)}
                    </p>

                    <p className="mt-2 text-sm text-gray-600">
                      Payment: {order.payment_status}
                    </p>

                    <p className="text-sm text-gray-600">
                      Order status: {order.order_status}
                    </p>

                    <div className="mt-4 border-t pt-4">
                      <h3 className="font-bold text-black">
                        Products purchased
                      </h3>

                      {orderItems
                        .filter((item) => item.order_id === order.id)
                        .map((item) => (
                          <div
                            key={item.id}
                            className="mt-3 flex justify-between gap-3 text-sm text-gray-700"
                          >
                            <span>
                              {item.product_name} × {item.quantity}
                            </span>

                            <span>
                              GH₵
                              {(
                                Number(item.price) * item.quantity
                              ).toFixed(2)}
                            </span>
                          </div>
                        ))}
                    </div>

                    {/* Unpaid order cancellation */}
                    {order.payment_status === "pending" &&
                      order.order_status === "pending" &&
                      !order.payment_reference && (
                        <div className="mt-5 border-t pt-5">
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(order.id)}
                            disabled={
                              cancellingOrderId !== null || paymentLoading
                            }
                            className="rounded-lg border border-red-600 px-6 py-3 font-bold text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
                          >
                            {cancellingOrderId === order.id
                              ? "Cancelling..."
                              : "Cancel Order"}
                          </button>
                        </div>
                      )}

                    {/* Paid order cancellation request */}
                    {order.payment_status === "paid" &&
                      order.order_status === "pending" && (
                        <div className="mt-5 border-t pt-5">
                          {cancellationRequest ? (
                            <div className="rounded-lg border bg-gray-50 p-4">
                              <h3 className="font-bold text-black">
                                Cancellation Request
                              </h3>

                              <p className="mt-2 text-sm text-gray-700">
                                Request status:{" "}
                                <span className="font-bold capitalize">
                                  {cancellationRequest.status}
                                </span>
                              </p>

                              <p className="mt-2 text-sm text-gray-700">
                                Reason: {cancellationRequest.reason}
                              </p>

                              {cancellationRequest.admin_note && (
                                <p className="mt-2 text-sm text-gray-700">
                                  Admin response:{" "}
                                  {cancellationRequest.admin_note}
                                </p>
                              )}
                            </div>
                          ) : (
                            <>
                              {requestOrderId === order.id ? (
                                <div>
                                  <h3 className="font-bold text-black">
                                    Request Order Cancellation
                                  </h3>

                                  <p className="mt-2 text-sm text-gray-600">
                                    Please explain why you want to cancel
                                    this paid order. Your request will be
                                    reviewed by our team.
                                  </p>

                                  <textarea
                                    value={cancellationReason}
                                    onChange={(e) =>
                                      setCancellationReason(e.target.value)
                                    }
                                    rows={4}
                                    maxLength={1000}
                                    placeholder="Enter your reason for cancellation..."
                                    className="mt-3 w-full rounded-lg border p-3 text-black"
                                  />

                                  <p className="mt-1 text-xs text-gray-500">
                                    {cancellationReason.length}/1000 characters
                                  </p>

                                  <div className="mt-4 flex flex-wrap gap-3">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRequestCancellation(order.id)
                                      }
                                      disabled={requestSubmitting}
                                      className="rounded-lg bg-orange-500 px-6 py-3 font-bold text-white disabled:opacity-50"
                                    >
                                      {requestSubmitting
                                        ? "Submitting..."
                                        : "Submit Request"}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRequestOrderId(null);
                                        setCancellationReason("");
                                      }}
                                      disabled={requestSubmitting}
                                      className="rounded-lg border px-6 py-3 font-bold text-gray-700"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRequestOrderId(order.id);
                                    setCancellationReason("");
                                    setMessage("");
                                  }}
                                  className="rounded-lg border border-orange-500 px-6 py-3 font-bold text-orange-600 transition hover:bg-orange-500 hover:text-white"
                                >
                                  Request Cancellation
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}

                    {/* Retry payment */}
                    {order.payment_status === "pending" &&
                      order.order_status === "pending" &&
                      ["momo", "card"].includes(order.payment_method) && (
                        <div className="mt-5 border-t pt-5">
                          <h3 className="font-bold text-black">
                            Complete Your Payment
                          </h3>

                          {!paymentReference ||
                          payingOrderId !== order.id ? (
                            <>
                              {order.payment_method === "momo" && (
                                <div className="mt-3 space-y-3">
                                  <label className="block text-sm font-medium text-gray-700">
                                    Mobile Money Network
                                  </label>

                                  <select
                                    value={provider}
                                    onChange={(e) =>
                                      setProvider(e.target.value)
                                    }
                                    className="w-full rounded-lg border p-3 text-black"
                                  >
                                    <option value="mtn">MTN</option>
                                    <option value="vod">Telecel</option>
                                    <option value="atl">AirtelTigo</option>
                                  </select>

                                  <label className="block text-sm font-medium text-gray-700">
                                    Mobile Money Phone Number
                                  </label>

                                  <input
                                    type="tel"
                                    value={paymentPhone}
                                    onChange={(e) =>
                                      setPaymentPhone(e.target.value)
                                    }
                                    placeholder="Enter your MoMo number"
                                    className="w-full rounded-lg border p-3 text-black"
                                  />
                                </div>
                              )}

                              <button
                                onClick={() => {
                                  setPayingOrderId(order.id);
                                  handleRetryPayment(order);
                                }}
                                disabled={
                                  paymentLoading ||
                                  (order.payment_method === "momo" &&
                                    !/^\+?[0-9]{10,15}$/.test(
                                      paymentPhone.trim()
                                    ))
                                }
                                className="mt-4 rounded-lg bg-orange-500 px-6 py-3 font-bold text-white disabled:opacity-50"
                              >
                                {paymentLoading
                                  ? "Starting payment..."
                                  : "Retry Payment"}
                              </button>
                            </>
                          ) : (
                            <div className="mt-3">
                              <p className="text-sm text-gray-700">
                                {paymentMessage}
                              </p>

                              <button
                                onClick={handleVerifyPayment}
                                disabled={paymentLoading}
                                className="mt-4 rounded-lg bg-green-600 px-6 py-3 font-bold text-white disabled:opacity-50"
                              >
                                {paymentLoading
                                  ? "Checking..."
                                  : "I've Approved — Check Payment"}
                              </button>
                            </div>
                          )}

                          {payingOrderId === order.id &&
                            paymentMessage && (
                              <p className="mt-3 text-sm text-red-600">
                                {paymentMessage}
                              </p>
                            )}
                        </div>
                      )}

                    {cancellationRequest?.status === "approved" && (
                      <p className="mt-4 text-sm font-bold text-green-700">
                        Your cancellation request was approved.
                      </p>
                    )}

                    {cancellationRequest?.status === "rejected" && (
                      <p className="mt-4 text-sm font-bold text-red-600">
                        Your cancellation request was rejected.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-8 rounded-xl bg-white p-6 shadow">
          <h2 className="text-xl font-extrabold text-black">
            Help & Support
          </h2>

          <p className="mt-3 text-gray-600">
            Need assistance with your account, an order, payment
            or delivery? Our support team is ready to help.
          </p>

          <a
            href="https://wa.me/8613230664041?text=Hello%201688FFR%20STORE%2C%20I%20need%20help%20with%20my%20account%20or%20order."
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-3 rounded-lg bg-green-600 px-6 py-3 font-bold text-white transition hover:bg-green-700"
          >
            <span className="text-xl">☏</span>
            Chat with us on WhatsApp
          </a>

          <p className="mt-3 text-sm text-gray-500">
            WhatsApp Support: +86 132 3066 4041
          </p>
        </div>
      </section>
    </main>
  );
}
