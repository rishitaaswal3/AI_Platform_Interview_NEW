import { NextRequest, NextResponse } from "next/server";
import { db } from '@/firebase/admin';
import { STRIPE_CONFIG } from '@/constants';

export async function POST(req: NextRequest) {
  try {
    const { sessionId, userId } = await req.json();

    if (!sessionId || !userId) {
      return NextResponse.json(
        { error: "Missing sessionId or userId" },
        { status: 400 }
      );
    }

    console.log('🔍 Verifying Stripe session:', { sessionId, userId });

    // Initialize Stripe
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

    // Retrieve the session
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    console.log('📋 Session details:', {
      paymentStatus: session.payment_status,
      status: session.status,
      customerId: session.customer,
      subscriptionId: session.subscription
    });

    if (session.payment_status !== 'paid') {
      return NextResponse.json(
        { error: "Payment not completed" },
        { status: 400 }
      );
    }

    // Check if subscription already exists
    const existingSubDoc = await db.collection('subscriptions').doc(userId).get();
    
    if (existingSubDoc.exists) {
      const existingData = existingSubDoc.data();
      if (existingData?.status === 'active' && existingData?.stripeSubscriptionId === session.subscription) {
        console.log('✅ Subscription already active');
        return NextResponse.json({ success: true, message: 'Subscription already active' });
      }
    }

    const planId = session.metadata?.planId || 'pro';
    const productId = session.metadata?.productId;

    // Get subscription details from Stripe
    let currentPeriodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    
    if (session.subscription) {
      try {
        const subscription = await stripe.subscriptions.retrieve(session.subscription);
        
        // Validate that current_period_end exists and is a valid timestamp
        if (subscription.current_period_end && typeof subscription.current_period_end === 'number') {
          const periodEndTimestamp = subscription.current_period_end * 1000;
          const periodEndDate = new Date(periodEndTimestamp);
          
          // Check if the date is valid
          if (!isNaN(periodEndDate.getTime())) {
            currentPeriodEnd = periodEndDate.toISOString();
          } else {
            console.warn('Invalid date from Stripe subscription.current_period_end:', subscription.current_period_end);
          }
        } else {
          console.warn('Missing or invalid subscription.current_period_end:', subscription.current_period_end);
        }
      } catch (error) {
        console.warn('Could not retrieve subscription details:', error);
      }
    }

    // Save/update subscription to Firestore
    await db.collection('subscriptions').doc(userId).set({
      userId,
      planId,
      status: 'active',
      stripeCustomerId: session.customer,
      stripeSubscriptionId: session.subscription,
      stripeProductId: productId,
      currentPeriodStart: new Date().toISOString(),
      currentPeriodEnd,
      createdAt: existingSubDoc.exists ? existingSubDoc.data()?.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }, { merge: true });

    console.log(`✅ Subscription activated for user ${userId} with plan ${planId}`);

    return NextResponse.json({
      success: true,
      subscription: {
        planId,
        status: 'active',
        currentPeriodEnd
      }
    });

  } catch (error: any) {
    console.error("Error verifying session:", error);
    return NextResponse.json(
      { error: error.message || "Failed to verify session" },
      { status: 500 }
    );
  }
}


