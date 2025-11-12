"use client";

import { useState, useEffect } from "react";
import { auth } from "@/firebase/client";
import { onAuthStateChanged } from "firebase/auth";
import { Button } from "@/components/ui/button";

export default function TestSubscriptionPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [subscription, setSubscription] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        checkSubscription(firebaseUser.uid);
      }
    });
    return () => unsubscribe();
  }, []);

  const checkSubscription = async (userId: string) => {
    try {
      const response = await fetch(`/api/test/activate-subscription?userId=${userId}`);
      if (response.ok) {
        const data = await response.json();
        setSubscription(data.subscription);
      }
    } catch (error) {
      console.error("Error checking subscription:", error);
    }
  };

  const activateSubscription = async (planId: 'free' | 'pro' | 'enterprise') => {
    if (!user) {
      setMessage("❌ Please sign in first");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch('/api/test/activate-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: user.uid, 
          planId 
        })
      });

      const data = await response.json();

      if (response.ok) {
        setMessage(`✅ ${planId.toUpperCase()} subscription activated successfully!`);
        setSubscription(data.subscription);
        // Reload after 2 seconds to show updated subscription
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      } else {
        setMessage(`❌ Error: ${data.error}`);
      }
    } catch (error) {
      setMessage(`❌ Failed to activate subscription: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white flex items-center justify-center p-6">
        <div className="bg-gray-800/60 border border-gray-700/50 rounded-3xl p-8 max-w-lg text-center">
          <h1 className="text-2xl font-bold mb-4">⚠️ Please Sign In</h1>
          <p className="text-gray-400 mb-6">You need to be signed in to test subscriptions</p>
          <a 
            href="/sign-in"
            className="inline-block bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-600 hover:to-blue-700 text-white px-6 py-3 rounded-xl font-semibold"
          >
            Sign In
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white p-6">
      <div className="max-w-4xl mx-auto space-y-8 py-8">
        
        {/* Header */}
        <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-3xl p-6">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
            🧪 Test Subscription Activator
          </h1>
          <p className="text-yellow-300/80">
            This is a development-only tool to test subscription features without actual payment.
          </p>
        </div>

        {/* Current User */}
        <div className="bg-gray-800/60 border border-gray-700/50 rounded-3xl p-6">
          <h2 className="text-xl font-bold mb-4">Current User</h2>
          <div className="space-y-2 text-gray-300">
            <p><span className="font-semibold">User ID:</span> {user.uid}</p>
            <p><span className="font-semibold">Email:</span> {user.email}</p>
            <p><span className="font-semibold">Name:</span> {user.displayName || 'Not set'}</p>
          </div>
        </div>

        {/* Current Subscription */}
        {subscription && (
          <div className="bg-gray-800/60 border border-emerald-500/30 rounded-3xl p-6">
            <h2 className="text-xl font-bold mb-4 text-emerald-400">Current Subscription</h2>
            <div className="space-y-2 text-gray-300">
              <p><span className="font-semibold">Plan:</span> {subscription.planId?.toUpperCase() || 'None'}</p>
              <p><span className="font-semibold">Status:</span> 
                <span className={subscription.status === 'active' ? 'text-green-400' : 'text-red-400'}>
                  {' '}{subscription.status || 'Inactive'}
                </span>
              </p>
              {subscription.currentPeriodEnd && (
                <p><span className="font-semibold">Expires:</span> {new Date(subscription.currentPeriodEnd).toLocaleDateString()}</p>
              )}
            </div>
          </div>
        )}

        {/* Activation Buttons */}
        <div className="bg-gray-800/60 border border-gray-700/50 rounded-3xl p-8">
          <h2 className="text-xl font-bold mb-6">Activate Test Subscription</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Free Plan */}
            <div className="bg-gray-700/30 border border-gray-600/30 rounded-2xl p-6 text-center">
              <h3 className="text-lg font-bold mb-2 text-gray-300">Free Plan</h3>
              <p className="text-sm text-gray-400 mb-4">Basic features</p>
              <Button
                onClick={() => activateSubscription('free')}
                disabled={loading}
                className="w-full bg-gray-600 hover:bg-gray-700"
              >
                {loading ? 'Activating...' : 'Activate Free'}
              </Button>
            </div>

            {/* Pro Plan */}
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-6 text-center">
              <h3 className="text-lg font-bold mb-2 text-emerald-300">Pro Plan</h3>
              <p className="text-sm text-gray-400 mb-4">PDF downloads + more</p>
              <Button
                onClick={() => activateSubscription('pro')}
                disabled={loading}
                className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700"
              >
                {loading ? 'Activating...' : 'Activate Pro'}
              </Button>
            </div>

            {/* Enterprise Plan */}
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-2xl p-6 text-center">
              <h3 className="text-lg font-bold mb-2 text-purple-300">Enterprise Plan</h3>
              <p className="text-sm text-gray-400 mb-4">All features</p>
              <Button
                onClick={() => activateSubscription('enterprise')}
                disabled={loading}
                className="w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700"
              >
                {loading ? 'Activating...' : 'Activate Enterprise'}
              </Button>
            </div>
          </div>

          {/* Message */}
          {message && (
            <div className={`mt-6 p-4 rounded-xl border ${
              message.includes('✅') 
                ? 'bg-green-500/10 border-green-500/30 text-green-300' 
                : 'bg-red-500/10 border-red-500/30 text-red-300'
            }`}>
              {message}
            </div>
          )}
        </div>

        {/* Instructions */}
        <div className="bg-blue-900/20 border border-blue-500/30 rounded-3xl p-6">
          <h2 className="text-xl font-bold mb-4 text-blue-300">📋 How to Use</h2>
          <ol className="space-y-2 text-gray-300 list-decimal list-inside">
            <li>Click one of the activation buttons above to set your subscription plan</li>
            <li>The subscription will be activated instantly in the database</li>
            <li>Go to your <a href="/profile" className="text-blue-400 underline">Profile page</a> to see the subscription details</li>
            <li>Try downloading a PDF from your <a href="/interview" className="text-blue-400 underline">interview feedback</a></li>
            <li>The subscription is set to expire in 1 year for testing</li>
          </ol>
        </div>

        {/* Navigation */}
        <div className="flex gap-4 justify-center">
          <a href="/profile">
            <Button className="bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-600 hover:to-blue-700">
              View Profile
            </Button>
          </a>
          <a href="/interview">
            <Button variant="outline" className="border-gray-600 hover:bg-gray-700">
              Go to Interviews
            </Button>
          </a>
          <a href="/">
            <Button variant="outline" className="border-gray-600 hover:bg-gray-700">
              Home
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}


