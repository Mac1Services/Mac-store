
import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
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

    // Read the original request body for signature verification.
    const rawBody = await request.text();
    const signature = request.headers.get("x-paystack-signature");

    if (!signature) {
      return NextResponse.json(
        { error: "Missing Paystack signature." },
        { status: 401 }
      );
    }

    // Verify that this request genuinely came from Paystack.
    const expectedSignature = createHmac("sha512", secretKey)
      .update(rawBody)
      .digest("hex");

    const receivedBuffer = Buffer.from(signature, "hex");
    const expectedBuffer = Buffer.from(expectedSignature, "hex");

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    const event = JSON.parse(rawBody);

    // We only process successful payments.
    if (event.event !== "charge.success" || !event.data) {
      return NextResponse.json({ received: true });
    }

    const payment = event.data;
    const reference = String(payment.reference || "").trim();

    if (!reference) {
      return NextResponse.json(
        { error: "Missing payment reference." },
        { status: 400 }
      );
    }

    // Find the order linked to this payment.
    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .select(
        "id, total_amount, payment_status, payment_method, payment_reference"
      )
      .eq("payment_reference", reference)
      .single();

    if (orderError || !order) {
      console.error("Webhook order lookup failed:", orderError);

      return NextResponse.json(
        { error: "Matching order not found." },
        { status: 404 }
      );
    }

    // Do not process an order that was not paid online.
    if (!["momo", "card"].includes(order.payment_method)) {
      return NextResponse.json(
        { error: "This order does not use online payment." },
        { status: 400 }
      );
    }

    // Check that the payment matches the order amount and currency.
    const expectedAmount = Math.round(
      Number(order.total_amount) * 100
    );

    if (
      payment.status !== "success" ||
      Number(payment.amount) !== expectedAmount ||
      payment.currency !== "GHS" ||
      payment.reference !== order.payment_reference
    ) {
      return NextResponse.json(
        { error: "Payment details do not match the order." },
        { status: 400 }
      );
    }

    // Avoid updating an order that has already been paid.
    if (order.payment_status === "paid") {
      return NextResponse.json({
        received: true,
        message: "Payment was already confirmed.",
      });
    }

    if (order.payment_status !== "pending") {
      return NextResponse.json(
        { error: "Order is not awaiting payment." },
        { status: 400 }
      );
    }

    // Mark the order as paid.
    const { data: updatedOrder, error: updateError } =
      await supabaseAdmin
        .from("orders")
        .update({ payment_status: "paid" })
        .eq("id", order.id)
        .eq("payment_status", "pending")
        .select("id")
        .single();

    if (updateError || !updatedOrder) {
      // Check whether another request already updated the order.
      const { data: latestOrder } = await supabaseAdmin
        .from("orders")
        .select("payment_status")
        .eq("id", order.id)
        .single();

      if (latestOrder?.payment_status === "paid") {
        return NextResponse.json({
          received: true,
          message: "Payment was already confirmed.",
        });
      }

      console.error("Webhook order update failed:", updateError);

      return NextResponse.json(
        { error: "Could not update order payment status." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      received: true,
      message: "Payment successfully confirmed.",
      orderId: updatedOrder.id,
    });
  } catch (error) {
    console.error("Paystack webhook error:", error);

    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
