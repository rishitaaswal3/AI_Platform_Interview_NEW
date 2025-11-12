"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { auth } from "@/firebase/client";
import { onAuthStateChanged } from "firebase/auth";
import { subscriptionPlans } from "@/constants";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function PricingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);
  const [returnUrl, setReturnUrl] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          id: firebaseUser.uid,
          email: firebaseUser.email,
        });
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Read returnUrl from query params
  useEffect(() => {
    const returnUrlParam = searchParams.get('returnUrl');
    if (returnUrlParam) {
      setReturnUrl(decodeURIComponent(returnUrlParam));
      console.log("📍 Return URL set:", decodeURIComponent(returnUrlParam));
    }
  }, [searchParams]);

  const handleSubscribe = async (planId: string, priceId?: string) => {
    if (!user) {
      toast.error("Please sign in to subscribe");
      router.push("/sign-in");
      return;
    }

    if (planId === "free") {
      toast.info("You're already on the free plan!");
      return;
    }

    setLoadingPlanId(planId);

    try {
      // Call API to create Stripe checkout session
      const response = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          planId,
          priceId,
          userId: user.id,
          returnUrl: returnUrl || undefined,
        }),
      });

      const data = await response.json();

      if (data.url) {
        // Redirect to Stripe checkout
        window.location.href = data.url;
      } else {
        throw new Error(data.error || "Failed to create checkout session");
      }
    } catch (error: any) {
      console.error("Subscription error:", error);
      toast.error(error.message || "Failed to start subscription");
    } finally {
      setLoadingPlanId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-t-2 border-emerald-500 mx-auto mb-4"></div>
          <p className="text-gray-400 text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white py-16 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-emerald-400 via-blue-500 to-purple-600 bg-clip-text text-transparent">
            Choose Your Plan
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            Unlock the full potential of AI-powered interview preparation. Start free, upgrade anytime.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {subscriptionPlans.map((plan) => (
            <div
              key={plan.id}
              className={`relative rounded-3xl p-8 backdrop-blur-sm transition-all duration-300 hover:scale-105 ${
                plan.popular
                  ? "bg-gradient-to-br from-emerald-500/20 to-blue-600/20 border-2 border-emerald-500/50 shadow-2xl shadow-emerald-500/20"
                  : "bg-gray-800/60 border border-gray-700/50"
              }`}
            >
              {/* Popular Badge */}
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-gradient-to-r from-emerald-500 to-blue-600 text-white px-6 py-2 rounded-full text-sm font-semibold shadow-lg">
                    Most Popular
                  </span>
                </div>
              )}

              {/* Plan Name */}
              <h3 className="text-2xl font-bold mb-4">{plan.name}</h3>

              {/* Price */}
              <div className="mb-6">
                <span className="text-5xl font-bold">${plan.price}</span>
                <span className="text-gray-400 text-lg">/{plan.interval}</span>
              </div>

              {/* Features */}
              <ul className="space-y-4 mb-8">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <svg
                      className="w-6 h-6 text-emerald-500 flex-shrink-0 mt-0.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <span className="text-gray-300">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA Button */}
              <Button
                onClick={() => handleSubscribe(plan.id, plan.priceId)}
                disabled={loadingPlanId === plan.id}
                className={`w-full py-6 text-lg font-semibold rounded-xl transition-all ${
                  plan.popular
                    ? "bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-600 hover:to-blue-700 text-white shadow-lg hover:shadow-emerald-500/50"
                    : "bg-gray-700 hover:bg-gray-600 text-white"
                }`}
              >
                {loadingPlanId === plan.id ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Processing...
                  </div>
                ) : plan.id === "free" ? (
                  "Get Started Free"
                ) : (
                  "Subscribe Now"
                )}
              </Button>
            </div>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="mt-24 max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">
            Frequently Asked Questions
          </h2>

          <div className="space-y-6">
            <div className="bg-gray-800/60 border border-gray-700/50 rounded-2xl p-6">
              <h3 className="text-xl font-semibold mb-3">
                Can I download PDF reports on the free plan?
              </h3>
              <p className="text-gray-400">
                No, PDF downloads are available only for Pro and Enterprise subscribers. Free users can view feedback online.
              </p>
            </div>

            <div className="bg-gray-800/60 border border-gray-700/50 rounded-2xl p-6">
              <h3 className="text-xl font-semibold mb-3">
                Can I cancel my subscription anytime?
              </h3>
              <p className="text-gray-400">
                Yes! You can cancel your subscription at any time from your profile settings. You'll continue to have access until the end of your billing period.
              </p>
            </div>

            <div className="bg-gray-800/60 border border-gray-700/50 rounded-2xl p-6">
              <h3 className="text-xl font-semibold mb-3">
                What payment methods do you accept?
              </h3>
              <p className="text-gray-400">
                We accept all major credit cards (Visa, Mastercard, American Express) and debit cards through our secure Stripe payment processor.
              </p>
            </div>

            <div className="bg-gray-800/60 border border-gray-700/50 rounded-2xl p-6">
              <h3 className="text-xl font-semibold mb-3">
                Is there a free trial?
              </h3>
              <p className="text-gray-400">
                Yes! The free plan gives you 3 AI interviews per month with basic features. You can upgrade anytime to unlock unlimited interviews and advanced features.
              </p>
            </div>
          </div>
        </div>

        {/* Back to Home */}
        <div className="text-center mt-16">
          <Link
            href="/"
            className="text-emerald-400 hover:text-emerald-300 transition-colors inline-flex items-center gap-2"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

