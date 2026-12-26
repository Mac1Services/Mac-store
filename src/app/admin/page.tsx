"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";

type Order = {
  id: number;
  customer_name: string;
  phone: string;
  delivery_address: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  created_at: string;
};

type OrderItem = {
  id: number;
  order_id: number;
  product_name: string;
  quantity: number;
  price: number;
};

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("");
  const [image, setImage] = useState<File | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderMessage, setOrderMessage] = useState("");

  useEffect(() => {
    async function checkAdmin() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setChecking(false);
        return;
      }

      const { data } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      setLoggedIn(!!data);
      setChecking(false);
    }

    checkAdmin();
  }, []);

  useEffect(() => {
    if (loggedIn) {
      loadOrders();
    }
  }, [loggedIn]);

  async function loadOrders() {
    setOrdersLoading(true);
    setOrderMessage("");

    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setOrderMessage(error.message);
      setOrdersLoading(false);
      return;
    }

    const loadedOrders = (data || []) as Order[];
    setOrders(loadedOrders);

    if (loadedOrders.length > 0) {
      const orderIds = loadedOrders.map((order) => order.id);

      const { data: items, error: itemsError } = await supabase
        .from("order_items")
        .select("*")
        .in("order_id", orderIds);

      if (itemsError) {
        setOrderMessage(itemsError.message);
      } else {
        setOrderItems((items || []) as OrderItem[]);
      }
    } else {
      setOrderItems([]);
    }

    setOrdersLoading(false);
  }

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    const { data: admin } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (!admin) {
      await supabase.auth.signOut();
      setMessage("This account is not authorised as an administrator.");
      setLoading(false);
      return;
    }

    setLoggedIn(true);
    setLoading(false);
  }

  async function handlePublish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      let imageUrl = null;

      if (image) {
        const fileExt = image.name.split(".").pop();
        const fileName = `${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("products-images")
          .upload(fileName, image);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from("products-images")
          .getPublicUrl(fileName);

        imageUrl = data.publicUrl;
      }

      const { error } = await supabase.from("products").insert({
        name,
        description,
        price: Number(price),
        category,
        stock: Number(stock),
        delivery_fee: Number(deliveryFee),
        image_url: imageUrl,
        is_published: true,
      });

      if (error) throw error;

      setMessage("Product published successfully!");

      setName("");
      setDescription("");
      setPrice("");
      setCategory("");
      setStock("");
      setDeliveryFee("");
      setImage(null);
    } catch (error: unknown) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    }

    setLoading(false);
  }

  async function updateOrder(
    orderId: number,
    field: "order_status" | "payment_status",
    value: string
  ) {
    setOrderMessage("");

    const { error } = await supabase
      .from("orders")
      .update({ [field]: value })
      .eq("id", orderId);

    if (error) {
      setOrderMessage(error.message);
      return;
    }

    setOrderMessage(`Order #${orderId} updated successfully.`);
    await loadOrders();
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setLoggedIn(false);
    setOrders([]);
    setOrderItems([]);
    setMessage("You have logged out.");
  }

  if (checking) {
    return (
      <main className="p-10 text-center">
        Checking administrator access...
      </main>
    );
  }

  if (!loggedIn) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-100 p-6">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md space-y-5 rounded-xl bg-white p-8 shadow"
        >
          <h1 className="text-3xl font-extrabold text-black">
            MAC <span className="text-orange-500">STORE</span>
          </h1>

          <h2 className="text-xl font-bold text-black">Admin Login</h2>

          <input
            type="email"
            required
            placeholder="Admin email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border p-3 text-black"
          />

          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border p-3 text-black"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-orange-500 p-4 font-bold text-white"
          >
            {loading ? "Logging in..." : "Login"}
          </button>

          {message && (
            <p className="text-center text-sm text-red-600">{message}</p>
          )}
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto max-w-5xl space-y-10">

        {/* ADMIN HEADER */}
        <div className="rounded-xl bg-white p-8 shadow">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-2xl font-extrabold text-black">
              MAC <span className="text-orange-500">STORE ADMIN</span>
            </h1>

            <button
              onClick={handleLogout}
              className="rounded-lg bg-black px-4 py-2 font-bold text-white"
            >
              Logout
            </button>
          </div>
        </div>

        {/* PRODUCT MANAGEMENT */}
        <div className="rounded-xl bg-white p-8 shadow">
          <h2 className="mb-6 text-xl font-bold text-black">
            Add and Publish Product
          </h2>

          <form onSubmit={handlePublish} className="space-y-4">
            <input
              required
              placeholder="Product name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border p-3 text-black"
            />

            <textarea
              placeholder="Product description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border p-3 text-black"
            />

            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Price in GH₵"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full rounded-lg border p-3 text-black"
            />

            <input
              required
              placeholder="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border p-3 text-black"
            />

            <input
              required
              type="number"
              min="0"
              placeholder="Stock quantity"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="w-full rounded-lg border p-3 text-black"
            />

            <label className="block font-semibold text-black">
              Delivery Fee (GH₵)
            </label>

            <input
              required
              type="number"
              min="0"
              step="0.01"
              placeholder="Enter delivery fee in GH₵"
              value={deliveryFee}
              onChange={(e) => setDeliveryFee(e.target.value)}
              className="w-full rounded-lg border p-3 text-black"
            />

            <label className="block font-semibold text-black">
              Product image
            </label>

            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImage(e.target.files?.[0] || null)}
              className="w-full rounded-lg border p-3 text-black"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-orange-500 p-4 font-bold text-white"
            >
              {loading ? "Publishing..." : "Publish Product"}
            </button>
          </form>

          {message && (
            <p className="mt-5 text-center font-semibold text-green-700">
              {message}
            </p>
          )}
        </div>

        {/* ORDER MANAGEMENT */}
        <div className="rounded-xl bg-white p-8 shadow">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-2xl font-bold text-black">
              Customer Orders
            </h2>

            <button
              onClick={loadOrders}
              disabled={ordersLoading}
              className="rounded-lg bg-orange-500 px-5 py-3 font-bold text-white"
            >
              {ordersLoading ? "Loading..." : "Refresh Orders"}
            </button>
          </div>

          {orderMessage && (
            <p className="my-4 rounded-lg bg-gray-100 p-3 text-sm text-black">
              {orderMessage}
            </p>
          )}

          {ordersLoading && (
            <p className="mt-6 text-black">Loading customer orders...</p>
          )}

          {!ordersLoading && orders.length === 0 && (
            <p className="mt-6 text-gray-600">
              No customer orders found.
            </p>
          )}

          <div className="mt-6 space-y-6">
            {orders.map((order) => {
              const items = orderItems.filter(
                (item) => item.order_id === order.id
              );

              return (
                <div
                  key={order.id}
                  className="rounded-xl border border-gray-300 p-5"
                >
                  <div className="flex flex-wrap justify-between gap-3">
                    <h3 className="text-xl font-bold text-black">
                      Order #{order.id}
                    </h3>

                    <span className="text-sm text-gray-600">
                      {new Date(order.created_at).toLocaleString()}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 text-black">
                    <p><strong>Customer:</strong> {order.customer_name}</p>
                    <p><strong>Phone:</strong> {order.phone}</p>
                    <p><strong>Delivery address:</strong> {order.delivery_address}</p>
                    <p><strong>Payment method:</strong> {order.payment_method}</p>
                    <p>
                      <strong>Total:</strong> GH₵
                      {Number(order.total_amount).toFixed(2)}
                    </p>
                  </div>

                  <div className="mt-5">
                    <h4 className="font-bold text-black">Products ordered</h4>

                    {items.length === 0 ? (
                      <p className="mt-2 text-sm text-gray-500">
                        No order items found.
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {items.map((item) => (
                          <li
                            key={item.id}
                            className="rounded-lg bg-gray-100 p-3 text-black"
                          >
                            {item.product_name} — Quantity: {item.quantity}
                            {" — "}GH₵{Number(item.price).toFixed(2)} each
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block font-bold text-black">
                        Payment status
                      </label>

                      <select
                        value={order.payment_status}
                        onChange={(e) =>
                          updateOrder(
                            order.id,
                            "payment_status",
                            e.target.value
                          )
                        }
                        className="w-full rounded-lg border p-3 text-black"
                      >
                        <option value="pending">Pending</option>
                        <option value="paid">Paid</option>
                        <option value="failed">Failed</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block font-bold text-black">
                        Order status
                      </label>

                      <select
                        value={order.order_status}
                        onChange={(e) =>
                          updateOrder(
                            order.id,
                            "order_status",
                            e.target.value
                          )
                        }
                        className="w-full rounded-lg border p-3 text-black"
                      >
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </main>
  );
}