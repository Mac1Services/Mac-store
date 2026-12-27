
"use client";

import { useEffect, useState, type FormEvent } from "react";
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

type Review = {
  id: number;
  product_id: number;
  user_id: string;
  rating: number;
  comment: string;
  created_at: string;
};

export default function ProductDetailsPage() {
  const params = useParams();
  const productId = Array.isArray(params.id) ? params.id[0] : params.id;

  const { addToCart, items } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(0);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [userId, setUserId] = useState("");
  const [authLoading, setAuthLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const cartCount = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  async function loadReviews(id: number) {
    const { data, error } = await supabase
      .from("product_reviews")
      .select("*")
      .eq("product_id", id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Could not load reviews:", error.message);
      return;
    }

    const loadedReviews = (data || []) as Review[];
    setReviews(loadedReviews);

    const ownReview = loadedReviews.find(
      (review) => review.user_id === userId
    );

    if (ownReview) {
      setRating(ownReview.rating);
      setComment(ownReview.comment);
    }
  }

  useEffect(() => {
    async function loadProduct() {
      if (!productId) {
        setLoading(false);
        return;
      }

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

  useEffect(() => {
    async function loadCustomerAndReviews() {
      if (!productId) return;

      const { data } = await supabase.auth.getUser();
      const currentUserId = data.user?.id || "";

      setUserId(currentUserId);

      const { data: reviewData, error: reviewError } = await supabase
        .from("product_reviews")
        .select("*")
        .eq("product_id", Number(productId))
        .order("created_at", { ascending: false });

      if (reviewError) {
        console.error("Could not load reviews:", reviewError.message);
      } else {
        const loadedReviews = (reviewData || []) as Review[];
        setReviews(loadedReviews);

        const ownReview = loadedReviews.find(
          (review) => review.user_id === currentUserId
        );

        if (ownReview) {
          setRating(ownReview.rating);
          setComment(ownReview.comment);
        }
      }

      setAuthLoading(false);
    }

    loadCustomerAndReviews();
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

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((total, review) => total + review.rating, 0) /
        reviews.length
      : 0;

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setReviewMessage("");

    if (!userId) {
      setReviewMessage("Please log in before writing a review.");
      return;
    }

    if (!comment.trim()) {
      setReviewMessage("Please write a comment.");
      return;
    }

    if (!product) return;

    setSubmittingReview(true);

    const { error } = await supabase
      .from("product_reviews")
      .upsert(
        {
          product_id: product.id,
          user_id: userId,
          rating,
          comment: comment.trim(),
        },
        {
          onConflict: "product_id,user_id",
        }
      );

    if (error) {
      setReviewMessage("Could not submit your review: " + error.message);
    } else {
      setReviewMessage("Your review has been saved successfully!");
      await loadReviews(product.id);
    }

    setSubmittingReview(false);
  }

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
          <>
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

            <section className="mt-10 rounded-2xl bg-white p-5 shadow sm:p-8">
              <h2 className="text-2xl font-bold text-black">
                Customer Reviews
              </h2>

              <div className="mt-3">
                {reviews.length > 0 ? (
                  <p className="text-gray-600">
                    <span className="font-bold text-orange-600">
                      {averageRating.toFixed(1)} / 5
                    </span>
                    {" "}⭐ — {reviews.length} review(s)
                  </p>
                ) : (
                  <p className="text-gray-500">
                    No reviews yet. Be the first to review this product!
                  </p>
                )}
              </div>

              <div className="mt-8 border-t pt-6">
                <h3 className="text-xl font-bold text-black">
                  Write a Review
                </h3>

                {authLoading ? (
                  <p className="mt-3 text-gray-500">
                    Checking your login...
                  </p>
                ) : userId ? (
                  <form onSubmit={submitReview} className="mt-4 space-y-4">
                    <div>
                      <label className="mb-2 block font-semibold text-gray-700">
                        Your Rating
                      </label>

                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            className={`text-3xl ${
                              star <= rating
                                ? "text-yellow-400"
                                : "text-gray-300"
                            }`}
                            aria-label={`${star} stars`}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="review-comment"
                        className="mb-2 block font-semibold text-gray-700"
                      >
                        Your Comment
                      </label>

                      <textarea
                        id="review-comment"
                        value={comment}
                        onChange={(event) => setComment(event.target.value)}
                        rows={4}
                        maxLength={2000}
                        placeholder="Share your experience with this product..."
                        className="w-full rounded-xl border border-gray-300 p-4 text-black outline-none focus:border-orange-500"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="rounded-xl bg-orange-500 px-6 py-3 font-bold text-white hover:bg-orange-600 disabled:opacity-50"
                    >
                      {submittingReview ? "Saving..." : "Submit Review"}
                    </button>
                  </form>
                ) : (
                  <p className="mt-3 text-gray-600">
                    Please{" "}
                    <Link
                      href={`/login?next=${encodeURIComponent(`/products/${product.id}`)}`}
                      className="font-bold text-orange-600 underline"
                    >
                      log in
                    </Link>
                    {" "}to write a review.
                  </p>
                )}

                {reviewMessage && (
                  <p className="mt-4 font-semibold text-orange-600">
                    {reviewMessage}
                  </p>
                )}
              </div>

              <div className="mt-8 border-t pt-6">
                <h3 className="mb-5 text-xl font-bold text-black">
                  What Customers Are Saying
                </h3>

                {reviews.length === 0 ? (
                  <p className="text-gray-500">
                    Customer comments will appear here.
                  </p>
                ) : (
                  <div className="space-y-5">
                    {reviews.map((review) => (
                      <article
                        key={review.id}
                        className="rounded-xl border border-gray-200 p-4"
                      >
                        <p className="text-xl text-yellow-400">
                          {"★".repeat(review.rating)}
                          <span className="text-gray-300">
                            {"★".repeat(5 - review.rating)}
                          </span>
                        </p>

                        <p className="mt-2 whitespace-pre-wrap text-gray-700">
                          {review.comment}
                        </p>

                        <p className="mt-3 text-xs text-gray-400">
                          {new Date(review.created_at).toLocaleDateString()}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
