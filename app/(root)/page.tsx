"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Users, Target, Zap, Shield, Award, TrendingUp, Clock, BookOpen, Video, MessageSquare, BarChart3, CheckCircle2, Star, ArrowRight, Sparkles, Brain, Rocket, Heart, Play, Menu, X, Check } from "lucide-react";
import { subscriptionPlans } from "@/constants";
import { auth } from "@/firebase/client";
import { onAuthStateChanged } from "firebase/auth";

const HomePage = () => {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);

  // Refs for GSAP animations
  const heroRef = useRef(null);
  const howItWorksRef = useRef(null);
  const featuresRef = useRef(null);
  const aboutRef = useRef(null);
  const whyChooseRef = useRef(null);
  const pricingRef = useRef(null);
  const ctaRef = useRef(null);
  const stopPreparingRef = useRef(null);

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
    });

    return () => unsubscribe();
  }, []);

  const handleSubscribe = async (planId: string, priceId?: string, returnUrl?: string) => {
    if (!user) {
      // Redirect to sign-in if not authenticated
      router.push("/sign-in");
      return;
    }

    if (planId === "free") {
      // Redirect to interview page for free plan
      router.push("/interview");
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
      alert(error.message || "Failed to start subscription. Please try again.");
    } finally {
      setLoadingPlanId(null);
    }
  };

  // Add floating animations CSS
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes float-0 {
        0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.3; }
        50% { transform: translateY(-15px) rotate(180deg); opacity: 0.8; }
      }
      @keyframes float-1 {
        0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.4; }
        50% { transform: translateY(-20px) rotate(180deg); opacity: 0.9; }
      }
      @keyframes float-2 {
        0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.3; }
        50% { transform: translateY(-18px) rotate(180deg); opacity: 0.7; }
      }
      @keyframes float-3 {
        0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.5; }
        50% { transform: translateY(-22px) rotate(180deg); opacity: 1; }
      }
      @keyframes float-4 {
        0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.3; }
        50% { transform: translateY(-16px) rotate(180deg); opacity: 0.8; }
      }
      @keyframes float-5 {
        0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.4; }
        50% { transform: translateY(-19px) rotate(180deg); opacity: 0.85; }
      }
      
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
      
      .stacked-card:hover {
        transform: scale(1.02) !important;
        box-shadow: 0 30px 60px rgba(102, 126, 234, 0.2) !important;
      }
      
      .stacked-card:hover .feature-icon {
        transform: scale(1.1);
        box-shadow: 0 12px 30px rgba(102, 126, 234, 0.4) !important;
      }
    `;
    document.head.appendChild(style);
    
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  // Simple GSAP Animations - NO complex logic
  useEffect(() => {
    let cleanup: any = null;

    const initGsap = async () => {
      try {
        const gsap = (await import('gsap')).default;
        const ScrollTrigger = (await import('gsap/ScrollTrigger')).default;
        gsap.registerPlugin(ScrollTrigger);

        // Simple hero fade in
        if (heroRef.current) {
          gsap.from(heroRef.current, { opacity: 0, y: 20, duration: 0.6, ease: "power2.out" });
        }

        // Stats
        gsap.from(".stat-anim", {
          scrollTrigger: { trigger: heroRef.current, start: "top 60%" },
          opacity: 0, y: 20, stagger: 0.1, duration: 0.5
        });

        // How It Works
        gsap.from(".how-it-works-card", {
          scrollTrigger: { trigger: howItWorksRef.current, start: "top 75%" },
          opacity: 0, y: 30, stagger: 0.15, duration: 0.6
        });

        // Features - Stacked Cards Effect
        gsap.set(".stacked-card", { opacity: 1, y: 0 });
        
        features.forEach((_, idx) => {
          gsap.from(`.stacked-card-${idx}`, {
            scrollTrigger: {
              trigger: featuresRef.current,
              start: "top 80%",
              end: "bottom -20%",
              scrub: 1,
            },
            opacity: 0.8,
            y: 50,
            duration: 0.8,
            ease: "power2.out"
          });
        });

        // About
        gsap.from(".about-content", {
          scrollTrigger: { trigger: aboutRef.current, start: "top 75%" },
          opacity: 0, x: -30, duration: 0.6
        });

        gsap.from(".about-cards", {
          scrollTrigger: { trigger: aboutRef.current, start: "top 75%" },
          opacity: 0, x: 30, duration: 0.6, delay: 0.2
        });

        // Why Choose Us
        gsap.from(".why-choose-card", {
          scrollTrigger: { trigger: whyChooseRef.current, start: "top 75%" },
          opacity: 0, y: 20, stagger: 0.1, duration: 0.5
        });

        // Stop Preparing / Start Winning
        gsap.from(".stop-preparing-text", {
          scrollTrigger: { trigger: stopPreparingRef.current, start: "top 80%" },
          opacity: 0, x: -50, duration: 0.8
        });

        gsap.from(".start-winning-text", {
          scrollTrigger: { trigger: stopPreparingRef.current, start: "top 80%" },
          opacity: 0, x: 50, duration: 0.8, delay: 0.2
        });

        // CTA
        gsap.from(".cta-anim", {
          scrollTrigger: { trigger: ctaRef.current, start: "top 75%" },
          opacity: 0, scale: 0.95, duration: 0.6
        });

        cleanup = () => {
          ScrollTrigger.getAll().forEach(t => t.kill());
        };

      } catch (error) {
        console.log("GSAP not loaded");
      }
    };

    const timer = setTimeout(initGsap, 100);
    
    return () => {
      clearTimeout(timer);
      if (cleanup) cleanup();
    };
  }, []);

  const howItWorks = [
    {
      step: "01",
      title: "Create Your Profile",
      description: "Sign up in 30 seconds. Tell us about your target role, industry, and career goals.",
      icon: <Users className="w-8 h-8" />
    },
    {
      step: "02",
      title: "Upload Your Resume",
      description: "Select from behavioral, technical, or case study interviews tailored to your needs.",
      icon: <Target className="w-8 h-8" />
    },
    {
      step: "03",
      title: "Practice with AI",
      description: "Answer questions and receive instant, detailed feedback powered by advanced AI.",
      icon: <Brain className="w-8 h-8" />
    },
    {
      step: "04",
      title: "Track & Improve",
      description: "Monitor your progress with analytics and master your interview skills.",
      icon: <TrendingUp className="w-8 h-8" />
    }
  ];

  const features = [
    {
      icon: <Brain className="w-8 h-8" />,
      title: "AI-Powered Feedback",
      description: "Get instant, personalized feedback on your answers with advanced AI that analyzes content, delivery, tone, and body language.",
      gradient: "from-blue-500 to-purple-600"
    },
    {
      icon: <Video className="w-8 h-8" />,
      title: "Mock Video Interviews",
      description: "Practice with realistic video interviews that simulate actual interview environments from top companies.",
      gradient: "from-purple-500 to-pink-600"
    },
    {
      icon: <BookOpen className="w-8 h-8" />,
      title: "5000+ Questions",
      description: "Access our comprehensive question bank covering behavioral, technical, and case study questions from FAANG companies.",
      gradient: "from-cyan-500 to-blue-600"
    },
    {
      icon: <BarChart3 className="w-8 h-8" />,
      title: "Progress Analytics",
      description: "Track your improvement over time with detailed analytics, performance metrics, and personalized insights.",
      gradient: "from-green-500 to-teal-600"
    },
    {
      icon: <MessageSquare className="w-8 h-8" />,
      title: "Real-time Coaching",
      description: "Receive live suggestions and tips during practice sessions to improve your responses on the spot.",
      gradient: "from-orange-500 to-red-600"
    },
    {
      icon: <Award className="w-8 h-8" />,
      title: "Industry Experts",
      description: "Questions curated by hiring managers and recruiters from Google, Amazon, Microsoft, and other top firms.",
      gradient: "from-indigo-500 to-purple-600"
    }
  ];

  const whyChooseUs = [
    {
      icon: <Zap className="w-6 h-6" />,
      title: "Lightning Fast Feedback",
      description: "Get detailed AI feedback in seconds, not days. Practice more efficiently and improve faster.",
      stat: "< 3 sec"
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: "100% Privacy Guaranteed",
      description: "Your practice sessions are completely private and secure. We never share your data.",
      stat: "Encrypted"
    },
    {
      icon: <TrendingUp className="w-6 h-6" />,
      title: "Proven Success Rate",
      description: "98% of users report improved confidence. 87% receive job offers within 3 months.",
      stat: "98%"
    },
    {
      icon: <Clock className="w-6 h-6" />,
      title: "24/7 Availability",
      description: "Practice anytime, anywhere. Our AI platform is always ready when you are.",
      stat: "24/7"
    }
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(to bottom, #0a0e27, #1a1f3a)', width: '100%' }}>
      {/* Hero Section */}
      <section ref={heroRef} className="hero-section" style={{ 
        position: 'relative', 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        background: `
          linear-gradient(rgba(255, 255, 255, 0.85), rgba(255, 255, 255, 0.9)),
          url('/footer-background.png')
        `,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
        border: '30px solid white',
        borderRadius: '20px',
        margin: '1rem',
        overflow: 'hidden'
      }}>
        
        {/* Noise Overlay */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: `
            radial-gradient(circle at 25% 25%, rgba(255, 255, 255, 0.2) 0%, transparent 50%),
            radial-gradient(circle at 75% 75%, rgba(255, 255, 255, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.05) 0%, transparent 50%)
          `,
          opacity: 0.4,
          zIndex: 1,
          pointerEvents: 'none'
        }} />
        
        {/* Grain Texture Overlay */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: `
            repeating-linear-gradient(
              0deg,
              transparent,
              transparent 2px,
              rgba(255, 255, 255, 0.03) 2px,
              rgba(255, 255, 255, 0.03) 4px
            ),
            repeating-linear-gradient(
              90deg,
              transparent,
              transparent 2px,
              rgba(255, 255, 255, 0.03) 2px,
              rgba(255, 255, 255, 0.03) 4px
            )
          `,
          opacity: 0.6,
          zIndex: 2,
          pointerEvents: 'none'
        }} />
        {/* Social Icons - Left Side */}
        <div style={{ position: 'fixed', left: '2rem', top: '50%', transform: 'translateY(-50%)', zIndex: 10, display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <a href="https://twitter.com" target="_blank" style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(0, 0, 0, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.3s', cursor: 'pointer'}}>
            <svg width="18" height="18" fill="#333" viewBox="0 0 24 24">
              <path d="M22.162 5.656c-.793.352-1.644.59-2.538.698a4.43 4.43 0 0 0 1.944-2.445 8.86 8.86 0 0 1-2.807 1.073a4.415 4.415 0 0 0-7.516 4.024 12.53 12.53 0 0 1-9.095-4.612 4.414 4.414 0 0 0 1.366 5.892 4.4 4.4 0 0 1-2-.553v.056a4.415 4.415 0 0 0 3.54 4.327 4.43 4.43 0 0 1-1.996.076 4.417 4.417 0 0 0 4.123 3.066A8.85 8.85 0 0 1 2 19.54a12.47 12.47 0 0 0 6.756 1.98c8.108 0 12.544-6.717 12.544-12.544 0-.191-.004-.381-.013-.57a8.96 8.96 0 0 0 2.19-2.29l-.005-.004z"/>
            </svg>
          </a>
          <a href="https://facebook.com" target="_blank" style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(0, 0, 0, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.3s', cursor: 'pointer' }}>
            <svg width="18" height="18" fill="#333" viewBox="0 0 24 24">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
            </svg>
          </a>
          <a href="https://youtube.com" target="_blank" style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(0, 0, 0, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.3s', cursor: 'pointer' }}>
            <svg width="18" height="18" fill="#333" viewBox="0 0 24 24">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
            </svg>
          </a>
          </div>

        {/* Main Content */}
        <div style={{ maxWidth: '1400px', margin: '0 auto', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4rem', position: 'relative', zIndex: 3 }}>
          
          {/* Left Content */}
          <div style={{ paddingLeft: '2rem', textAlign: 'center', maxWidth: '800px' }}>
            
            <h1 style={{ fontSize: 'clamp(3rem, 6vw, 5.5rem)', fontWeight: 900, lineHeight: 1.1, marginBottom: '2rem', color: '#0a0e27', fontFamily: 'Georgia, serif', letterSpacing: '-0.03em' }}>
              Ace Your
              <br />
              <span style={{ fontStyle: 'italic', fontFamily: 'Georgia, serif' }}>Next Interview</span>
              <br />
              <span style={{ background: 'linear-gradient(135deg, #3b82f6, #8b5cf6, #ec4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>with AI-Powered</span>
              <br />
              <span style={{ background: 'linear-gradient(135deg, #ec4899, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Confidence</span>
          </h1>
          
            <div style={{ width: '80px', height: '4px', background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)', marginBottom: '2rem', borderRadius: '2px', margin: '0 auto 2rem' }} />
            
            <p style={{ fontSize: '1.1rem', color: '#64748b', maxWidth: '500px', lineHeight: 1.7, marginBottom: '3rem', margin: '0 auto 3rem' }}>
              Master your interview skills with AI-powered practice sessions. Get personalized feedback, real-time coaching, and confidence-building exercises designed to help you land your dream job.
            </p>
            
            <a 
              href="/interview" 
              style={{ 
                display: 'inline-block',
                padding: '1rem 2.5rem', 
                fontSize: '1rem', 
                fontWeight: 600, 
                color: '#0a0e27', 
                background: '#fbbf24',
                border: 'none', 
                borderRadius: '8px', 
                cursor: 'pointer', 
                textDecoration: 'none',
                transition: 'all 0.3s',
                boxShadow: '0 4px 15px rgba(251, 191, 36, 0.3)'
              }}
            >
              Start Interview
            </a>
          </div>
                </div>

        {/* Scroll Indicator */}
        <div style={{ position: 'absolute', bottom: '3rem', left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
        </div>

        <style jsx>{`
          @keyframes float {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-20px); }
          }
          @keyframes bounce {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
          }
        `}</style>
      </section>

      {/* How It Works Section */}
      <section ref={howItWorksRef} id="how-it-works" style={{ padding: '8rem 3rem', background: 'linear-gradient(to bottom, #1a1f3a, #0a0e27)' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto 5rem' }}>
            <div style={{ display: 'inline-block', padding: '0.5rem 1.25rem', background: 'rgba(102, 126, 234, 0.15)', border: '1px solid rgba(102, 126, 234, 0.3)', borderRadius: '50px', fontSize: '0.875rem', color: '#667eea', marginBottom: '1.5rem', fontWeight: 600, textTransform: 'uppercase' }}>
              How It Works
            </div>
            <h2 style={{ fontSize: 'clamp(2.5rem, 5vw, 3.5rem)', fontWeight: 700, marginBottom: '1.5rem', color: '#fff' }}>
              Start Your Journey in 4 Simple Steps
            </h2>
            <p style={{ fontSize: '1.15rem', color: 'rgba(255, 255, 255, 0.7)', lineHeight: 1.7 }}>
              Get interview-ready in minutes with our streamlined process
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '3rem' }}>
            {howItWorks.map((item, idx) => (
              <div key={idx} className="how-it-works-card" style={{ padding: '2.5rem', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '16px', backdropFilter: 'blur(10px)' }}>
                  <div style={{ fontSize: '3rem', fontWeight: 700, color: 'rgba(255, 255, 255, 0.1)', marginBottom: '1rem' }}>
                    {item.step}
                  </div>
                <div style={{ width: '56px', height: '56px', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '12px', background: 'linear-gradient(135deg, #667eea, #764ba2)', color: '#fff' }}>
                    {item.icon}
                  </div>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '1rem', color: '#fff' }}>
                    {item.title}
                  </h3>
                  <p style={{ color: 'rgba(255, 255, 255, 0.7)', lineHeight: 1.7, fontSize: '0.95rem' }}>
                    {item.description}
                  </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section - Stacked Cards */}
      <section ref={featuresRef} style={{ 
        padding: '8rem 3rem 35rem', 
        background: 'linear-gradient(to bottom, #0a0e27, #1a1f3a)', 
        minHeight: '100vh'
      }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto 8rem' }}>
            <div style={{ display: 'inline-block', padding: '0.5rem 1.25rem', background: 'rgba(118, 75, 162, 0.15)', border: '1px solid rgba(118, 75, 162, 0.3)', borderRadius: '50px', fontSize: '0.875rem', color: '#a78bfa', marginBottom: '1.5rem', fontWeight: 600, textTransform: 'uppercase' }}>
              Key Features
            </div>
            <h2 style={{ fontSize: 'clamp(2.5rem, 5vw, 3.5rem)', fontWeight: 700, marginBottom: '1.5rem', color: '#fff' }}>
              Everything You Need to Succeed
            </h2>
            <p style={{ fontSize: '1.15rem', color: 'rgba(255, 255, 255, 0.7)', lineHeight: 1.7 }}>
              Powerful tools designed to transform your interview performance
            </p>
          </div>
          
          {/* Stacked Cards Container */}
          <div style={{ 
            position: 'relative',
            maxWidth: '400px',
            margin: '0 auto',
            height: '1200px'
          }}>
            {features.map((feature, idx) => (
              <div
                key={idx}
                className={`stacked-card stacked-card-${idx}`}
                style={{
                  position: 'sticky',
                  top: `${10 + idx * 25}px`,
                  padding: '2.5rem',
                  background: 'rgba(255, 255, 255, 0.05)',
                  borderRadius: '20px',
                  backdropFilter: 'blur(20px)',
                  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                  overflow: 'hidden',
                  margin: '0 auto 0.5rem',
                  width: '100%',
                  maxWidth: '380px',
                  boxSizing: 'border-box',
                  zIndex: idx + 1,
                  transform: `scale(${1 - idx * 0.03})`,
                  boxShadow: `0 ${20 + idx * 10}px ${40 + idx * 20}px rgba(0, 0, 0, 0.3)`,
                  backgroundImage: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1))',
                  border: '2px solid transparent',
                  backgroundClip: 'padding-box'
                }}
              >
                {/* Gradient border effect */}
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  borderRadius: '20px',
                  padding: '2px',
                  background: 'linear-gradient(135deg, #667eea, #764ba2, #a78bfa)',
                  WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                  WebkitMaskComposite: 'exclude',
                  mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                  maskComposite: 'exclude',
                  zIndex: -1
                }} />

                <div className="feature-icon" style={{
                  width: '60px',
                  height: '60px',
                  marginBottom: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '14px',
                  background: 'linear-gradient(135deg, #667eea, #764ba2)',
                  color: '#fff',
                  padding: 0,
                  boxShadow: '0 8px 25px rgba(102, 126, 234, 0.3)',
                  transition: 'all 0.3s ease'
                }}>
                  {feature.icon}
                </div>
                
                <h3 style={{ 
                  fontSize: '1.35rem', 
                  fontWeight: 700, 
                  marginBottom: '1rem', 
                  color: '#fff' 
                }}>
                  {feature.title}
                </h3>
                
                <p style={{ 
                  color: 'rgba(255, 255, 255, 0.7)', 
                  lineHeight: 1.7, 
                  fontSize: '0.95rem' 
                }}>
                  {feature.description}
                </p>

                {/* Floating particles effect */}
                <div style={{
                  position: 'absolute',
                  top: '20px',
                  right: '20px',
                  width: '6px',
                  height: '6px',
                  background: 'rgba(255, 255, 255, 0.3)',
                  borderRadius: '50%',
                  animation: `float-${idx} 3s ease-in-out infinite ${idx * 0.5}s`
                }} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section ref={aboutRef} id="about" style={{ padding: '8rem 3rem', background: 'linear-gradient(to bottom, #1a1f3a, #0a0e27)' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '4rem', alignItems: 'center' }}>
            <div className="about-content">
              <div style={{ display: 'inline-block', padding: '0.5rem 1.25rem', background: 'rgba(102, 126, 234, 0.15)', border: '1px solid rgba(102, 126, 234, 0.3)', borderRadius: '50px', fontSize: '0.875rem', color: '#667eea', marginBottom: '1.5rem', fontWeight: 600, textTransform: 'uppercase' }}>
                About Us
            </div>
              <h2 style={{ fontSize: 'clamp(2.5rem, 5vw, 3.5rem)', fontWeight: 700, marginBottom: '1.5rem', color: '#fff' }}>
                Empowering Careers Through Innovation
            </h2>
              <p style={{ fontSize: '1.1rem', color: 'rgba(255, 255, 255, 0.75)', lineHeight: 1.8, marginBottom: '2rem' }}>
                Founded in 2020 by former tech recruiters and AI specialists, NextHire was born from a simple mission: to democratize access to world-class interview preparation.
              </p>
              <p style={{ fontSize: '1.05rem', color: 'rgba(255, 255, 255, 0.7)', lineHeight: 1.8 }}>
                We've helped over 50,000 job seekers across 150+ countries transform their interview performance using cutting-edge AI technology.
              </p>
              </div>
              
            <div className="about-cards" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              <div style={{ padding: '2.5rem', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '16px', backdropFilter: 'blur(10px)' }}>
                <Heart className="w-10 h-10" style={{ color: '#667eea', marginBottom: '1.5rem' }} />
                <h3 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#fff', marginBottom: '1rem' }}>Our Mission</h3>
                <p style={{ color: 'rgba(255, 255, 255, 0.7)', lineHeight: 1.7 }}>
                  To democratize access to world-class interview preparation through cutting-edge AI technology.
                </p>
              </div>
              
              <div style={{ padding: '2.5rem', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '16px', backdropFilter: 'blur(10px)' }}>
                <Rocket className="w-10 h-10" style={{ color: '#a78bfa', marginBottom: '1.5rem' }} />
                <h3 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#fff', marginBottom: '1rem' }}>Our Vision</h3>
                <p style={{ color: 'rgba(255, 255, 255, 0.7)', lineHeight: 1.7 }}>
                  To become the global standard for interview preparation, leveraging AI to continuously improve.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section ref={whyChooseRef} style={{ padding: '8rem 3rem', background: 'linear-gradient(to bottom, #0a0e27, #1a1f3a)' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto 5rem' }}>
            <h2 style={{ fontSize: 'clamp(2.5rem, 5vw, 3.5rem)', fontWeight: 700, marginBottom: '1.5rem', color: '#fff' }}>
              Why Choose Us
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '2rem' }}>
            {whyChooseUs.map((item, idx) => (
              <div key={idx} className="why-choose-card" style={{ padding: '2.5rem', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '16px', textAlign: 'center' }}>
                <div style={{ width: '64px', height: '64px', margin: '0 auto 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: 'linear-gradient(135deg, #667eea, #764ba2)', color: '#fff' }}>
                  {item.icon}
                </div>
                <div style={{ fontSize: '2rem', fontWeight: 700, color: '#667eea', marginBottom: '1rem' }}>
                  {item.stat}
                </div>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '1rem', color: '#fff' }}>
                  {item.title}
                </h3>
                <p style={{ color: 'rgba(255, 255, 255, 0.7)', lineHeight: 1.7 }}>
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section ref={pricingRef} style={{ padding: '8rem 3rem', background: 'linear-gradient(to bottom, #1a1f3a, #0a0e27)' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto 5rem' }}>
            <div style={{ display: 'inline-block', padding: '0.5rem 1.25rem', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '50px', fontSize: '0.875rem', color: '#10b981', marginBottom: '1.5rem', fontWeight: 600, textTransform: 'uppercase' }}>
              Pricing Plans
            </div>
            <h2 style={{ fontSize: 'clamp(2.5rem, 5vw, 3.5rem)', fontWeight: 700, marginBottom: '1.5rem', color: '#fff' }}>
              Choose Your Perfect Plan
            </h2>
            <p style={{ fontSize: '1.15rem', color: 'rgba(255, 255, 255, 0.7)', lineHeight: 1.7 }}>
              Start free, upgrade anytime. All plans include our core features.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
            {subscriptionPlans.map((plan, idx) => (
              <div 
                key={plan.id} 
                style={{ 
                  position: 'relative',
                  padding: '2.5rem', 
                  background: plan.popular ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(59, 130, 246, 0.2))' : 'rgba(255, 255, 255, 0.05)', 
                  border: plan.popular ? '2px solid rgba(16, 185, 129, 0.6)' : '1px solid rgba(255, 255, 255, 0.1)', 
                  borderRadius: '20px', 
                  backdropFilter: 'blur(10px)',
                  transform: plan.popular ? 'scale(1.05)' : 'scale(1)',
                  boxShadow: plan.popular ? '0 20px 60px rgba(16, 185, 129, 0.4)' : 'none',
                  transition: 'all 0.3s ease',
                  opacity: 1
                }}
              >
                {plan.popular && (
                  <div style={{ 
                    position: 'absolute', 
                    top: '-12px', 
                    left: '50%', 
                    transform: 'translateX(-50%)',
                    background: 'linear-gradient(135deg, #10b981, #3b82f6)',
                    color: '#fff',
                    padding: '0.5rem 1.5rem',
                    borderRadius: '50px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    boxShadow: '0 4px 15px rgba(16, 185, 129, 0.4)'
                  }}>
                    Most Popular
                  </div>
                )}
                
                <h3 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '1rem', color: '#fff' }}>
                  {plan.name}
                </h3>
                
                <div style={{ marginBottom: '2rem' }}>
                  <span style={{ fontSize: '3.5rem', fontWeight: 800, color: plan.popular ? '#14f195' : '#fff' }}>
                    ${plan.price}
                  </span>
                  <span style={{ fontSize: '1.1rem', color: 'rgba(255, 255, 255, 0.8)' }}>
                    /{plan.interval}
                  </span>
                </div>

                <ul style={{ marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {plan.features.map((feature, featureIdx) => (
                    <li key={featureIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                      <Check className="w-5 h-5" style={{ color: '#10b981', flexShrink: 0, marginTop: '0.125rem' }} />
                      <span style={{ color: '#ffffff', fontSize: '0.95rem', lineHeight: 1.6 }}>
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                <button 
                  onClick={() => handleSubscribe(plan.id, plan.priceId)}
                  disabled={loadingPlanId === plan.id}
                  style={{ 
                    display: 'block',
                    width: '100%',
                    padding: '1rem 2rem', 
                    fontSize: '1rem', 
                    fontWeight: 700, 
                    color: '#ffffff',
                    background: loadingPlanId === plan.id 
                      ? 'rgba(100, 100, 100, 0.5)' 
                      : plan.popular 
                        ? 'linear-gradient(135deg, #10b981, #3b82f6)' 
                        : 'rgba(255, 255, 255, 0.15)',
                    border: plan.popular ? 'none' : '1px solid rgba(255, 255, 255, 0.2)', 
                    borderRadius: '10px', 
                    cursor: loadingPlanId === plan.id ? 'not-allowed' : 'pointer', 
                    textDecoration: 'none',
                    textAlign: 'center',
                    transition: 'all 0.3s',
                    boxShadow: plan.popular ? '0 8px 25px rgba(16, 185, 129, 0.5)' : 'none',
                    opacity: loadingPlanId === plan.id ? 0.6 : 1
                  }}
                  onMouseEnter={(e) => {
                    if (loadingPlanId !== plan.id) {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = plan.popular ? '0 12px 35px rgba(16, 185, 129, 0.6)' : '0 8px 20px rgba(255, 255, 255, 0.2)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = plan.popular ? '0 8px 25px rgba(16, 185, 129, 0.5)' : 'none';
                  }}
                >
                  {loadingPlanId === plan.id ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                      <div style={{ 
                        width: '1rem', 
                        height: '1rem', 
                        border: '2px solid rgba(255, 255, 255, 0.3)', 
                        borderTopColor: '#fff', 
                        borderRadius: '50%', 
                        animation: 'spin 0.8s linear infinite' 
                      }} />
                      Processing...
                    </div>
                  ) : plan.id === 'free' ? 'Get Started Free' : 'Subscribe Now'}
                </button>
              </div>
            ))}
          </div>

          {/* Additional Info */}
          <div style={{ textAlign: 'center', marginTop: '4rem' }}>
            <p style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.95rem', marginBottom: '1rem' }}>
              All plans include secure payment processing and can be cancelled anytime.
            </p>
            <a 
              href="/pricing" 
              style={{ 
                color: '#10b981', 
                textDecoration: 'none', 
                fontSize: '1rem',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.3s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#14f195';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#10b981';
              }}
            >
              View detailed pricing comparison
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section ref={ctaRef} style={{ padding: '8rem 3rem', background: 'linear-gradient(to bottom, #1a1f3a, #0a0e27)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div className="cta-anim" style={{ padding: '4rem 3rem', background: 'linear-gradient(135deg, #667eea, #764ba2)', borderRadius: '20px', textAlign: 'center' }}>
              <Sparkles className="w-16 h-16 mx-auto mb-4" style={{ color: '#fff' }} />
              
              <h2 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 700, marginBottom: '1.5rem', color: '#fff' }}>
                Ready to Ace Your Next Interview?
            </h2>
            
              <p style={{ fontSize: '1.2rem', color: 'rgba(255, 255, 255, 0.9)', marginBottom: '2.5rem', lineHeight: 1.7, maxWidth: '700px', margin: '0 auto 2.5rem' }}>
              Join 50,000+ candidates who are already practicing smarter and landing their dream jobs.
            </p>
            
            <a 
              href="/interview" 
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '1.1rem 2.5rem', fontSize: '1.1rem', fontWeight: 600, color: '#667eea', background: '#fff', borderRadius: '8px', textDecoration: 'none', cursor: 'pointer' }}
                >
                  Start Your Free Practice
                  <ArrowRight className="w-5 h-5" />
                </a>
          </div>
        </div>
      </section>

      {/* Stop Preparing Start Winning */}
      <section ref={stopPreparingRef} style={{ padding: '1rem 3rem', background: '#000', textAlign: 'center' }}>
        <h2 className="stop-preparing-text" style={{ fontSize: '6vw', fontWeight: 800, backgroundImage: 'linear-gradient(90deg, #FF6B6B, rgb(145, 166, 187), rgb(248, 98, 52))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: '2rem' }}>
          Stop Preparing.
        </h2>
        <h2 className="start-winning-text" style={{ fontSize: '8vw', fontWeight: 800, backgroundImage: 'linear-gradient(90deg, rgb(157, 192, 140), rgb(233, 215, 146), rgb(138, 148, 196))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Start Winning.
        </h2>
      </section>
    </div>
  );
};

export default HomePage;