"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage(
        "If an account exists with this email, a password reset link will be sent. Please check your inbox."
      );
    }

    setLoading(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-5 rounded-xl bg-white p-8 shadow"
      >
        <h1 className="text-3xl font-extrabold text-black">
          MAC <span className="text-orange-500">STORE</span>
        </h1>

        <h2 className="text-xl font-bold text-black">
          Forgot Your Password?
        </h2>

        <p className="text-gray-600">
          Enter your registered email address and we will send you a password
          reset link.
        </p>

        <input
          type="email"
          required
          placeholder="Your email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border p-3 text-black"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-orange-500 p-4 font-bold text-white"
        >
          {loading ? "Sending..." : "Send Reset Link"}
        </button>

        {message && (
          <p className="text-center text-sm text-gray-700">{message}</p>
        )}

        <Link
          href="/login"
          className="block text-center text-sm font-bold text-orange-600"
        >
          Back to Login
        </Link>
      </form>
    </main>
  );
}