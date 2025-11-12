import { NextRequest, NextResponse } from "next/server";
import { db } from '@/firebase/admin';

// TEST ENDPOINT - Only use in development
// This manually activates a subscription for testing purposes
export async function POST(req: NextRequest) {
  try {
    // Only allow in development
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: "This endpoint is only available in development" },
        { status: 403 }
      );
    }

    const { userId, planId = 'pro' } = await req.json();

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    console.log('🧪 TEST: Manually activating subscription for user:', userId);

    // Create a test subscription
    const testSubscription = {
      userId,
      planId, // 'pro' or 'enterprise'
      status: 'active',
      stripeCustomerId: 'test_customer_' + userId,
      stripeSubscriptionId: 'test_sub_' + Date.now(),
      stripeProductId: planId === 'enterprise' ? 'prod_enterprise_test' : 'prod_pro_test',
      currentPeriodStart: new Date().toISOString(),
      currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.collection('subscriptions').doc(userId).set(testSubscription);

    console.log('✅ TEST: Subscription activated successfully');

    return NextResponse.json({
      success: true,
      message: 'Test subscription activated',
      subscription: testSubscription
    });

  } catch (error: any) {
    console.error("Error activating test subscription:", error);
    return NextResponse.json(
      { error: error.message || "Failed to activate subscription" },
      { status: 500 }
    );
  }
}

// GET endpoint to check subscription status
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    const subDoc = await db.collection('subscriptions').doc(userId).get();
    
    if (!subDoc.exists) {
      return NextResponse.json({
        exists: false,
        message: 'No subscription found'
      });
    }

    return NextResponse.json({
      exists: true,
      subscription: subDoc.data()
    });

  } catch (error: any) {
    console.error("Error checking subscription:", error);
    return NextResponse.json(
      { error: error.message || "Failed to check subscription" },
      { status: 500 }
    );
  }
}


