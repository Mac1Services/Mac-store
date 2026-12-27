
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: NextRequest) {
  try {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;

    if (!secretKey) {
      return NextResponse.json(
        { error: "Paystack is not configured." },
        { status: 500 }
      );
    }

    const authHeader = request.headers.get("authorization");
    const token = authHeader?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return NextResponse.json(
        { error: "Please log in first." },
        { status: 401 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Your login session is invalid. Please log in again." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const reference = String(body.reference || "").trim();

    if (!reference) {
      return NextResponse.json(
        { error: "Payment reference is required." },
        { status: 400 }
      );
    }

    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .select(
        "id, user_id, total_amount, payment_status, payment_reference"
      )
      .eq("payment_reference", reference)
      .eq("user_id", user.id)
      .single();

    if (orderError || !order) {
      return NextResponse.json(
        { error: "No matching order was found for this payment." },
        { status: 404 }
      );
    }

    if (order.payment_status === "paid") {
      return NextResponse.json({
        success: true,
        message: "Payment has already been confirmed.",
        orderId: order.id,
      });
    }

    if (order.payment_status !== "pending") {
      return NextResponse.json(
        { error: "This order is not awaiting payment." },
        { status: 400 }
      );
    }

    const verifyResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );

    const verification = await verifyResponse.json();

    if (!verifyResponse.ok || !verification.status || !verification.data) {
      return NextResponse.json(
        {
          success: false,
          message:
            verification.message ||
            "Unable to verify payment. Please try again.",
        },
        { status: 502 }
      );
    }

    const payment = verification.data;
    const expectedAmount = Math.round(
      Number(order.total_amount) * 100
    );

    if (
      payment.reference !== reference ||
      Number(payment.amount) !== expectedAmount ||
      payment.currency !== "GHS"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Payment details do not match this order.",
        },
        { status: 400 }
      );
    }

    if (payment.status !== "success") {
      return NextResponse.json({
        success: false,
        message:
          "Payment has not been confirmed yet. Please approve the payment on your phone and try again.",
      });
    }

    const { data: updatedOrder, error: updateError } =
      await supabaseAdmin
        .from("orders")
        .update({ payment_status: "paid" })
        .eq("id", order.id)
        .eq("user_id", user.id)
        .eq("payment_status", "pending")
        .select("id")
        .single();

    if (updateError) {
      // Another verification may already have marked this order as paid.
      const { data: latestOrder } = await supabaseAdmin
        .from("orders")
        .select("id, payment_status")
        .eq("id", order.id)
        .eq("user_id", user.id)
        .single();

      if (latestOrder?.payment_status === "paid") {
        return NextResponse.json({
          success: true,
          message: "Payment has been confirmed.",
          orderId: latestOrder.id,
        });
      }

      console.error("Order payment update error:", updateError);

      return NextResponse.json(
        { error: "Payment was verified but the order could not be updated." },
        { status: 500 }
      );
    }

    if (!updatedOrder) {
      return NextResponse.json(
        { error: "Unable to update the order payment status." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Payment successfully confirmed.",
      orderId: updatedOrder.id,
    });
  } catch (error) {
    console.error("Payment verification error:", error);

    return NextResponse.json(
      { error: "Something went wrong while verifying payment." },
      { status: 500 }
    );
  }
}
