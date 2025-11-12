import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { db } from '@/firebase/admin';
import { STRIPE_CONFIG } from '@/constants';

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const headersList = await headers();
    const signature = headersList.get("stripe-signature");

    if (!signature) {
      return NextResponse.json(
        { error: "Missing stripe signature" },
        { status: 400 }
      );
    }

    // Initialize Stripe and verify webhook signature
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message);
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object;
        // Save subscription to database
        await handleCheckoutComplete(session);
        break;

      case 'customer.subscription.updated':
        const subscription = event.data.object;
        // Update subscription in database
        await handleSubscriptionUpdate(subscription);
        break;

      case 'customer.subscription.deleted':
        const deletedSubscription = event.data.object;
        // Mark subscription as cancelled in database
        await handleSubscriptionCancelled(deletedSubscription);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error("Webhook error:", error);
    return NextResponse.json(
      { error: error.message || "Webhook processing failed" },
      { status: 500 }
    );
  }
}

// Helper functions to update database
async function handleCheckoutComplete(session: any) {
  try {
    const { client_reference_id: userId, metadata, customer, subscription: subscriptionId } = session;
    
    if (!userId) {
      console.error('No userId in checkout session');
      return;
    }

    const planId = metadata.planId;
    const productId = metadata.productId;

    console.log('Processing checkout completion:', {
      userId,
      planId,
      productId,
      customer,
      subscriptionId
    });

    // Verify product ID matches expected configuration
    const expectedProductId = STRIPE_CONFIG.products[planId]?.productId;
    if (productId !== expectedProductId) {
      console.warn(`Product ID mismatch: expected ${expectedProductId}, got ${productId}`);
    }
    
    // Save subscription to Firestore
    await db.collection('subscriptions').doc(userId).set({
      userId,
      planId: metadata.planId,
      status: 'active',
      stripeCustomerId: customer,
      stripeSubscriptionId: subscriptionId,
      stripeProductId: productId,
      currentPeriodStart: new Date().toISOString(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    console.log(`Subscription created for user ${userId} with plan ${planId}`);
  } catch (error) {
    console.error('Error handling checkout complete:', error);
    throw error;
  }
}

async function handleSubscriptionUpdate(subscription: any) {
  try {
    const { customer, status, current_period_end } = subscription;
    
    // Find user by Stripe customer ID
    const subscriptionsSnapshot = await db
      .collection('subscriptions')
      .where('stripeCustomerId', '==', customer)
      .limit(1)
      .get();

    if (subscriptionsSnapshot.empty) {
      console.error(`No subscription found for customer ${customer}`);
      return;
    }

    const userId = subscriptionsSnapshot.docs[0].id;
    
    await db.collection('subscriptions').doc(userId).update({
      status,
      currentPeriodEnd: new Date(current_period_end * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
    });

    console.log(`Subscription updated for user ${userId}, status: ${status}`);
  } catch (error) {
    console.error('Error handling subscription update:', error);
    throw error;
  }
}

async function handleSubscriptionCancelled(subscription: any) {
  try {
    const { customer } = subscription;
    
    // Find user by Stripe customer ID
    const subscriptionsSnapshot = await db
      .collection('subscriptions')
      .where('stripeCustomerId', '==', customer)
      .limit(1)
      .get();

    if (subscriptionsSnapshot.empty) {
      console.error(`No subscription found for customer ${customer}`);
      return;
    }

    const userId = subscriptionsSnapshot.docs[0].id;
    
    await db.collection('subscriptions').doc(userId).update({
      status: 'cancelled',
      updatedAt: new Date().toISOString(),
    });

    console.log(`Subscription cancelled for user ${userId}`);
  } catch (error) {
    console.error('Error handling subscription cancellation:', error);
    throw error;
  }
}

