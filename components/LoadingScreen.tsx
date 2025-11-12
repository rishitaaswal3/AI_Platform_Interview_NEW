"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";

const LoadingScreen = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState("Loading...");
  const pathname = usePathname();

  useEffect(() => {
    setIsLoading(true);
    
    const getLoadingText = (path: string) => {
      switch (path) {
        case "/":
          return "Loading Homepage";
        case "/interview":
          return "Preparing Interview";
        case "/practice":
          return "Loading Practice";
        case "/dashboard":
          return "Loading Dashboard";
        case "/contact":
          return "Loading Contact";
        default:
          return "Loading";
      }
    };

    setLoadingText(getLoadingText(pathname));

    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 800);

    return () => clearTimeout(timer);
  }, [pathname]);

  if (!isLoading) return null;

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        background: 'linear-gradient(135deg,rgb(155, 155, 155),rgb(230, 224, 216))',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
      }}
    >
      {/* Simple Animated Logo */}
      <div style={{
        width: '120px',
        height: '120px',
        position: 'relative',
        marginBottom: '2rem',
      }}>
        {/* Rotating Circle */}
        <div style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          border: '4px solid transparent',
          borderTop: '4px solid #667eea',
          borderRight: '4px solid #764ba2',
          borderRadius: '50%',
          animation: 'spin 1.2s linear infinite',
        }} />

        {/* Inner Glow */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '80px',
          height: '80px',
          background: 'linear-gradient(135deg, #667eea, #764ba2)',
          borderRadius: '50%',
          opacity: 0.2,
          animation: 'pulse 2s ease-in-out infinite',
        }} />

        {/* Center Icon */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          fontSize: '3rem',
        }}>
          
        </div>
      </div>

      {/* Loading Text */}
      <div style={{
        fontSize: '1.5rem',
        fontWeight: '700',
        color: '#fff',
        marginBottom: '0.5rem',
        letterSpacing: '1px',
      }}>
        {loadingText}
      </div>

      {/* Animated Dots */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '3rem' }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              width: '8px',
              height: '8px',
              background: 'linear-gradient(135deg, #667eea, #764ba2)',
              borderRadius: '50%',
              animation: `bounce 1s ease-in-out infinite`,
              animationDelay: `${i * 0.15}s`,
            }}
          />
        ))}
      </div>

      {/* Brand */}
      <div style={{
        fontSize: '2rem',
        fontWeight: '800',
        background: 'linear-gradient(135deg, #667eea, #764ba2)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
        letterSpacing: '2px',
      }}>
        NextHire
      </div>

      {/* Tagline */}
      <div style={{
        fontSize: '0.9rem',
        color: 'rgba(255, 255, 255, 0.5)',
        marginTop: '0.5rem',
      }}>
        AI-Powered Interview Prep
      </div>

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        @keyframes pulse {
          0%, 100% { 
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.2;
          }
          50% { 
            transform: translate(-50%, -50%) scale(1.1);
            opacity: 0.3;
          }
        }

        @keyframes bounce {
          0%, 80%, 100% { 
            transform: translateY(0);
            opacity: 0.5;
          }
          40% { 
            transform: translateY(-12px);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
};

export default LoadingScreen;