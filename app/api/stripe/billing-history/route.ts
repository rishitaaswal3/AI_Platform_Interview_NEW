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

    // Get user's subscription to find Stripe customer ID
    const subscriptionDoc = await db.collection("subscriptions").doc(userId).get();
    const subscriptionData = subscriptionDoc.data();

    if (!subscriptionData?.stripeCustomerId) {
      // No payment history for free users
      return NextResponse.json({ invoices: [] });
    }

    // Fetch invoices from Stripe
    const invoices = await stripe.invoices.list({
      customer: subscriptionData.stripeCustomerId,
      limit: 100,
    });

    // Format invoice data
    const billingHistory = invoices.data.map((invoice) => ({
      id: invoice.id,
      amount: invoice.amount_paid / 100, // Convert from cents
      currency: invoice.currency.toUpperCase(),
      status: invoice.status,
      date: new Date(invoice.created * 1000).toISOString(),
      invoicePdf: invoice.invoice_pdf,
      description: invoice.lines.data[0]?.description || 'Subscription payment',
      planName: invoice.lines.data[0]?.price?.nickname || 'Unknown plan',
    }));

    return NextResponse.json({ invoices: billingHistory });
  } catch (error: any) {
    console.error("Error fetching billing history:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch billing history" },
      { status: 500 }
    );
  }
}








