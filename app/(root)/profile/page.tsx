"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { auth } from "@/firebase/client";
import { onAuthStateChanged, updateProfile } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getInterviewsByUserId, getFeedbackByInterviewId } from "@/lib/actions/general.action";
import { getUserSubscription } from "@/lib/actions/subscription.action";
import Link from "next/link";

interface User {
  id: string;
  name: string;
  email: string;
  profileURL?: string;
}

interface Interview {
  id: string;
  role: string;
  level: string;
  createdAt: string;
  finalized: boolean;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editedName, setEditedName] = useState("");
  const [userInterviews, setUserInterviews] = useState<Interview[]>([]);
  const [averageScore, setAverageScore] = useState(0);
  const [subscription, setSubscription] = useState<any>(null);
  const [loadingSubscription, setLoadingSubscription] = useState(true);
  const [billingHistory, setBillingHistory] = useState<any[]>([]);
  const [loadingBilling, setLoadingBilling] = useState(true);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);

  // Scroll to top when page loads
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Prevent background scroll when modal is open
  useEffect(() => {
    if (showCancelModal) {
      // Disable scrolling on the body
      document.body.style.overflow = 'hidden';
    } else {
      // Re-enable scrolling
      document.body.style.overflow = 'unset';
    }

    // Cleanup function to ensure scrolling is re-enabled
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showCancelModal]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userData = {
          id: firebaseUser.uid,
          name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
          email: firebaseUser.email || '',
          profileURL: firebaseUser.photoURL || undefined
        };
        setUser(userData);
        setEditedName(userData.name);

        // Fetch user's interviews
        try {
          const interviews = await getInterviewsByUserId(firebaseUser.uid);
          setUserInterviews(interviews || []);

          // Calculate average score
          const completedInterviews = (interviews || []).filter(i => i.finalized);
          if (completedInterviews.length > 0) {
            const scores: number[] = [];
            for (const interview of completedInterviews) {
              const feedback = await getFeedbackByInterviewId({
                interviewId: interview.id,
                userId: firebaseUser.uid
              });
              if (feedback?.totalScore) {
                scores.push(feedback.totalScore);
              }
            }
            const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
            setAverageScore(avg);
          }
        } catch (error) {
          console.error("Error fetching interviews:", error);
        }

        // Fetch user's subscription
        try {
          const userSub = await getUserSubscription(firebaseUser.uid);
          setSubscription(userSub);
        } catch (error) {
          console.error("Error fetching subscription:", error);
        } finally {
          setLoadingSubscription(false);
        }

        // Fetch billing history
        try {
          const response = await fetch('/api/stripe/billing-history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: firebaseUser.uid })
          });
          const data = await response.json();
          setBillingHistory(data.invoices || []);
        } catch (error) {
          console.error("Error fetching billing history:", error);
        } finally {
          setLoadingBilling(false);
        }
      } else {
        router.push('/');
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  const handleSaveProfile = async () => {
    if (!auth.currentUser) return;

    setIsSaving(true);
    try {
      await updateProfile(auth.currentUser, {
        displayName: editedName
      });

      setUser(prev => prev ? { ...prev, name: editedName } : null);
      setIsEditing(false);
      alert('Profile updated successfully!');
    } catch (error) {
      console.error("Error updating profile:", error);
      alert('Failed to update profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!user) return;

    setIsCanceling(true);
    try {
      const response = await fetch('/api/stripe/cancel-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id })
      });

      const data = await response.json();

      if (response.ok) {
        alert('Subscription canceled. You will retain access until ' + new Date(data.cancelAt).toLocaleDateString());
        setShowCancelModal(false);
        // Refresh subscription data
        const userSub = await getUserSubscription(user.id);
        setSubscription(userSub);
      } else {
        alert('Failed to cancel subscription: ' + (data.error || 'Unknown error'));
      }
    } catch (error) {
      console.error("Error canceling subscription:", error);
      alert('Failed to cancel subscription. Please try again.');
    } finally {
      setIsCanceling(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-t-2 border-emerald-500 mx-auto mb-4"></div>
          <p className="text-gray-400 text-lg">Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const completedInterviews = userInterviews.filter(i => i.finalized).length;
  const totalInterviews = userInterviews.length;
  const joinDate = auth.currentUser?.metadata.creationTime 
    ? new Date(auth.currentUser.metadata.creationTime).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'Unknown';

  // Subscription helpers
  const getPlanDisplayName = (planId: string) => {
    const plans: Record<string, string> = {
      'free': 'Free Plan',
      'pro': 'Pro Plan',
      'enterprise': 'Enterprise Plan'
    };
    return plans[planId] || 'Free Plan';
  };

  const getPlanColor = (planId: string) => {
    const colors: Record<string, string> = {
      'free': 'from-gray-500/15 to-gray-600/15 border-gray-500/30',
      'pro': 'from-emerald-500/15 to-emerald-600/15 border-emerald-500/30',
      'enterprise': 'from-purple-500/15 to-purple-600/15 border-purple-500/30'
    };
    return colors[planId] || colors['free'];
  };

  const getPlanBadgeColor = (planId: string) => {
    const colors: Record<string, string> = {
      'free': 'bg-gray-500/20 text-gray-300',
      'pro': 'bg-emerald-500/20 text-emerald-300',
      'enterprise': 'bg-purple-500/20 text-purple-300'
    };
    return colors[planId] || colors['free'];
  };

  const isSubscriptionActive = subscription?.status === 'active';
  const currentPlan = subscription?.planId || 'free';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white">
      <div className="max-w-6xl mx-auto px-6 sm:px-8 lg:px-12 py-8 space-y-8">
        
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button
            onClick={() => router.back()}
            variant="ghost"
            className="text-gray-400 hover:text-white"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </Button>
          <h1 className="text-3xl font-bold">My Profile</h1>
        </div>

        {/* Profile Card */}
        <div className="bg-gray-800/60 border border-gray-700/50 rounded-3xl p-8 backdrop-blur-sm shadow-xl">
          <div className="flex flex-col md:flex-row gap-8">
            
            {/* Profile Picture */}
            <div className="flex flex-col items-center">
              {user.profileURL ? (
                <Image
                  src={user.profileURL}
                  alt={user.name}
                  width={160}
                  height={160}
                  className="rounded-full object-cover ring-4 ring-emerald-500/30"
                />
              ) : (
                <div className="w-40 h-40 bg-gradient-to-br from-emerald-500 to-blue-600 rounded-full flex items-center justify-center text-6xl font-bold ring-4 ring-emerald-500/30">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
              
              {/* Upload button placeholder */}
              <Button
                variant="outline"
                className="mt-4 border-gray-600 hover:bg-gray-700"
                disabled
              >
                Change Photo
              </Button>
              <p className="text-xs text-gray-500 mt-2">Coming soon</p>
            </div>

            {/* Profile Information */}
            <div className="flex-1 space-y-6">
              
              {/* Name */}
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Display Name</label>
                {isEditing ? (
                  <Input
                    value={editedName}
                    onChange={(e) => setEditedName(e.target.value)}
                    className="bg-gray-700/50 border-gray-600 text-white"
                    placeholder="Enter your name"
                  />
                ) : (
                  <p className="text-2xl font-semibold text-white">{user.name}</p>
                )}
              </div>

              {/* Email */}
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Email Address</label>
                <p className="text-lg text-gray-300">{user.email}</p>
                <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
              </div>

              {/* Member Since */}
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Member Since</label>
                <p className="text-lg text-gray-300">{joinDate}</p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-4">
                {isEditing ? (
                  <>
                    <Button
                      onClick={handleSaveProfile}
                      disabled={isSaving || editedName.trim() === ''}
                      className="bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-600 hover:to-blue-700"
                    >
                      {isSaving ? 'Saving...' : 'Save Changes'}
                    </Button>
                    <Button
                      onClick={() => {
                        setIsEditing(false);
                        setEditedName(user.name);
                      }}
                      variant="outline"
                      className="border-gray-600 hover:bg-gray-700"
                      disabled={isSaving}
                    >
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button
                    onClick={() => setIsEditing(true)}
                    className="bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-600 hover:to-blue-700"
                  >
                    Edit Profile
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Subscription Card */}
        <div className={`bg-gradient-to-br ${getPlanColor(currentPlan)} border rounded-3xl p-8 backdrop-blur-sm shadow-xl`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-4">
                <h2 className="text-2xl font-bold text-white">Subscription Plan</h2>
                <span className={`px-4 py-1.5 rounded-full text-sm font-semibold ${getPlanBadgeColor(currentPlan)}`}>
                  {getPlanDisplayName(currentPlan)}
                </span>
              </div>

              {loadingSubscription ? (
                <p className="text-gray-400">Loading subscription details...</p>
              ) : subscription && isSubscriptionActive ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-gray-300">
                    <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="font-medium">Status:</span>
                    <span className="text-green-400">Active</span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-gray-300">
                    <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="font-medium">Renewal Date:</span>
                    <span>
                      {new Date(subscription.currentPeriodEnd).toLocaleDateString('en-US', { 
                        month: 'long', 
                        day: 'numeric', 
                        year: 'numeric' 
                      })}
                    </span>
                  </div>

                  {currentPlan === 'pro' && (
                    <div className="mt-4 p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                      <p className="text-sm text-emerald-300 font-medium mb-2">✨ Pro Features Unlocked:</p>
                      <ul className="text-sm text-gray-300 space-y-1">
                        <li>• Unlimited interviews per month</li>
                        <li>• PDF report downloads</li>
                        <li>• Advanced AI feedback</li>
                        <li>• Priority support</li>
                      </ul>
                    </div>
                  )}

                  {currentPlan === 'enterprise' && (
                    <div className="mt-4 p-4 bg-purple-500/10 rounded-xl border border-purple-500/20">
                      <p className="text-sm text-purple-300 font-medium mb-2">🚀 Enterprise Features Unlocked:</p>
                      <ul className="text-sm text-gray-300 space-y-1">
                        <li>• Everything in Pro</li>
                        <li>• Custom interview scenarios</li>
                        <li>• Team management</li>
                        <li>• API access</li>
                        <li>• Dedicated support</li>
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-gray-300">You're currently on the free plan</p>
                  <div className="p-4 bg-gray-700/30 rounded-xl border border-gray-600/30">
                    <p className="text-sm text-gray-400 mb-2">Free Plan Limits:</p>
                    <ul className="text-sm text-gray-300 space-y-1">
                      <li>• 3 interviews per month</li>
                      <li>• Basic AI feedback</li>
                      <li>• No PDF downloads</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3">
              {!isSubscriptionActive || currentPlan === 'free' ? (
                <Link href="/pricing">
                  <Button className="bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-600 hover:to-blue-700 text-white px-8 py-6 text-lg w-full">
                    Upgrade to Pro
                  </Button>
                </Link>
              ) : currentPlan === 'pro' ? (
                <Link href="/pricing">
                  <Button className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white px-8 py-6 text-lg w-full">
                    Upgrade to Enterprise
                  </Button>
                </Link>
              ) : (
                <Button 
                  disabled 
                  className="px-8 py-6 text-lg w-full"
                >
                  Highest Plan
                </Button>
              )}
              
              {isSubscriptionActive && (
                <Button 
                  variant="outline" 
                  className="border-red-500 text-red-400 hover:bg-red-500/10 w-full"
                  onClick={() => setShowCancelModal(true)}
                >
                  Cancel Subscription
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Total Interviews */}
          <div className="bg-gradient-to-br from-blue-500/15 to-blue-600/15 border border-blue-500/30 rounded-3xl p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400 mb-2">Total Interviews</p>
                <h3 className="text-4xl font-bold text-white">{totalInterviews}</h3>
              </div>
              <div className="bg-blue-500/20 rounded-xl p-4">
                <svg className="w-8 h-8 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Completed */}
          <div className="bg-gradient-to-br from-green-500/15 to-green-600/15 border border-green-500/30 rounded-3xl p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400 mb-2">Completed</p>
                <h3 className="text-4xl font-bold text-white">{completedInterviews}</h3>
              </div>
              <div className="bg-green-500/20 rounded-xl p-4">
                <svg className="w-8 h-8 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
          </div>

          {/* Average Score */}
          <div className="bg-gradient-to-br from-purple-500/15 to-purple-600/15 border border-purple-500/30 rounded-3xl p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400 mb-2">Average Score</p>
                <h3 className="text-4xl font-bold text-white">{averageScore}%</h3>
              </div>
              <div className="bg-purple-500/20 rounded-xl p-4">
                <svg className="w-8 h-8 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Billing History */}
        <div className="bg-gray-800/60 border border-gray-700/50 rounded-3xl p-8 backdrop-blur-sm shadow-xl">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
            <span className="w-3 h-10 bg-gradient-to-b from-emerald-500 to-blue-600 rounded-full"></span>
            Billing History
          </h2>

          {loadingBilling ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-t-2 border-emerald-500"></div>
            </div>
          ) : billingHistory.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-16 h-16 text-gray-600 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-gray-400 text-lg">No billing history yet</p>
              <p className="text-gray-500 text-sm mt-2">Your payment history will appear here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {billingHistory.map((invoice) => (
                <div 
                  key={invoice.id} 
                  className="flex items-center justify-between p-4 bg-gray-700/30 rounded-xl hover:bg-gray-700/50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        invoice.status === 'paid' ? 'bg-green-500/20' : 'bg-red-500/20'
                      }`}>
                        {invoice.status === 'paid' ? (
                          <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold text-white">{invoice.description}</h3>
                        <p className="text-sm text-gray-400">
                          {new Date(invoice.date).toLocaleDateString('en-US', { 
                            month: 'long', 
                            day: 'numeric', 
                            year: 'numeric' 
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-lg font-bold text-white">
                        ${invoice.amount.toFixed(2)} {invoice.currency}
                      </p>
                      <p className={`text-xs font-medium ${
                        invoice.status === 'paid' ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                      </p>
                    </div>
                    
                    {invoice.invoicePdf && (
                      <a 
                        href={invoice.invoicePdf} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="p-2 bg-gray-600 hover:bg-gray-500 rounded-lg transition-colors"
                        title="Download Invoice"
                      >
                        <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Account Settings */}
        <div className="bg-gray-800/60 border border-gray-700/50 rounded-3xl p-8 backdrop-blur-sm shadow-xl">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
            <span className="w-3 h-10 bg-gradient-to-b from-emerald-500 to-blue-600 rounded-full"></span>
            Account Settings
          </h2>

          <div className="space-y-4">
            
            {/* Notification Settings (placeholder) */}
            <div className="flex items-center justify-between p-4 bg-gray-700/30 rounded-xl">
              <div>
                <h3 className="font-semibold text-white">Email Notifications</h3>
                <p className="text-sm text-gray-400">Receive updates about your interviews</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" disabled />
                <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-300/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            {/* Privacy Settings (placeholder) */}
            <div className="flex items-center justify-between p-4 bg-gray-700/30 rounded-xl">
              <div>
                <h3 className="font-semibold text-white">Profile Visibility</h3>
                <p className="text-sm text-gray-400">Make your profile visible to recruiters</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" disabled />
                <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-300/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            <p className="text-xs text-gray-500 mt-4">Additional settings coming soon</p>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-red-900/20 border border-red-500/30 rounded-3xl p-8 backdrop-blur-sm">
          <h2 className="text-2xl font-bold mb-4 text-red-400 flex items-center gap-3">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            Danger Zone
          </h2>
          <p className="text-gray-400 mb-4">Once you delete your account, there is no going back. Please be certain.</p>
          <Button
            variant="outline"
            className="border-red-500 text-red-500 hover:bg-red-500 hover:text-white "
            disabled
          >
            Delete Account
          </Button>
          <p className="text-xs text-gray-500 mt-2">Contact support to delete your account</p>
        </div>

      </div>

      {/* Cancel Subscription Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="bg-gray-800 border border-red-500/50 rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-red-500/20 rounded-full">
                <svg 
                  className="w-8 h-8 text-red-400" 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" 
                  />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-white">Cancel Subscription?</h3>
            </div>
            
            <div className="space-y-4 mb-8">
              <p className="text-gray-300 leading-relaxed">
                Are you sure you want to cancel your <span className="font-bold text-white">{getPlanDisplayName(currentPlan)}</span>?
              </p>
              
              <div className="p-4 bg-gray-700/50 rounded-xl border border-gray-600">
                <p className="text-sm text-gray-300 mb-2">What happens next:</p>
                <ul className="text-sm text-gray-400 space-y-1.5">
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-400 mt-0.5">✓</span>
                    <span>You'll keep access until {subscription?.currentPeriodEnd ? new Date(subscription.currentPeriodEnd).toLocaleDateString() : 'end of billing period'}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-red-400 mt-0.5">✗</span>
                    <span>After that, you'll lose access to premium features</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-400 mt-0.5">→</span>
                    <span>You can resubscribe anytime</span>
                  </li>
                </ul>
              </div>
            </div>
            
            <div className="flex gap-3">
              <Button
                onClick={() => setShowCancelModal(false)}
                disabled={isCanceling}
                variant="outline"
                className="flex-1 border-gray-600 hover:bg-gray-700 text-white"
              >
                Keep Subscription
              </Button>
              <Button
                onClick={handleCancelSubscription}
                disabled={isCanceling}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white"
              >
                {isCanceling ? 'Canceling...' : 'Yes, Cancel'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

