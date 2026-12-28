
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";

const categories = [
  "Phones & Electronics",
  "Fashion & Clothing",
  "Shoes & Bags",
  "Home & Appliances",
  "Beauty & Cosmetics",
  "Accessories",
];

type Product = {
  id: number;
  name: string;
  price: number;
  category: string;
  stock: string;
  delivery_fee: number;
  is_published: boolean;
  image_url: string | null;
  image_urls: string[] | null;
};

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

type Review = {
  id: number;
  product_id: number;
  user_id: string;
  rating: number;
  comment: string;
  created_at: string;
};

type CancellationRequest = {
  id: number;
  order_id: number;
  user_id: string;
  reason: string;
  status: string;
  admin_note: string | null;
  created_at: string;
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

  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [fileInputKey, setFileInputKey] = useState(0);

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productMessage, setProductMessage] = useState("");
  const [updatingProductId, setUpdatingProductId] =
    useState<number | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderMessage, setOrderMessage] = useState("");

  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");
  const [deletingReviewId, setDeletingReviewId] =
    useState<number | null>(null);
  const [reviewProductNames, setReviewProductNames] =
    useState<Record<number, string>>({});

  const [cancellationRequests, setCancellationRequests] =
    useState<CancellationRequest[]>([]);
  const [cancellationLoading, setCancellationLoading] = useState(false);
  const [cancellationMessage, setCancellationMessage] = useState("");
  const [reviewingRequestId, setReviewingRequestId] =
    useState<number | null>(null);
  const [adminNotes, setAdminNotes] = useState<Record<number, string>>({});

  useEffect(() => {
    const urls = images.map((file) => URL.createObjectURL(file));
    setImagePreviews(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [images]);

  useEffect(() => {
    async function checkAdmin() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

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
      loadProducts();
      loadReviews();
      loadCancellationRequests();
    }
  }, [loggedIn]);

  async function loadProducts() {
    setProductsLoading(true);
    setProductMessage("");

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setProductMessage(error.message);
    } else {
      setProducts((data || []) as Product[]);
    }

    setProductsLoading(false);
  }

  async function toggleProductPublication(product: Product) {
    const newStatus = !product.is_published;

    const confirmed = window.confirm(
      newStatus
        ? `Publish "${product.name}" on the store?`
        : `Unpublish "${product.name}" from the store?`
    );

    if (!confirmed) return;

    setUpdatingProductId(product.id);
    setProductMessage("");

    const { data, error } = await supabase
      .from("products")
      .update({ is_published: newStatus })
      .eq("id", product.id)
      .select("id");

    if (error) {
      setProductMessage(`Update failed: ${error.message}`);
    } else if (!data || data.length === 0) {
      setProductMessage(
        "Product was not updated. Please check administrator permissions."
      );
    } else {
      setProducts((current) =>
        current.map((item) =>
          item.id === product.id
            ? { ...item, is_published: newStatus }
            : item
        )
      );

      setProductMessage(
        `${product.name} ${
          newStatus ? "published" : "unpublished"
        } successfully.`
      );
    }

    setUpdatingProductId(null);
  }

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

  async function loadCancellationRequests() {
    setCancellationLoading(true);
    setCancellationMessage("");

    const { data, error } = await supabase
      .from("order_cancellation_requests")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setCancellationMessage(error.message);
    } else {
      setCancellationRequests(
        (data || []) as CancellationRequest[]
      );
    }

    setCancellationLoading(false);
  }

  async function reviewCancellationRequest(
    request: CancellationRequest,
    decision: "approved" | "rejected"
  ) {
    const action = decision === "approved" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} the cancellation request for Order #${request.order_id}?`
    );

    if (!confirmed) return;

    setReviewingRequestId(request.id);
    setCancellationMessage("");

    const { error } = await supabase.rpc(
      "review_order_cancellation",
      {
        p_request_id: request.id,
        p_decision: decision,
        p_admin_note: adminNotes[request.id]?.trim() || null,
      }
    );

    if (error) {
      setCancellationMessage(
        `Could not ${action} request: ${error.message}`
      );
      setReviewingRequestId(null);
      return;
    }

    setCancellationMessage(
      `Cancellation request for Order #${request.order_id} ${decision} successfully.`
    );

    await loadCancellationRequests();
    await loadOrders();

    setReviewingRequestId(null);
  }

  async function loadReviews() {
    setReviewsLoading(true);
    setReviewMessage("");

    const { data, error } = await supabase
      .from("product_reviews")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setReviewMessage(error.message);
      setReviewsLoading(false);
      return;
    }

    const loadedReviews = (data || []) as Review[];
    setReviews(loadedReviews);

    const { data: productData, error: productError } = await supabase
      .from("products")
      .select("id, name");

    if (productError) {
      setReviewMessage(productError.message);
    } else {
      const names: Record<number, string> = {};

      (productData || []).forEach((product) => {
        names[Number(product.id)] = product.name;
      });

      setReviewProductNames(names);
    }

    setReviewsLoading(false);
  }

  async function deleteReview(review: Review) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this customer review?"
    );

    if (!confirmed) return;

    setDeletingReviewId(review.id);
    setReviewMessage("");

    const { error } = await supabase
      .from("product_reviews")
      .delete()
      .eq("id", review.id);

    if (error) {
      setReviewMessage(error.message);
    } else {
      setReviews((current) =>
        current.filter((item) => item.id !== review.id)
      );

      setReviewMessage("Review deleted successfully.");
    }

    setDeletingReviewId(null);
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

  function removeSelectedImage(index: number) {
    setImages((current) => current.filter((_, i) => i !== index));
  }

  async function handlePublish(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const imageUrls: string[] = [];

      for (let i = 0; i < images.length; i++) {
        const file = images[i];
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        const fileName = `${Date.now()}-${i}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from("products-images")
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from("products-images")
          .getPublicUrl(fileName);

        imageUrls.push(data.publicUrl);
      }

      const { error } = await supabase.from("products").insert({
        name,
        description,
        price: Number(price),
        category,
        stock: stock.trim(),
        delivery_fee: Number(deliveryFee),
        image_url: imageUrls[0] || null,
        image_urls: imageUrls,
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
      setImages([]);
      setFileInputKey((current) => current + 1);

      await loadProducts();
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
    setProducts([]);
    setReviews([]);
    setReviewProductNames({});
    setCancellationRequests([]);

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
            1688FFR <span className="text-orange-500">STORE</span>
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
              1688FFR <span className="text-orange-500">STORE ADMIN</span>
            </h1>

            <button
              onClick={handleLogout}
              className="rounded-lg bg-black px-4 py-2 font-bold text-white"
            >
              Logout
            </button>
          </div>
        </div>

        {/* PRODUCT PUBLISHING */}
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

            <label className="block font-semibold text-black">
              Product Category
            </label>

            <select
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border bg-white p-3 text-black"
            >
              <option value="">Select Product Category</option>

              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <input
              required
              type="text"
              placeholder="Stock (e.g. 25 pieces, Available, S, M, L)"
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
              Product images (you can select multiple)
            </label>

            <input
              key={fileInputKey}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                const selected = Array.from(e.target.files || []);
                setImages((current) => [...current, ...selected]);
              }}
              className="w-full rounded-lg border p-3 text-black"
            />

            {images.length > 0 && (
              <div>
                <p className="mb-3 font-semibold text-black">
                  Selected images: {images.length}
                </p>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {imagePreviews.map((preview, index) => (
                    <div
                      key={`${images[index].name}-${index}`}
                      className="relative"
                    >
                      <img
                        src={preview}
                        alt={`Product preview ${index + 1}`}
                        className="h-32 w-full rounded-lg border object-cover"
                      />

                      <button
                        type="button"
                        onClick={() => removeSelectedImage(index)}
                        className="mt-2 w-full rounded-lg bg-red-600 px-2 py-2 text-sm font-bold text-white"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !category}
              className="w-full rounded-lg bg-orange-500 p-4 font-bold text-white disabled:opacity-50"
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

        {/* PRODUCT MANAGEMENT */}
        <div className="rounded-xl bg-white p-8 shadow">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-2xl font-bold text-black">
              Product Management
            </h2>

            <button
              onClick={loadProducts}
              disabled={productsLoading}
              className="rounded-lg bg-orange-500 px-5 py-3 font-bold text-white"
            >
              {productsLoading ? "Loading..." : "Refresh Products"}
            </button>
          </div>

          {productMessage && (
            <p className="my-4 rounded-lg bg-gray-100 p-3 text-sm text-black">
              {productMessage}
            </p>
          )}

          {productsLoading && (
            <p className="mt-5 text-black">Loading products...</p>
          )}

          {!productsLoading && products.length === 0 && (
            <p className="mt-5 text-gray-600">No products found.</p>
          )}

          <div className="mt-6 space-y-4">
            {products.map((product) => {
              const productImages =
                product.image_urls?.length
                  ? product.image_urls
                  : product.image_url
                    ? [product.image_url]
                    : [];

              return (
                <div
                  key={product.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-300 p-4"
                >
                  <div className="flex flex-wrap items-center gap-4">
                    {productImages.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {productImages.map((url, index) => (
                          <img
                            key={`${url}-${index}`}
                            src={url}
                            alt={`${product.name} image ${index + 1}`}
                            className="h-20 w-20 rounded-lg object-cover"
                          />
                        ))}
                      </div>
                    )}

                    <div className="text-black">
                      <h3 className="font-bold">{product.name}</h3>
                      <p>Product ID: {product.id}</p>
                      <p>Images: {productImages.length}</p>
                      <p>Price: GH₵{Number(product.price).toFixed(2)}</p>
                      <p>Category: {product.category}</p>
                      <p>Stock: {product.stock}</p>
                      <p>
                        Delivery fee: GH₵
                        {Number(product.delivery_fee).toFixed(2)}
                      </p>
                      <p>
                        Status:{" "}
                        {product.is_published ? "Published" : "Unpublished"}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => toggleProductPublication(product)}
                    disabled={updatingProductId === product.id}
                    className={`rounded-lg px-5 py-3 font-bold text-white disabled:opacity-50 ${
                      product.is_published ? "bg-red-600" : "bg-green-600"
                    }`}
                  >
                    {updatingProductId === product.id
                      ? "Updating..."
                      : product.is_published
                        ? "Unpublish Product"
                        : "Publish Product"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* CANCELLATION REQUEST MANAGEMENT */}
        <div className="rounded-xl bg-white p-8 shadow">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-2xl font-bold text-black">
              Order Cancellation Requests
            </h2>

            <button
              onClick={loadCancellationRequests}
              disabled={cancellationLoading}
              className="rounded-lg bg-orange-500 px-5 py-3 font-bold text-white disabled:opacity-50"
            >
              {cancellationLoading ? "Loading..." : "Refresh Requests"}
            </button>
          </div>

          {cancellationMessage && (
            <p className="my-4 rounded-lg bg-gray-100 p-3 text-sm font-semibold text-black">
              {cancellationMessage}
            </p>
          )}

          {cancellationLoading && (
            <p className="mt-5 text-black">
              Loading cancellation requests...
            </p>
          )}

          {!cancellationLoading && cancellationRequests.length === 0 && (
            <p className="mt-5 text-gray-600">
              No cancellation requests found.
            </p>
          )}

          <div className="mt-6 space-y-5">
            {cancellationRequests.map((request) => (
              <div
                key={request.id}
                className="rounded-xl border border-gray-300 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-xl font-bold text-black">
                    Order #{request.order_id}
                  </h3>

                  <span
                    className={`rounded-full px-3 py-1 text-sm font-bold ${
                      request.status === "pending"
                        ? "bg-yellow-100 text-yellow-800"
                        : request.status === "approved"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                    }`}
                  >
                    {request.status.toUpperCase()}
                  </span>
                </div>

                <div className="mt-4 space-y-2 text-black">
                  <p>
                    <strong>Customer ID:</strong> {request.user_id}
                  </p>

                  <p>
                    <strong>Reason:</strong>
                  </p>

                  <p className="whitespace-pre-wrap rounded-lg bg-gray-100 p-3">
                    {request.reason}
                  </p>

                  <p className="text-sm text-gray-500">
                    Submitted:{" "}
                    {new Date(request.created_at).toLocaleString()}
                  </p>

                  {request.admin_note && (
                    <p>
                      <strong>Admin note:</strong> {request.admin_note}
                    </p>
                  )}
                </div>

                {request.status === "pending" && (
                  <div className="mt-5 space-y-3">
                    <label className="block font-semibold text-black">
                      Note to customer (optional)
                    </label>

                    <textarea
                      value={adminNotes[request.id] || ""}
                      onChange={(e) =>
                        setAdminNotes((current) => ({
                          ...current,
                          [request.id]: e.target.value,
                        }))
                      }
                      placeholder="Enter an optional explanation..."
                      rows={3}
                      className="w-full rounded-lg border p-3 text-black"
                    />

                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() =>
                          reviewCancellationRequest(request, "approved")
                        }
                        disabled={reviewingRequestId === request.id}
                        className="rounded-lg bg-green-600 px-5 py-3 font-bold text-white disabled:opacity-50"
                      >
                        {reviewingRequestId === request.id
                          ? "Processing..."
                          : "Approve Request"}
                      </button>

                      <button
                        onClick={() =>
                          reviewCancellationRequest(request, "rejected")
                        }
                        disabled={reviewingRequestId === request.id}
                        className="rounded-lg bg-red-600 px-5 py-3 font-bold text-white disabled:opacity-50"
                      >
                        {reviewingRequestId === request.id
                          ? "Processing..."
                          : "Reject Request"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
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
                    <p>
                      <strong>Customer:</strong> {order.customer_name}
                    </p>
                    <p>
                      <strong>Phone:</strong> {order.phone}
                    </p>
                    <p>
                      <strong>Delivery address:</strong>{" "}
                      {order.delivery_address}
                    </p>
                    <p>
                      <strong>Payment method:</strong> {order.payment_method}
                    </p>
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

        {/* CUSTOMER REVIEW MANAGEMENT */}
        <div className="rounded-xl bg-white p-8 shadow">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-2xl font-bold text-black">
              Customer Reviews
            </h2>

            <button
              onClick={loadReviews}
              disabled={reviewsLoading}
              className="rounded-lg bg-orange-500 px-5 py-3 font-bold text-white disabled:opacity-50"
            >
              {reviewsLoading ? "Loading..." : "Refresh Reviews"}
            </button>
          </div>

          {reviewMessage && (
            <p className="my-4 rounded-lg bg-gray-100 p-3 text-sm text-black">
              {reviewMessage}
            </p>
          )}

          {reviewsLoading && (
            <p className="mt-5 text-black">
              Loading customer reviews...
            </p>
          )}

          {!reviewsLoading && reviews.length === 0 && (
            <p className="mt-5 text-gray-600">
              No customer reviews found.
            </p>
          )}

          <div className="mt-6 space-y-4">
            {reviews.map((review) => (
              <div
                key={review.id}
                className="rounded-xl border border-gray-300 p-5"
              >
                <h3 className="font-bold text-black">
                  {reviewProductNames[review.product_id] ||
                    `Product #${review.product_id}`}
                </h3>

                <p className="mt-2 text-yellow-500">
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </p>

                <p className="mt-2 whitespace-pre-wrap text-black">
                  {review.comment}
                </p>

                <p className="mt-3 break-all text-sm text-gray-500">
                  Customer ID: {review.user_id}
                </p>

                <p className="text-sm text-gray-500">
                  {new Date(review.created_at).toLocaleString()}
                </p>

                <button
                  onClick={() => deleteReview(review)}
                  disabled={deletingReviewId === review.id}
                  className="mt-4 rounded-lg bg-red-600 px-5 py-3 font-bold text-white disabled:opacity-50"
                >
                  {deletingReviewId === review.id
                    ? "Deleting..."
                    : "Delete Review"}
                </button>
              </div>
            ))}
          </div>
        </div>

      </div>
    </main>
  );
}
