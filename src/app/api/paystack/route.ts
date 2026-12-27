
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: NextRequest) {
  let orderId: number | null = null;
  let reference: string | null = null;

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

    if (authError || !user || !user.email) {
      return NextResponse.json(
        { error: "Your login session is invalid." },
        { status: 401 }
      );
    }

    const body = await request.json();

    orderId = Number(body.orderId);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        { error: "Invalid order ID." },
        { status: 400 }
      );
    }

    const { data: order, error: orderError } =
      await supabaseAdmin
        .from("orders")
        .select(
          "id, user_id, total_amount, payment_method, payment_status, payment_reference"
        )
        .eq("id", orderId)
        .eq("user_id", user.id)
        .single();

    console.error("Order lookup error:", orderError);

    if (orderError || !order) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    if (order.payment_status !== "pending") {
      return NextResponse.json(
        { error: "This order is not awaiting payment." },
        { status: 400 }
      );
    }

    if (!["momo", "card"].includes(order.payment_method)) {
      return NextResponse.json(
        { error: "Invalid online payment method." },
        { status: 400 }
      );
    }

    if (order.payment_reference) {
      return NextResponse.json(
        {
          error:
            "A payment has already been started for this order.",
        },
        { status: 409 }
      );
    }

    const amount = Math.round(
      Number(order.total_amount) * 100
    );

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Invalid order amount." },
        { status: 400 }
      );
    }

    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL ||
      new URL(request.url).origin;

    reference = `1688FFR-${order.id}-${crypto.randomUUID()}`;

    const { data: updatedOrder, error: updateError } =
      await supabaseAdmin
        .from("orders")
        .update({ payment_reference: reference })
        .eq("id", order.id)
        .eq("user_id", user.id)
        .is("payment_reference", null)
        .select("id")
        .single();

    if (updateError || !updatedOrder) {
      console.error("Order update error:", updateError);

      return NextResponse.json(
        {
          error:
            "Unable to prepare payment. Please try again.",
        },
        { status: 409 }
      );
    }

    let endpoint: string;
    let payload: Record<string, unknown>;

    if (order.payment_method === "card") {
      endpoint =
        "https://api.paystack.co/transaction/initialize";

      payload = {
        email: user.email,
        amount,
        currency: "GHS",
        reference,
        channels: ["card"],
        callback_url: `${siteUrl}/checkout`,
        metadata: {
          order_id: order.id,
          customer_id: user.id,
        },
      };
    } else {
      const phone = String(body.phone || "").trim();
      const provider = String(body.provider || "").trim();

      const allowedProviders = ["mtn", "atl", "vod"];

      if (!/^\+?[0-9]{10,15}$/.test(phone)) {
        await supabaseAdmin
          .from("orders")
          .update({ payment_reference: null })
          .eq("id", order.id)
          .eq("payment_reference", reference);

        return NextResponse.json(
          {
            error:
              "Enter a valid Mobile Money phone number.",
          },
          { status: 400 }
        );
      }

      if (!allowedProviders.includes(provider)) {
        await supabaseAdmin
          .from("orders")
          .update({ payment_reference: null })
          .eq("id", order.id)
          .eq("payment_reference", reference);

        return NextResponse.json(
          {
            error:
              "Select a valid Mobile Money network.",
          },
          { status: 400 }
        );
      }

      endpoint = "https://api.paystack.co/charge";

      payload = {
        email: user.email,
        amount,
        currency: "GHS",
        reference,
        mobile_money: {
          phone,
          provider,
        },
        metadata: {
          order_id: order.id,
          customer_id: user.id,
        },
      };
    }

    const paystackResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    const result = await paystackResponse.json();

    if (
      !paystackResponse.ok ||
      !result.status ||
      !result.data
    ) {
      await supabaseAdmin
        .from("orders")
        .update({ payment_reference: null })
        .eq("id", order.id)
        .eq("payment_reference", reference);

      return NextResponse.json(
        {
          error:
            result.message ||
            "Paystack could not start payment.",
        },
        { status: 502 }
      );
    }

    if (order.payment_method === "card") {
      return NextResponse.json({
        type: "card",
        authorization_url: result.data.authorization_url,
        reference: result.data.reference,
      });
    }

    return NextResponse.json({
      type: "momo",
      reference: result.data.reference,
      paymentStatus: result.data.status,
      displayText:
        result.data.display_text ||
        "Please check your phone and approve the Mobile Money payment.",
      message: result.message,
    });
  } catch (error) {
    console.error("Payment initialization error:", error);

    if (orderId && reference) {
      await supabaseAdmin
        .from("orders")
        .update({ payment_reference: null })
        .eq("id", orderId)
        .eq("payment_reference", reference);
    }

    return NextResponse.json(
      {
        error:
          "Something went wrong while starting payment.",
      },
      { status: 500 }
    );
  }
}
