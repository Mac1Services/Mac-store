"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Your password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("The passwords do not match.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      setMessage(error.message);
    } else {
      setSuccess(true);
      setMessage("Your password has been changed successfully.");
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
          Create a New Password
        </h2>

        <p className="text-gray-600">
          Enter your new password below.
        </p>

        <input
          type="password"
          required
          minLength={8}
          placeholder="New password (at least 8 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border p-3 text-black"
        />

        <input
          type="password"
          required
          minLength={8}
          placeholder="Confirm new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full rounded-lg border p-3 text-black"
        />

        <button
          type="submit"
          disabled={loading || success}
          className="w-full rounded-lg bg-orange-500 p-4 font-bold text-white disabled:opacity-50"
        >
          {loading ? "Updating..." : "Change Password"}
        </button>

        {message && (
          <p className="text-center text-sm text-gray-700">
            {message}
          </p>
        )}

        {success && (
          <Link
            href="/login"
            className="block text-center font-bold text-orange-600"
          >
            Go to Login
          </Link>
        )}
      </form>
    </main>
  );
}