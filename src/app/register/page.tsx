
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    if (password.length < 6) {
      setMessage("Password must be at least 6 characters.");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: "https://mac-store-seven.vercel.app/account",
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      setMessage(error.message);
    } else if (data.session) {
      window.location.href = "/account";
    } else {
      setMessage(
        "Account created! Please check your email to confirm your account, then log in."
      );
    }

    setLoading(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 p-6">
      <form
        onSubmit={handleRegister}
        className="w-full max-w-md space-y-5 rounded-xl bg-white p-8 shadow"
      >
        <h1 className="text-3xl font-extrabold text-black">
          1688FFR <span className="text-orange-500">STORE</span>
        </h1>

        <h2 className="text-xl font-bold text-black">
          Create Your Account
        </h2>

        <p className="text-gray-600">
          Register to keep track of your purchases.
        </p>

        <input
          type="text"
          required
          placeholder="Full name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full rounded-lg border p-3 text-black"
        />

        <input
          type="email"
          required
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border p-3 text-black"
        />

        <input
          type="password"
          required
          minLength={6}
          placeholder="Create password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border p-3 text-black"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-orange-500 p-4 font-bold text-white disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Create Account"}
        </button>

        {message && (
          <p className="text-sm text-center text-gray-700">
            {message}
          </p>
        )}

        <p className="text-center text-sm text-gray-600">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-orange-600">
            Login
          </Link>
        </p>

        <Link
          href="/"
          className="block text-center text-sm text-gray-500"
        >
          Back to Store
        </Link>
      </form>
    </main>
  );
}
