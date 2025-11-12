import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { db } from "@/firebase/admin";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2023-10-16",
});

export async function POST(req: NextRequest) {
  try {
    const { userId } = await req.json();

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Get user's subscription
    const subscriptionDoc = await db.collection("subscriptions").doc(userId).get();
    const subscriptionData = subscriptionDoc.data();

    if (!subscriptionData?.stripeSubscriptionId) {
      return NextResponse.json(
        { error: "No active subscription found" },
        { status: 404 }
      );
    }

    // Cancel the subscription at period end (so user retains access until renewal date)
    const canceledSubscription = await stripe.subscriptions.update(
      subscriptionData.stripeSubscriptionId,
      {
        cancel_at_period_end: true,
      }
    );

    // Update subscription status in Firestore
    await db.collection("subscriptions").doc(userId).update({
      status: "canceling",
      cancelAtPeriodEnd: true,
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      message: "Subscription will be canceled at the end of the billing period",
      cancelAt: new Date(canceledSubscription.current_period_end * 1000).toISOString(),
    });
  } catch (error: any) {
    console.error("Error canceling subscription:", error);
    return NextResponse.json(
      { error: error.message || "Failed to cancel subscription" },
      { status: 500 }
    );
  }
}








