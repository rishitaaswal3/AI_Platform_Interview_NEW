"use client";

import { useEffect, useState } from "react";
import dayjs from "dayjs";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { auth } from "@/firebase/client";

const Feedback = ({ params }: RouteParams) => {
  const router = useRouter();
  const [id, setId] = useState<string>("");
  const [interview, setInterview] = useState<any>(null);
  const [feedback, setFeedback] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingPDF, setDownloadingPDF] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Get current user
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const resolvedParams = await params;
        setId(resolvedParams.id);

        // Fetch interview and feedback data
        const response = await fetch(`/api/interview/${resolvedParams.id}/feedback`);
        if (!response.ok) {
          // Don't redirect, just show the page without data
          console.warn("Could not fetch feedback, but allowing page view");
          setLoading(false);
          return;
        }
        
        const data = await response.json();
        setInterview(data.interview);
        setFeedback(data.feedback);
      } catch (error) {
        console.error("Error fetching feedback:", error);
        // Don't redirect, just log the error
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [params, router]);

  const downloadPDF = async () => {
    if (!feedback || !interview) {
      toast.error("No feedback data available");
      return;
    }

    setDownloadingPDF(true);
    try {
      toast.info("📄 Generating your PDF report...");

      // Transform feedback data to match PDF API format
      const transformedFeedback = {
        overallScore: feedback.totalScore || 0,
        strengths: feedback.strengths || [],
        weaknesses: feedback.areasForImprovement || [],
        feedbackItems: (feedback.categoryScores || []).map((category: any) => ({
          question: category.name,
          userAnswer: category.comment || "N/A",
          suggestedAnswer: category.comment || "N/A",
          score: category.score || 0,
          improvements: [],
          category: "technical"
        })),
        recommendations: [],
        nextSteps: []
      };

      // Get user name from current user or fallback to email/candidate
      const userName = currentUser?.displayName || 
                       currentUser?.email?.split('@')[0] || 
                       "Candidate";

      const requestData = {
        feedback: transformedFeedback,
        userName: userName,
        userId: interview.userId || "",
        timestamp: feedback.createdAt || new Date().toISOString(),
        resumeAnalysis: {
          role: interview.role || "Not specified",
          level: interview.level || "Not specified"
        }
      };

      const response = await fetch("/api/feedback/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const contentType = response.headers.get('content-type');
        let errorData: any = {};
        
        try {
          if (contentType?.includes('application/json')) {
            errorData = await response.json();
          }
        } catch (e) {
          console.error("Failed to parse error response:", e);
        }

        // Handle subscription required error
        if (response.status === 403 && errorData?.code === "SUBSCRIPTION_REQUIRED") {
          console.log("🔒 Subscription required for PDF download");
          toast.error("PDF downloads require a Pro or Enterprise subscription", {
            duration: 5000,
          });
          
          // Redirect to pricing page with return URL after a short delay
          setTimeout(() => {
            const currentPath = window.location.pathname;
            const returnUrl = encodeURIComponent(currentPath);
            const upgradeUrl = `/pricing?returnUrl=${returnUrl}`;
            console.log("🔄 Redirecting to pricing page:", upgradeUrl);
            router.push(upgradeUrl);
          }, 2000);
          return;
        }

        const errorMsg = errorData?.error || `PDF generation failed (${response.status})`;
        toast.error(`Failed to generate PDF: ${errorMsg}`);
        return;
      }

      const blob = await response.blob();

      if (blob.size === 0) {
        toast.error("Generated PDF is empty");
        return;
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Interview_Feedback_${interview.role.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }, 100);
      
      toast.success("📄 PDF report downloaded successfully!");
    } catch (error) {
      console.error("Error downloading PDF:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      toast.error(`Failed to download PDF: ${errorMessage}`);
    } finally {
      setDownloadingPDF(false);
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0a0e27 0%, #1a1f3a 25%, #2d1b69 50%, #1a1f3a 75%, #0a0e27 100%)',
      }}>
        <div style={{ color: 'white', fontSize: '1.5rem' }}>Loading feedback...</div>
      </div>
    );
  }

  if (!interview || !feedback) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0a0e27 0%, #1a1f3a 25%, #2d1b69 50%, #1a1f3a 75%, #0a0e27 100%)',
        backgroundSize: '400% 400%',
        animation: 'gradientShift 15s ease infinite',
        padding: '2rem'
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.1)',
          backdropFilter: 'blur(20px)',
          borderRadius: '24px',
          padding: '3rem',
          border: '2px solid rgba(102, 126, 234, 0.3)',
          textAlign: 'center',
          maxWidth: '500px'
        }}>
          <div style={{
            fontSize: '4rem',
            marginBottom: '1rem'
          }}>📋</div>
          <h2 style={{
            color: 'white',
            fontSize: '1.8rem',
            marginBottom: '1rem',
            fontWeight: 600
          }}>No Feedback Available</h2>
          <p style={{
            color: 'rgba(255, 255, 255, 0.7)',
            marginBottom: '2rem',
            fontSize: '1.1rem'
          }}>
            {!interview ? 'Interview not found' : 'Feedback is still being generated'}
          </p>
          <Link href="/interview">
            <button style={{
              background: 'linear-gradient(135deg, #667eea, #764ba2)',
              color: 'white',
              padding: '0.875rem 2rem',
              borderRadius: '12px',
              border: 'none',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}>
              Go to Interviews
            </button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0e27 0%, #1a1f3a 25%, #2d1b69 50%, #1a1f3a 75%, #0a0e27 100%)',
      backgroundSize: '400% 400%',
      animation: 'gradientShift 15s ease infinite',
      paddingTop: '2rem',
      paddingBottom: '4rem'
    }}>
      <section className="section-feedback max-w-6xl mx-auto px-15">
        {/* Header Section */}
        <div className="flex flex-col items-center gap-6 mb-3">
          <div style={{
            background: 'rgba(255, 255, 255, 0.08)',
            backdropFilter: 'blur(20px)',
            borderRadius: '24px',
            padding: '2.5rem',
            border: '2px solid rgba(102, 126, 234, 0.3)',
            boxShadow: '0 20px 40px rgba(102, 126, 234, 0.2)',
            textAlign: 'center',
            width: '100%'
          }}>
            <h1 style={{
              fontSize: '2.2rem',
              fontWeight: 700,
              color: '#fff',
              marginBottom: '1.8rem',
              background: 'linear-gradient(135deg, #667eea, #764ba2, #a78bfa)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              lineHeight: '1',
              paddingBottom: '0.2rem'
            }}>
              AI-Powered Interview Feedback Report
            </h1>
            
            <p style={{
              fontSize: '1.25rem',
              color: 'rgba(255, 255, 255, 0.9)',
          
              marginBottom: '1rem'
            }}>
              Advanced AI analysis of your interview performance
            </p>

            <div style={{
              display: 'inline-block',
              background: 'linear-gradient(135deg, #667eea, #764ba2)',
              padding: '0.75rem 2rem',
              borderRadius: '12px',
              fontSize: '1.1rem',
              fontWeight: 600,
              color: '#fff',
              textTransform: 'capitalize'
            }}>
              {interview.role} Interview
            </div>
          </div>

          {/* Stats Cards */}
          <div className="flex flex-row gap-6 w-full justify-center flex-wrap">
            {/* Overall Score */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.08)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              padding: '1.75rem 2.5rem',
              border: '2px solid rgba(102, 126, 234, 0.3)',
              boxShadow: '0 10px 30px rgba(102, 126, 234, 0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              minWidth: '280px'
            }}>
              <div style={{
                width: '50px',
                height: '50px',
                background: 'linear-gradient(135deg, #f59e0b, #f97316)',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Image src="/star.svg" width={28} height={28} alt="star" />
              </div>
              <div>
                <p style={{ fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.7)', marginBottom: '0.25rem' }}>
                  Overall Impression
                </p>
                <p style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff' }}>
                  <span style={{
                    background: 'linear-gradient(135deg, #f59e0b, #f97316)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>
                    {feedback?.totalScore}
                  </span>
                  <span style={{ fontSize: '1.25rem', color: 'rgba(255, 255, 255, 0.6)' }}>/100</span>
                </p>
              </div>
            </div>

            {/* Date */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.08)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              padding: '1.75rem 2.5rem',
              border: '2px solid rgba(118, 75, 162, 0.3)',
              boxShadow: '0 10px 30px rgba(118, 75, 162, 0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              minWidth: '280px'
            }}>
              <div style={{
                width: '50px',
                height: '50px',
                background: 'linear-gradient(135deg, #667eea, #764ba2)',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Image src="/calendar.svg" width={28} height={28} alt="calendar" />
              </div>
              <div>
                <p style={{ fontSize: '0.9rem', color: 'rgba(255, 255, 255, 0.7)', marginBottom: '0.25rem' }}>
                  Interview Date
                </p>
                <p style={{ fontSize: '1rem', fontWeight: 600, color: '#fff' }}>
                  {feedback?.createdAt
                    ? dayjs(feedback.createdAt).format("MMM D, YYYY h:mm A")
                    : "N/A"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Final Assessment */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.08)',
          backdropFilter: 'blur(20px)',
          borderRadius: '20px',
          padding: '2rem',
          border: '2px solid rgba(102, 126, 234, 0.3)',
          boxShadow: '0 10px 30px rgba(102, 126, 234, 0.15)',
          marginBottom: '2rem'
        }}>
          <h2 style={{
            fontSize: '1.5rem',
            fontWeight: 700,
            color: '#fff',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <span style={{
              width: '8px',
              height: '8px',
              background: 'linear-gradient(135deg, #667eea, #764ba2)',
              borderRadius: '50%',
              display: 'inline-block'
            }}></span>
            Final Assessment
          </h2>
          <p style={{
            fontSize: '1.05rem',
            lineHeight: '1.8',
            color: 'rgba(255, 255, 255, 0.9)'
          }}>
            {feedback?.finalAssessment}
          </p>
        </div>

        {/* Interview Breakdown */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.08)',
          backdropFilter: 'blur(20px)',
          borderRadius: '20px',
          padding: '2rem',
          border: '2px solid rgba(102, 126, 234, 0.3)',
          boxShadow: '0 10px 30px rgba(102, 126, 234, 0.15)',
          marginBottom: '2rem'
        }}>
          <h2 style={{
            fontSize: '1.5rem',
            fontWeight: 700,
            color: '#fff',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <span style={{
              width: '8px',
              height: '8px',
              background: 'linear-gradient(135deg, #667eea, #764ba2)',
              borderRadius: '50%',
              display: 'inline-block'
            }}></span>
            Breakdown of the Interview
          </h2>
          <div className="flex flex-col gap-4">
            {feedback?.categoryScores?.map((category: any, index: number) => (
              <div key={index} style={{
                background: 'rgba(255, 255, 255, 0.05)',
                padding: '1.5rem',
                borderRadius: '16px',
                border: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.75rem',
                  flexWrap: 'wrap',
                  gap: '0.5rem'
                }}>
                  <p style={{
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    color: '#fff'
                  }}>
                    {index + 1}. {category.name}
                  </p>
                  <span style={{
                    background: category.score >= 80 ? 'linear-gradient(135deg, #10b981, #059669)' : 
                                category.score >= 60 ? 'linear-gradient(135deg, #f59e0b, #f97316)' :
                                'linear-gradient(135deg, #ef4444, #dc2626)',
                    padding: '0.5rem 1.25rem',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    fontWeight: 700,
                    color: '#fff'
                  }}>
                    {category.score}/100
                  </span>
                </div>
                <p style={{
                  fontSize: '1rem',
                  lineHeight: '1.7',
                  color: 'rgba(255, 255, 255, 0.85)'
                }}>
                  {category.comment}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Strengths and Improvements Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '2rem',
          marginBottom: '2rem'
        }}>
          {/* Strengths */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.08)',
            backdropFilter: 'blur(20px)',
            borderRadius: '20px',
            padding: '2rem',
            border: '2px solid rgba(16, 185, 129, 0.3)',
            boxShadow: '0 10px 30px rgba(16, 185, 129, 0.15)'
          }}>
            <h3 style={{
              fontSize: '1.5rem',
              fontWeight: 700,
              color: '#fff',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem'
            }}>
              <span style={{
                width: '10px',
                height: '10px',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                borderRadius: '50%',
                display: 'inline-block'
              }}></span>
              Strengths
            </h3>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {feedback?.strengths?.map((strength: any, index: number) => (
                <li key={index} style={{
                  padding: '1rem',
                  marginBottom: '0.75rem',
                  background: 'rgba(16, 185, 129, 0.1)',
                  borderRadius: '12px',
                  color: 'rgba(255, 255, 255, 0.9)',
                  fontSize: '1rem',
                  lineHeight: '1.6',
                  display: 'flex',
                  gap: '0.75rem',
                  alignItems: 'flex-start'
                }}>
                  <span style={{
                    color: '#10b981',
                    fontWeight: 700,
                    fontSize: '1.25rem',
                    flexShrink: 0
                  }}>✓</span>
                  <span>{strength}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Areas for Improvement */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.08)',
            backdropFilter: 'blur(20px)',
            borderRadius: '20px',
            padding: '2rem',
            border: '2px solid rgba(245, 158, 11, 0.3)',
            boxShadow: '0 10px 30px rgba(245, 158, 11, 0.15)'
          }}>
            <h3 style={{
              fontSize: '1.5rem',
              fontWeight: 700,
              color: '#fff',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem'
            }}>
              <span style={{
                width: '10px',
                height: '10px',
                background: 'linear-gradient(135deg, #f59e0b, #f97316)',
                borderRadius: '50%',
                display: 'inline-block'
              }}></span>
              Areas for Improvement
            </h3>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {feedback?.areasForImprovement?.map((area: any, index: number) => (
                <li key={index} style={{
                  padding: '1rem',
                  marginBottom: '0.75rem',
                  background: 'rgba(245, 158, 11, 0.1)',
                  borderRadius: '12px',
                  color: 'rgba(255, 255, 255, 0.9)',
                  fontSize: '1rem',
                  lineHeight: '1.6',
                  display: 'flex',
                  gap: '0.75rem',
                  alignItems: 'flex-start'
                }}>
                  <span style={{
                    color: '#f59e0b',
                    fontWeight: 700,
                    fontSize: '1.25rem',
                    flexShrink: 0
                  }}>→</span>
                  <span>{area}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 w-full max-md:flex-col" style={{ marginTop: '3rem' }}>
          <button style={{
            flex: 1,
            background: 'rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(10px)',
            border: '2px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '16px',
            padding: '1.25rem 2rem',
            fontSize: '1.1rem',
            fontWeight: 600,
            color: '#fff',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)';
            e.currentTarget.style.transform = 'translateY(-2px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
            e.currentTarget.style.transform = 'translateY(0)';
          }}>
            <Link href="/dashboard" className="flex w-full justify-center items-center gap-2" style={{ textDecoration: 'none', color: 'inherit' }}>
              ← Back to Dashboard
            </Link>
          </button>

          <button 
            onClick={downloadPDF}
            disabled={downloadingPDF}
            style={{
              flex: 1,
              background: downloadingPDF ? 'rgba(16, 185, 129, 0.5)' : 'linear-gradient(135deg, #10b981, #059669)',
              border: 'none',
              borderRadius: '16px',
              padding: '1.25rem 2rem',
              fontSize: '1.1rem',
              fontWeight: 600,
              color: '#fff',
              cursor: downloadingPDF ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: '0 10px 30px rgba(16, 185, 129, 0.3)',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              opacity: downloadingPDF ? 0.7 : 1
            }}
            onMouseEnter={(e) => {
              if (!downloadingPDF) {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 15px 40px rgba(16, 185, 129, 0.4)';
              }
            }}
            onMouseLeave={(e) => {
              if (!downloadingPDF) {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 10px 30px rgba(16, 185, 129, 0.3)';
              }
            }}>
            {downloadingPDF ? (
              <>
                <span className="animate-spin">⏳</span> Generating PDF...
              </>
            ) : (
              <>
                📄 Download PDF Report
              </>
            )}
          </button>

          <button style={{
            flex: 1,
            background: 'linear-gradient(135deg, #667eea, #764ba2)',
            border: 'none',
            borderRadius: '16px',
            padding: '1.25rem 2rem',
            fontSize: '1.1rem',
            fontWeight: 600,
            color: '#fff',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            boxShadow: '0 10px 30px rgba(102, 126, 234, 0.3)',
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 15px 40px rgba(102, 126, 234, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 10px 30px rgba(102, 126, 234, 0.3)';
          }}>
            <Link href={`/interview/${id}`} className="flex w-full justify-center items-center gap-2" style={{ textDecoration: 'none', color: 'inherit' }}>
              Retake Interview →
            </Link>
          </button>
        </div>
      </section>
    </div>
  );
};

export default Feedback;
