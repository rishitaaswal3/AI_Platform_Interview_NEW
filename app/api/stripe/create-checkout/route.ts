import { NextRequest, NextResponse } from "next/server";
import { STRIPE_CONFIG } from "@/constants";

export async function POST(req: NextRequest) {
  try {
    const { planId, priceId, userId } = await req.json();

    if (!userId || !priceId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Validate the plan and price IDs
    const validPlans = ["pro", "enterprise"];
    if (!validPlans.includes(planId)) {
      return NextResponse.json(
        { error: "Invalid plan selected" },
        { status: 400 }
      );
    }

    // Verify price ID matches the product configuration
    const expectedPriceId = STRIPE_CONFIG.products[planId as keyof typeof STRIPE_CONFIG.products]?.priceId;
    if (priceId !== expectedPriceId) {
      return NextResponse.json(
        { error: "Invalid price ID for the selected plan" },
        { status: 400 }
      );
    }

    // Initialize Stripe with your secret key
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${process.env.NEXT_PUBLIC_BASE_URL}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/pricing`,
      client_reference_id: userId,
      metadata: {
        userId,
        planId,
        productId: STRIPE_CONFIG.products[planId as keyof typeof STRIPE_CONFIG.products].productId,
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (error: any) {
    console.error("Checkout error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create checkout session" },
      { status: 500 }
    );
  }
}

