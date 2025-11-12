"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { getUserSubscription } from "@/lib/actions/subscription.action";

interface SubscriptionBadgeProps {
  userId: string;
  className?: string;
  showUpgrade?: boolean;
}

export default function SubscriptionBadge({
  userId,
  className = "",
  showUpgrade = true,
}: SubscriptionBadgeProps) {
  const [subscription, setSubscription] = useState<UserSubscription | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSubscription = async () => {
      try {
        const sub = await getUserSubscription(userId);
        setSubscription(sub);
      } catch (error) {
        console.error("Error fetching subscription:", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (userId) {
      fetchSubscription();
    }
  }, [userId]);

  if (isLoading) {
    return (
      <div className={`inline-flex items-center gap-2 ${className}`}>
        <div className="h-6 w-20 bg-gray-700 animate-pulse rounded-full"></div>
      </div>
    );
  }

  const planName = subscription?.planId || "free";
  const isActive = subscription?.status === "active";

  // Define badge colors based on plan
  const badgeColors = {
    free: "bg-gray-600 text-gray-200",
    pro: "bg-gradient-to-r from-emerald-500 to-blue-600 text-white",
    enterprise: "bg-gradient-to-r from-purple-600 to-pink-600 text-white",
  };

  const badgeClass =
    badgeColors[planName as keyof typeof badgeColors] || badgeColors.free;

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <span
        className={`px-3 py-1 rounded-full text-xs font-semibold uppercase ${badgeClass} shadow-lg`}
      >
        {planName === "free" ? "Free" : `${planName} Plan`}
      </span>

      {showUpgrade && planName === "free" && (
        <Link
          href="/pricing"
          className="px-3 py-1 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold rounded-full transition-all"
        >
          Upgrade
        </Link>
      )}

      {!isActive && planName !== "free" && (
        <span className="px-2 py-1 bg-red-500 text-white text-xs rounded-full">
          Inactive
        </span>
      )}
    </div>
  );
}

