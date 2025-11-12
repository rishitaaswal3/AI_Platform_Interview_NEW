"use server";

import { db } from "@/firebase/admin";

/**
 * Get user subscription status
 */
export async function getUserSubscription(
  userId: string
): Promise<UserSubscription | null> {
  try {
    const subscriptionDoc = await db
      .collection("subscriptions")
      .doc(userId)
      .get();

    if (!subscriptionDoc.exists) {
      return null;
    }

    return subscriptionDoc.data() as UserSubscription;
  } catch (error) {
    console.error("Error getting subscription:", error);
    return null;
  }
}

/**
 * Check if user has an active subscription
 */
export async function hasActiveSubscription(userId: string): Promise<boolean> {
  try {
    const subscription = await getUserSubscription(userId);

    if (!subscription) {
      return false;
    }

    // Check if subscription is active and not expired
    if (subscription.status !== "active") {
      return false;
    }

    const now = new Date();
    const endDate = new Date(subscription.currentPeriodEnd);

    return now < endDate;
  } catch (error) {
    console.error("Error checking subscription:", error);
    return false;
  }
}

/**
 * Check if user can download PDFs (requires Pro or Enterprise plan)
 */
export async function canDownloadPDF(userId: string): Promise<boolean> {
  try {
    const subscription = await getUserSubscription(userId);

    if (!subscription) {
      return false;
    }

    // Only Pro and Enterprise plans can download PDFs
    const allowedPlans = ["pro", "enterprise"];
    return (
      allowedPlans.includes(subscription.planId) &&
      subscription.status === "active"
    );
  } catch (error) {
    console.error("Error checking PDF download permission:", error);
    return false;
  }
}

/**
 * Get interview count for current month (for free tier limits)
 */
export async function getMonthlyInterviewCount(userId: string): Promise<number> {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const interviewsSnapshot = await db
      .collection("interviews")
      .where("userId", "==", userId)
      .where("createdAt", ">=", startOfMonth.toISOString())
      .get();

    return interviewsSnapshot.size;
  } catch (error) {
    console.error("Error getting interview count:", error);
    return 0;
  }
}

/**
 * Check if user can create a new interview
 */
export async function canCreateInterview(userId: string): Promise<{
  allowed: boolean;
  reason?: string;
}> {
  try {
    const subscription = await getUserSubscription(userId);

    // If user has active paid subscription, allow unlimited
    if (subscription && subscription.status === "active" && subscription.planId !== "free") {
      return { allowed: true };
    }

    // For free tier, check monthly limit
    const count = await getMonthlyInterviewCount(userId);
    const freeLimit = 3;

    if (count >= freeLimit) {
      return {
        allowed: false,
        reason: `Free plan limit reached (${freeLimit} interviews per month). Upgrade to Pro for unlimited interviews.`,
      };
    }

    return { allowed: true };
  } catch (error) {
    console.error("Error checking interview creation:", error);
    return {
      allowed: false,
      reason: "Error checking permissions. Please try again.",
    };
  }
}

/**
 * Create or update subscription
 */
export async function updateSubscription(
  subscription: UserSubscription
): Promise<void> {
  try {
    await db
      .collection("subscriptions")
      .doc(subscription.userId)
      .set(
        {
          ...subscription,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
  } catch (error) {
    console.error("Error updating subscription:", error);
    throw new Error("Failed to update subscription");
  }
}

/**
 * Cancel subscription
 */
export async function cancelSubscription(userId: string): Promise<void> {
  try {
    await db.collection("subscriptions").doc(userId).update({
      status: "cancelled",
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error cancelling subscription:", error);
    throw new Error("Failed to cancel subscription");
  }
}

