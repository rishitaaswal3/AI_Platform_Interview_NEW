"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { auth } from "@/firebase/client";
import { onAuthStateChanged } from "firebase/auth";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from "recharts";

import { Button } from "@/components/ui/button";
import InterviewCard from "@/components/InterviewCard";
import { getFeedbackByInterviewId, getInterviewsByUserId } from "@/lib/actions/general.action";

interface Interview {
 id: string;
 role: string;
 level: string;
 questions: string[];
 techstack: string[];
 createdAt: string;
 userId: string;
 type: string;
 finalized: boolean;
}

interface Feedback {
 id: string;
 interviewId: string;
 totalScore: number;
 categoryScores: Array<{
 name: string;
 score: number;
 comment: string;
 }>;
 strengths: string[];
 areasForImprovement: string[];
 finalAssessment: string;
 createdAt: string;
}

interface DashboardStatsProps {
 totalInterviews: number;
 averageScore: number;
 recentInterviews: number;
 improvementRate: number;
}

const DashboardStats = ({ totalInterviews, averageScore, recentInterviews, improvementRate }: DashboardStatsProps) => (
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 w-full">
 <div className="bg-gradient-to-br from-blue-500/15 to-blue-600/15 border border-blue-500/30 rounded-3xl p-6 backdrop-blur-sm hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-blue-500/20">
 <div className="flex items-center justify-between">
 <div>
 <p className="text-sm text-gray-400 mb-2">Total Interviews</p>
 <h3 className="text-4xl font-bold text-white">{totalInterviews}</h3>
 <p className="text-xs text-blue-400 mt-2">All time</p>
 </div>
 <div className="bg-blue-500/20 rounded-xl p-4">
 <svg className="w-8 h-8 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 </div>
 </div>
 </div>

 <div className="bg-gradient-to-br from-green-500/15 to-green-600/15 border border-green-500/30 rounded-3xl p-6 backdrop-blur-sm hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-green-500/20">
 <div className="flex items-center justify-between">
 <div>
 <p className="text-sm text-gray-400 mb-2">Average Score</p>
 <h3 className="text-4xl font-bold text-white">{averageScore}<span className="text-2xl">%</span></h3>
 <p className="text-xs text-green-400 mt-2">Performance rating</p>
 </div>
 <div className="bg-green-500/20 rounded-xl p-4">
 <svg className="w-8 h-8 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
 </svg>
 </div>
 </div>
 </div>

 <div className="bg-gradient-to-br from-purple-500/15 to-purple-600/15 border border-purple-500/30 rounded-3xl p-6 backdrop-blur-sm hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-purple-500/20">
 <div className="flex items-center justify-between">
 <div>
 <p className="text-sm text-gray-400 mb-2">This Month</p>
 <h3 className="text-4xl font-bold text-white">{recentInterviews}</h3>
 <p className="text-xs text-purple-400 mt-2">Recent activity</p>
 </div>
 <div className="bg-purple-500/20 rounded-xl p-4">
 <svg className="w-8 h-8 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
 </svg>
 </div>
 </div>
 </div>

 <div className="bg-gradient-to-br from-orange-500/15 to-orange-600/15 border border-orange-500/30 rounded-3xl p-6 backdrop-blur-sm hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-orange-500/20">
 <div className="flex items-center justify-between">
 <div>
 <p className="text-sm text-gray-400 mb-2">Improvement</p>
 <h3 className="text-4xl font-bold text-white">+{improvementRate}<span className="text-2xl">%</span></h3>
 <p className="text-xs text-orange-400 mt-2">Growth rate</p>
 </div>
 <div className="bg-orange-500/20 rounded-xl p-4">
 <svg className="w-8 h-8 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M trending-up M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
 </svg>
 </div>
 </div>
 </div>
 </div>
);

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [userInterviews, setUserInterviews] = useState<Interview[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Handle interview deletion
  const handleDeleteInterview = (deletedInterviewId: string) => {
    setUserInterviews(prev => prev.filter(interview => interview.id !== deletedInterviewId));
  };

  // Scroll to top when page loads
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Handle Stripe checkout completion
  useEffect(() => {
    const handleStripeCheckout = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const sessionId = urlParams.get('session_id');
      
      if (sessionId && user) {
        console.log('🎉 Processing Stripe checkout session:', sessionId);
        try {
          // Verify and activate subscription
          const response = await fetch('/api/stripe/verify-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId, userId: user.id })
          });
          
          if (response.ok) {
            console.log('✅ Subscription activated successfully');
            // Clear the session_id from URL
            window.history.replaceState({}, '', '/dashboard');
            // Reload to show updated subscription
            window.location.reload();
          } else {
            console.warn('⚠️ Could not verify session, webhook will handle it');
          }
        } catch (error) {
          console.error('Error verifying session:', error);
        }
      }
    };
    
    if (user) {
      handleStripeCheckout();
    }
  }, [user]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
 if (firebaseUser) {
 setUser({
 id: firebaseUser.uid,
 name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
 email: firebaseUser.email || '',
 profileURL: firebaseUser.photoURL || null
 });
 
 // Fetch user's interviews
 try {
 console.log('📊 Fetching interviews for user:', firebaseUser.uid);
 const interviews = await getInterviewsByUserId(firebaseUser.uid);
 console.log('✅ Fetched interviews:', interviews?.length || 0);
 setUserInterviews(interviews || []);
 } catch (error) {
 console.error('❌ Error fetching interviews:', error);
 setUserInterviews([]);
 }
 } else {
 setUser(null);
 setUserInterviews([]);
 }
 setIsLoading(false);
 });

 return () => unsubscribe();
 }, []);

 // Fetch feedback for completed interviews
 const [interviewFeedbacks, setInterviewFeedbacks] = useState<Record<string, Feedback>>({});
 
 useEffect(() => {
 if (!user || !userInterviews.length) return;
 
 const fetchFeedbacks = async () => {
 const feedbacks: Record<string, Feedback> = {};
 for (const interview of userInterviews) {
 if (interview.finalized) {
 try {
 const feedback = await getFeedbackByInterviewId({
 interviewId: interview.id,
 userId: user.id
 });
 if (feedback) {
 feedbacks[interview.id] = feedback;
 }
 } catch (error) {
 console.error(`Error fetching feedback for interview ${interview.id}:`, error);
 }
 }
 }
 setInterviewFeedbacks(feedbacks);
 };
 
 fetchFeedbacks();
 }, [user, userInterviews]);

 // Real data - only show when user actually has interviews
 const totalInterviews = userInterviews.length;
 const hasInterviews = totalInterviews > 0;
 const hasCompletedInterviews = userInterviews.some(interview => interview.finalized);
 
 // Calculate stats from real interview data with actual feedback scores
 const completedInterviews = userInterviews.filter(i => i.finalized);
 const feedbackScores = completedInterviews
 .map(i => interviewFeedbacks[i.id]?.totalScore)
 .filter(score => score !== undefined) as number[];
 
 const averageScore = feedbackScores.length > 0 ? 
 Math.round(feedbackScores.reduce((sum, score) => sum + score, 0) / feedbackScores.length) : 0;
 
 const recentInterviews = hasInterviews ? 
 userInterviews.filter(interview => {
 const interviewDate = new Date(interview.createdAt);
 const oneMonthAgo = new Date();
 oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
 return interviewDate > oneMonthAgo;
 }).length : 0;
 
 const improvementRate = feedbackScores.length >= 2 ? 
 Math.round(((feedbackScores[feedbackScores.length - 1] - feedbackScores[0]) / feedbackScores[0]) * 100) : 0;

 // Real data from user interviews with actual feedback scores
 const performanceData = hasInterviews ? completedInterviews
 .filter(interview => interviewFeedbacks[interview.id])
 .map((interview) => ({
 month: new Date(interview.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
 score: interviewFeedbacks[interview.id]?.totalScore || 0
 })) : [];

 // Aggregate category scores from all feedbacks
 const categoryScoresMap = new Map<string, number[]>();
 Object.values(interviewFeedbacks).forEach(feedback => {
 feedback.categoryScores?.forEach(cat => {
 const scores = categoryScoresMap.get(cat.name) || [];
 scores.push(cat.score);
 categoryScoresMap.set(cat.name, scores);
 });
 });

 const categoryData = Array.from(categoryScoresMap.entries())
 .map(([category, scores]) => ({
 category,
 score: Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)
 }))
 .slice(0, 6); // Show top 6 categories

 // For skills radar, use category scores or default data
 const skillsRadarData = categoryData.length > 0 ? categoryData.slice(0, 5).map(cat => ({
 skill: cat.category,
 score: cat.score
 })) : [];

 // Count interview types from actual user data
 const interviewTypeCounts = hasInterviews ? userInterviews.reduce((acc, interview) => {
 const type = interview.type || 'Technical';
 acc[type] = (acc[type] || 0) + 1;
 return acc;
 }, {} as Record<string, number>) : {};

 const interviewTypeData = hasInterviews ? Object.entries(interviewTypeCounts).map(([type, count]) => ({
 name: type,
 value: count,
 color: type === 'Technical' ? '#3b82f6' : type === 'Behavioral' ? '#10b981' : '#8b5cf6'
 })) : [];

 if (isLoading) {
 return (
 <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white flex items-center justify-center">
 <div className="text-center">
 <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-t-2 border-emerald-500 mx-auto mb-4"></div>
 <p className="text-gray-400 text-lg">Loading your dashboard...</p>
 </div>
 </div>
 );
 }

 return (
 <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white w-full">
 <div className="w-full px-6 sm:px-8 lg:px-12 xl:px-16 py-8 space-y-8">
 {user ? (
 <>
 {/* Header Section */}
 <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 p-8 lg:p-12 bg-gradient-to-r from-gray-800/60 to-gray-900/60 rounded-3xl border border-gray-700/50 backdrop-blur-sm shadow-2xl">
 <div className="flex items-center gap-6">
 {user.profileURL ? (
 <Image
 src={user.profileURL}
 alt={user.name}
 width={80}
 height={80}
 className="rounded-2xl object-cover ring-4 ring-emerald-500/20"
 />
 ) : (
 <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-blue-600 rounded-2xl flex items-center justify-center text-3xl font-bold ring-4 ring-emerald-500/20">
 {user.name?.charAt(0).toUpperCase() || "U"}
 </div>
 )}
 <div>
 <h1 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
 Welcome back, {user.name}
 </h1>
 <p className="text-gray-400 mt-2">Track your progress and master your interviews</p>
 </div>
 </div>
 <Button asChild className="bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-600 hover:to-blue-700 text-white px-8 py-6 text-lg rounded-xl shadow-lg hover:shadow-emerald-500/50 transition-all">
 <Link href="/interview">Start New Interview</Link>
 </Button>
 </div>

 {/* Statistics Cards */}
 <div className="mb-12">
 <DashboardStats
 totalInterviews={totalInterviews}
 averageScore={averageScore}
 recentInterviews={recentInterviews}
 improvementRate={improvementRate}
 />
 </div>

 {hasCompletedInterviews ? (
 <>
 {/* Charts Section */}
 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 mb-12">
 {/* Performance Over Time */}
 <div className="bg-gray-800/60 border border-gray-700/50 rounded-3xl p-8 backdrop-blur-sm shadow-xl hover:shadow-2xl transition-all duration-300">
 <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
 <span className="w-2 h-8 bg-gradient-to-b from-emerald-500 to-blue-600 rounded-full"></span>
 Performance Over Time
 </h3>
 <ResponsiveContainer width="100%" height={300}>
 <LineChart data={performanceData}>
 <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
 <XAxis dataKey="month" stroke="#9ca3af" />
 <YAxis stroke="#9ca3af" />
 <Tooltip 
 contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
 labelStyle={{ color: '#fff' }}
 />
 <Line 
 type="monotone" 
 dataKey="score" 
 stroke="#10b981" 
 strokeWidth={3}
 dot={{ fill: '#10b981', r: 6 }}
 activeDot={{ r: 8 }}
 />
 </LineChart>
 </ResponsiveContainer>
 </div>

 {/* Category Scores */}
 <div className="bg-gray-800/60 border border-gray-700/50 rounded-3xl p-8 backdrop-blur-sm shadow-xl hover:shadow-2xl transition-all duration-300">
 <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
 <span className="w-2 h-8 bg-gradient-to-b from-blue-500 to-purple-600 rounded-full"></span>
 Skills Breakdown
 </h3>
 <ResponsiveContainer width="100%" height={300}>
 <BarChart data={categoryData}>
 <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
 <XAxis dataKey="category" stroke="#9ca3af" />
 <YAxis stroke="#9ca3af" />
 <Tooltip 
 contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
 labelStyle={{ color: '#fff' }}
 />
 <Bar dataKey="score" fill="url(#colorGradient)" radius={[8, 8, 0, 0]} />
 <defs>
 <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stopColor="#3b82f6" />
 <stop offset="100%" stopColor="#8b5cf6" />
 </linearGradient>
 </defs>
 </BarChart>
 </ResponsiveContainer>
 </div>

 {/* Skills Radar Chart */}
 <div className="bg-gray-800/60 border border-gray-700/50 rounded-3xl p-8 backdrop-blur-sm shadow-xl hover:shadow-2xl transition-all duration-300">
 <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
 <span className="w-2 h-8 bg-gradient-to-b from-purple-500 to-pink-600 rounded-full"></span>
 Skills Assessment
 </h3>
 <ResponsiveContainer width="100%" height={300}>
 <RadarChart data={skillsRadarData}>
 <PolarGrid stroke="#374151" />
 <PolarAngleAxis dataKey="skill" stroke="#9ca3af" />
 <PolarRadiusAxis stroke="#9ca3af" />
 <Radar 
 name="Score" 
 dataKey="score" 
 stroke="#8b5cf6" 
 fill="#8b5cf6" 
 fillOpacity={0.6}
 />
 </RadarChart>
 </ResponsiveContainer>
 </div>

 {/* Interview Types Distribution */}
 <div className="bg-gray-800/60 border border-gray-700/50 rounded-3xl p-8 backdrop-blur-sm shadow-xl hover:shadow-2xl transition-all duration-300">
 <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
 <span className="w-2 h-8 bg-gradient-to-b from-orange-500 to-red-600 rounded-full"></span>
 Interview Types
 </h3>
 <ResponsiveContainer width="100%" height={300}>
 <PieChart>
 <Pie
 data={interviewTypeData}
 cx="50%"
 cy="50%"
 labelLine={false}
 label={({ name, percent }: any) => `${name}: ${(percent * 100).toFixed(0)}%`}
 outerRadius={100}
 fill="#8884d8"
 dataKey="value"
 >
 {interviewTypeData.map((entry, index) => (
 <Cell key={`cell-${index}`} fill={entry.color} />
 ))}
 </Pie>
 <Tooltip 
 contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
 />
 </PieChart>
 </ResponsiveContainer>
 </div>
 </div>

 {/* Interview History */}
 <div className="bg-gray-800/60 border border-gray-700/50 rounded-3xl p-8 lg:p-12 backdrop-blur-sm shadow-xl hover:shadow-2xl transition-all duration-300">
 <div className="flex items-center justify-between mb-6">
 <h2 className="text-2xl font-bold flex items-center gap-3">
 <span className="w-3 h-10 bg-gradient-to-b from-emerald-500 to-blue-600 rounded-full"></span>
 Interview History
 </h2>
 <Button asChild variant="outline" className="border-gray-600 hover:bg-gray-700">
 <Link href="/interview">View All</Link>
 </Button>
 </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {userInterviews.slice(0, 8).map((interview) => (
                  <InterviewCard
                    key={interview.id}
                    userId={user.id}
                    interviewId={interview.id}
                    role={interview.role}
                    type={interview.type}
                    techstack={interview.techstack}
                    createdAt={interview.createdAt}
                    user={user}
                    onDelete={handleDeleteInterview}
                  />
                ))}
              </div>
 </div>
 </>
 ) : hasInterviews ? (
 <div className="text-center py-20 lg:py-24 px-12 lg:px-16 bg-gray-800/40 border border-gray-700/50 rounded-3xl backdrop-blur-sm shadow-xl">
 <div className="text-6xl mb-6">📝</div>
 <h3 className="text-3xl font-bold text-white mb-4">Complete Your Interviews</h3>
 <p className="text-gray-400 text-lg mb-8 max-w-md mx-auto">
 You have {totalInterviews} interview{totalInterviews > 1 ? 's' : ''} in progress. Complete them to see detailed analytics and performance charts.
 </p>
 <Button asChild className="bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-600 hover:to-blue-700 text-white px-10 py-6 text-lg rounded-xl shadow-lg">
 <Link href="/interview">Continue Interviews</Link>
 </Button>
 </div>
 ) : (
 <div className="text-center py-20 lg:py-24 px-12 lg:px-16 bg-gray-800/40 border border-gray-700/50 rounded-3xl backdrop-blur-sm shadow-xl">
 <div className="text-6xl mb-6"></div>
 <h3 className="text-3xl font-bold text-white mb-4">No Data Yet</h3>
 <p className="text-gray-400 text-lg mb-8 max-w-md mx-auto">
 Complete your first interview to see detailed analytics, performance charts, and progress tracking here.
 </p>
 <Button asChild className="bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-600 hover:to-blue-700 text-white px-10 py-6 text-lg rounded-xl shadow-lg">
 <Link href="/interview">Start Your First Interview</Link>
 </Button>
 </div>
 )}
 </>
 ) : (
 <div className="text-center py-20 lg:py-24">
 <div className="bg-gray-800/60 border border-gray-700/50 rounded-3xl p-12 lg:p-16 max-w-lg mx-auto backdrop-blur-sm shadow-xl">
 <div className="text-6xl mb-6">🔐</div>
 <h4 className="text-3xl font-bold text-white mb-4">Welcome to NextHire</h4>
 <p className="text-gray-400 text-lg mb-8">
 Sign in to access your personalized dashboard, track progress, and view detailed analytics.
 </p>
 <div className="flex flex-col sm:flex-row gap-4 justify-center">
 <a 
 href="/sign-in" 
 className="bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white px-8 py-4 rounded-xl font-semibold transition-all shadow-lg"
 >
 Sign In
 </a>
 <a 
 href="/sign-up" 
 className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-8 py-4 rounded-xl font-semibold transition-all shadow-lg"
 >
 Sign Up
 </a>
 </div>
 </div>
 </div>
 )}
 </div>
 </div>
 );
}