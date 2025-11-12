"use client";

import { useState, useEffect, useRef } from "react";
import { auth } from "@/firebase/client";
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged
} from "firebase/auth";
import { signIn, signUp } from "@/lib/actions/auth.action";
import { useRouter, usePathname } from "next/navigation";
import styles from "./Navbar.module.css";

const Navbar = () => {
  const router = useRouter();
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [showAuthDropdown, setShowAuthDropdown] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);

  // Prevent background scrolling when panel is open
  useEffect(() => {
    if (showAuthDropdown) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showAuthDropdown]);

  // Close panel when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showAuthDropdown) {
        const target = event.target as HTMLElement;
        const panel = document.querySelector('[data-auth-panel]') as HTMLElement;
        if (panel && !panel.contains(target)) {
          handleAuthDropdownClose();
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showAuthDropdown]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isNavbarVisible, setIsNavbarVisible] = useState(true);
  const [showCornerLogo, setShowCornerLogo] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setIsScrolled(currentScrollY > 20);

      // Show/hide navbar based on scroll direction
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        // Scrolling down and past threshold - hide navbar, show corner logo (except on practice page)
        setIsNavbarVisible(false);
        setShowCornerLogo(pathname !== "/practice");
      } else if (currentScrollY < lastScrollY || currentScrollY <= 100) {
        // Scrolling up or near top - show navbar, hide corner logo
        setIsNavbarVisible(true);
        setShowCornerLogo(false);
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  // Handle click outside dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isClickInsideDropdown = dropdownRef.current?.contains(target);
      const isClickOnProfileButton = profileButtonRef.current?.contains(target);
      
      // Close only if click is outside both dropdown and profile button
      if (!isClickInsideDropdown && !isClickOnProfileButton) {
        setShowAuthDropdown(false);
      }
    };

    if (showAuthDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showAuthDropdown]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        // User is signed in
        console.log('Firebase User:', firebaseUser); // Debug log
        const userData = {
          id: firebaseUser.uid,
          name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
          email: firebaseUser.email || '',
          profileURL: firebaseUser.photoURL || null
        };
        console.log('User Data:', userData); // Debug log
        setUser(userData);
        setIsLoggedIn(true);
      } else {
        // User is signed out
        setUser(null);
        setIsLoggedIn(false);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Handle hash navigation for about section
  useEffect(() => {
    const handleHashNavigation = () => {
      if (window.location.hash === '#about') {
        setTimeout(() => {
          const aboutSection = document.getElementById('about');
          if (aboutSection) {
            aboutSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100);
      }
    };

    // Handle initial load
    handleHashNavigation();

    // Handle hash changes
    window.addEventListener('hashchange', handleHashNavigation);
    return () => window.removeEventListener('hashchange', handleHashNavigation);
  }, []);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    
    if (href === "/about") {
      // Check if we're already on the home page
      const currentPath = window.location.pathname;
      if (currentPath === "/") {
        // Already on home page, just scroll to about section
        const aboutSection = document.getElementById('about');
        if (aboutSection) {
          aboutSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else {
        // Navigate to home page with hash to scroll to about section
        router.push("/#about");
      }
    } else if (href === "/") {
      // Handle home navigation - use router.push but with a small delay to ensure proper loading
      router.push("/");
      // Force scroll to top to ensure hero section is visible
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 100);
    } else {
      // For all other routes, use Next.js router navigation
      router.push(href);
    }
  };

  const handleAuthDropdownToggle = () => {
    setShowAuthDropdown(!showAuthDropdown);
  };

  const handleAuthDropdownClose = () => {
    setShowAuthDropdown(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (authMode === 'signup') {
        if (formData.password !== formData.confirmPassword) {
          alert('Passwords do not match!');
          return;
        }

        const userCredential = await createUserWithEmailAndPassword(
          auth,
          formData.email,
          formData.password
        );

        const result = await signUp({
          uid: userCredential.user.uid,
          name: formData.name,
          email: formData.email,
          password: formData.password,
        });

        if (!result.success) {
          alert(result.message);
          return;
        }

        alert('Account created successfully!');
        setAuthMode('login');
        setFormData({ name: '', email: '', password: '', confirmPassword: '' });
      } else {
        const userCredential = await signInWithEmailAndPassword(
          auth,
          formData.email,
          formData.password
        );

        const idToken = await userCredential.user.getIdToken();
        if (!idToken) {
          alert('Sign in Failed. Please try again.');
          return;
        }

        await signIn({
          email: formData.email,
          idToken,
        });

        setShowAuthDropdown(false);
        setFormData({ name: '', email: '', password: '', confirmPassword: '' });
        alert('Signed in successfully!');
        router.push('/');
      }
    } catch (error: any) {
      console.error('Authentication error:', error);
      alert(`Error: ${error.message || 'Authentication failed'}`);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setIsGoogleLoading(true);
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      
      const idToken = await userCredential.user.getIdToken();
      if (!idToken) {
        alert('Google Sign-In failed. Please try again.');
        return;
      }

      await signIn({
        email: userCredential.user.email || '',
        idToken,
      });

      setShowAuthDropdown(false);
      alert('Signed in with Google successfully!');
      router.push('/');
    } catch (error: any) {
      console.error('Google Sign-In error:', error);
      alert(`Google Sign-In failed: ${error.message || 'Please try again'}`);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await firebaseSignOut(auth);
      setIsLoggedIn(false);
      setUser(null);
      setShowAuthDropdown(false);
      router.push('/');
      alert('You have been logged out successfully.');
    } catch (error) {
      console.error('Logout error:', error);
      alert('Error logging out');
    }
  };

  const switchAuthMode = () => {
    setAuthMode(authMode === 'signup' ? 'login' : 'signup');
    setFormData({ name: '', email: '', password: '', confirmPassword: '' });
  };

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/interview", label: "Interview" },
    { href: "/practice", label: "Practice" },
    { href: "/about", label: "About Us" }
  ];

  return (
    <>

      <nav className={`${styles.navbar} ${isScrolled ? styles.scrolled : ''} ${isNavbarVisible ? styles['navbar-show'] : styles['navbar-hide']}`} style={{ zIndex: 9999, }}>
        <div className={styles['navbar-container']}>
          <div className={styles['logo-section']} onClick={() => {
            router.push("/");
          }}>
            {/* <div className={styles['logo-icon']}>NH</div> */}
            <span className={styles['logo-text']}>NextHire</span>
          </div>

          <div className={styles['nav-links']}>
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`${styles['nav-link']} ${pathname === link.href ? styles.active : ''}`}
                onClick={(e) => handleNavClick(e, link.href)}
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className={styles['nav-actions']} style={{ position: 'relative', zIndex: 10001, display: 'flex', alignItems: 'center' }}>
            {isLoading ? (
              <div style={{ width: '80px', height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: '20px', height: '20px', border: '2px solid rgba(34, 197, 94, 0.3)', borderTop: '2px solid rgb(48, 184, 98)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
              </div>
            ) : !isLoggedIn ? (
              <button 
                onClick={handleAuthDropdownToggle}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                  color: 'white',
                  padding: '9px 24px',
                  borderRadius: '9999px',
                  fontWeight: 500,
                  fontSize: '15px',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 4px 14px rgba(34, 197, 94, 0.4)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px) scale(1.05)';
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(34, 197, 94, 0.5)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0) scale(1)';
                  e.currentTarget.style.boxShadow = '0 4px 14px rgba(34, 197, 94, 0.4)';
                }}
              >
                Login
              </button>
            ) : (
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <button 
                  ref={profileButtonRef}
                  onClick={handleAuthDropdownToggle}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'transparent',
                    padding: '4px',
                    borderRadius: '50%',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    minWidth: '50px',
                    minHeight: '50px',
                    overflow: 'visible',
                    
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                >
                  {user?.profileURL ? (
                    <img 
                      src={user.profileURL} 
                      alt="Profile" 
                      style={{ 
                        width: '42px', 
                        height: '42px', 
                        borderRadius: '50%', 
                        border: '2px solid #22c55e',
                        objectFit: 'cover',
                        boxShadow: '0 2px 8px rgba(34, 197, 94, 0.3)',
                        display: 'block',
                        flexShrink: 0
                      }}
                      onLoad={() => console.log('Profile image loaded successfully')}
                      onError={(e) => {
                        console.log('Profile image failed to load:', user.profileURL);
                        e.currentTarget.style.display = 'none';
                        const nextElement = e.currentTarget.nextElementSibling as HTMLElement;
                        if (nextElement) {
                          nextElement.style.display = 'flex';
                        }
                      }}
                    />
                  ) : null}
                  <div style={{ 
                    width: '42px', 
                    height: '42px', 
                    padding: '4px',
                    background: 'linear-gradient(135deg, #22c55e, #16a34a)', 
                    borderRadius: '50%', 
                    display: user?.profileURL ? 'none' : 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    fontSize: '18px', 
                    fontWeight: 'bold', 
                    color: 'white', 
                    border: '2px solid #22c55e',
                    boxShadow: '0 2px 8px rgba(34, 197, 94, 0.3)',
                    flexShrink: 0
                  }}>
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                </button>

                {showAuthDropdown && (
                  <>
                    <style>
                      {`
                        @keyframes smoothDropdownSlideIn {
                          0% {
                            opacity: 0;
                            transform: translateY(-10px) scale(0.95);
                          }
                          100% {
                            opacity: 1;
                            transform: translateY(0) scale(1);
                          }
                        }
                      `}
                    </style>
                    <div 
                      ref={dropdownRef}
                      style={{ 
                        position: 'absolute', 
                        top: 'calc(100% + 10px)', 
                        right: 0, 
                        width: '280px', 
                        height: '350px',
                        background: 'white', 
                        borderRadius: '20px', 
                        boxShadow: '0 20px 60px rgba(0,0,0,0.15)', 
                        border: '1px solid rgba(0,0,0,0.08)', 
                        zIndex: 1000, 
                        animation: 'smoothDropdownSlideIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)', 
                        overflow: 'hidden',
                        transformOrigin: 'top right'
                      }}
                    >
                    <div style={{ 
                      padding: '24px 10px', 
                      borderBottom: '1px solid #e5e7eb', 
                      background: 'linear-gradient(135deg,rgb(11, 46, 22),rgb(144, 206, 166))' 
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        {user?.profileURL ? (
                          <img 
                            src={user.profileURL} 
                            alt="Profile" 
                            style={{ 
                              width: '46px', 
                              height: '46px', 
                              borderRadius: '50%', 
                              border: '3px solid #22c55e',
                              boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3)',
                              objectFit: 'cover'
                            }}
                            onLoad={() => console.log('Dropdown profile image loaded successfully')}
                            onError={(e) => {
                              console.log('Dropdown profile image failed to load:', user.profileURL);
                              e.currentTarget.style.display = 'none';
                              const nextElement = e.currentTarget.nextElementSibling as HTMLElement;
                              if (nextElement) {
                                nextElement.style.display = 'flex';
                              }
                            }}
                          />
                        ) : null}
                        <div style={{ 
                          width: '52px', 
                          height: '52px', 
                          background: 'linear-gradient(135deg, #22c55e, #16a34a)', 
                          borderRadius: '50%', 
                          display: user?.profileURL ? 'none' : 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center', 
                          fontSize: '22px', 
                          fontWeight: 'bold', 
                          color: 'white', 
                          border: '3px solid white', 
                          boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3)' 
                        }}>
                          {user?.name?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div style={{ flex: 1, overflow: 'hidden' }}>
                          <div style={{ 
                            fontWeight: 600, 
                            color: '#1f2937', 
                            fontSize: '16px', 
                            overflow: 'hidden', 
                            textOverflow: 'ellipsis', 
                            whiteSpace: 'nowrap',
                            marginBottom: '4px'
                          }}>
                            {user?.name || 'User'}
                          </div>
                          <div style={{ 
                            fontSize: '14px', 
                            color: '#6b7280', 
                            overflow: 'hidden', 
                            textOverflow: 'ellipsis', 
                            whiteSpace: 'nowrap' 
                          }}>
                            {user?.email || ''}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div style={{ padding: '12px' }}>
                      <button 
                        onClick={() => { router.push('/profile'); setShowAuthDropdown(false); }}
                        style={{ 
                          width: '100%', 
                          textAlign: 'left', 
                          padding: '14px 18px', 
                          color: '#374151', 
                          borderRadius: '12px', 
                          border: 'none', 
                          background: 'transparent', 
                          cursor: 'pointer', 
                          transition: 'all 0.2s ease', 
                          fontSize: '15px', 
                          fontWeight: 500,
                          marginBottom: '4px',
                          
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#f9fafb';
                          e.currentTarget.style.transform = 'translateX(4px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.transform = 'translateX(0)';
                        }}
                      >
                        My Profile
                      </button>
                      <button 
                        onClick={() => { router.push('/dashboard'); setShowAuthDropdown(false); }}
                        style={{ 
                          width: '100%', 
                          textAlign: 'left', 
                          padding: '14px 18px', 
                          color: '#374151', 
                          borderRadius: '12px', 
                          border: 'none', 
                          background: 'transparent', 
                          cursor: 'pointer', 
                          transition: 'all 0.2s ease', 
                          fontSize: '15px', 
                          fontWeight: 500,
                          marginBottom: '4px'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#f9fafb';
                          e.currentTarget.style.transform = 'translateX(4px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.transform = 'translateX(0)';
                        }}
                      >
                        Dashboard
                      </button>
                      <button 
                        onClick={() => { console.log('Settings'); setShowAuthDropdown(false); }}
                        style={{ 
                          width: '100%', 
                          textAlign: 'left', 
                          padding: '14px 18px', 
                          color: '#374151', 
                          borderRadius: '12px', 
                          border: 'none', 
                          background: 'transparent', 
                          cursor: 'pointer', 
                          transition: 'all 0.2s ease', 
                          fontSize: '15px', 
                          fontWeight: 500,
                          marginBottom: '12px'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#f9fafb';
                          e.currentTarget.style.transform = 'translateX(4px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.transform = 'translateX(0)';
                        }}
                      >
                        Settings
                      </button>
                      <div style={{ 
                        height: '1px', 
                        background: 'linear-gradient(to right, transparent, #e5e7eb, transparent)', 
                        margin: '8px 0' 
                      }}></div>
                      <button 
                        onClick={handleLogout}
                        style={{ 
                          width: '100%', 
                          textAlign: 'left', 
                          padding: '14px 18px', 
                          color: '#ef4444', 
                          borderRadius: '12px', 
                          border: 'none', 
                          background: 'transparent', 
                          cursor: 'pointer', 
                          transition: 'all 0.2s ease', 
                          fontSize: '15px', 
                          fontWeight: 500
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#fef2f2';
                          e.currentTarget.style.transform = 'translateX(4px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.transform = 'translateX(0)';
                        }}
                      >
                        Logout
                      </button>
                    </div>
                  </div>
                  </>
                )}
              </div>
            )}
          </div>

          <button 
            className={styles['mobile-toggle']}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d={isMobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} 
              />
            </svg>
          </button>
        </div>

        <div className={`${styles['mobile-menu']} ${isMobileMenuOpen ? styles.open : ''}`}>
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`${styles['mobile-nav-link']} ${pathname === link.href ? styles.active : ''}`}
              onClick={(e) => handleNavClick(e, link.href)}
            >
              {link.label}
            </a>
          ))}
          
          <div className={styles['mobile-user-section']}>
            <div className={styles['mobile-user-info']}>
              <div className={styles['user-avatar']}>JD</div>
              <span style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.95rem' }}>John Doe</span>
            </div>
            <button className={styles['btn-signout']} style={{ width: '100%' }} onClick={handleLogout}>Sign out</button>
          </div>
        </div>
      </nav>

      {/* Spacer to prevent content from going under fixed navbar */}
      <div style={{ height: '80px' }} />

      {/* Corner Logo - Shows when navbar is hidden */}
      {showCornerLogo && (
        <div 
          className={styles['corner-logo-show']}
          style={{
            position: 'fixed',
            top: '100px',
            left: '0px',
            zIndex: 999,
            cursor: 'pointer'
          }}
          onClick={() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            router.push("/");
          }}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            // background: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(12px)',
            padding: '4px 4px',
            borderRadius: '20px',
            // boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
            // border: '1px solid rgba(34, 197, 94, 0.3)',
            transition: 'all 0.3s ease',
            transform: 'rotate(-90deg)',
            marginTop: '0px'

          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'rotate(-90deg) scale(1.05)';
            e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.6)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'rotate(-90deg) scale(1)';
            e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.3)';
          }}
          >
            {/* <div style={{
              width: '32px',
              height: '32px',
              
              
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '16px',
              fontWeight: 'bold',
              color: 'white'
            }}>
              
            </div> */}
            <span style={{
              fontSize: '1.5rem',
              fontWeight: 800,
              background: 'linear-gradient(135deg, #fff,rgb(31, 11, 85))',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              NextHire
            </span>
          </div>
        </div>
      )}

      {/* Authentication Modal - Right Side Panel */}
      {showAuthDropdown && !isLoggedIn && (
        <>
          {/* Backdrop */}
          <div 
            style={{ 
              position: 'fixed', 
              inset: 0, 
              background: 'rgba(0, 0, 0, 0.3)', 
              backdropFilter: 'blur(5px)', 
              zIndex: 999,
              transition: 'opacity 0.15s ease-out',
              opacity: showAuthDropdown ? 1 : 0
            }}
            onClick={handleAuthDropdownClose}
          />
          
          {/* Right Side Panel */}
          <div 
            data-auth-panel
            style={{ 
              position: 'fixed', 
              top: 0, 
              right: 0, 
              height: '100%', 
              width: '100%', 
              maxWidth: '400px', 
              background: 'linear-gradient(to bottom,rgb(255, 255, 255), white)', 
              boxShadow: '-10px 0 50px rgba(0,0,0,0.3)', 
              zIndex: 9999,
              transition: 'transform 0.15s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
            transform: showAuthDropdown ? 'translateX(0)' : 'translateX(100%)'
            }}>            
            {/* Close Button */}
            <button
              onClick={handleAuthDropdownClose}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                width: '32px',
                height: '32px',
                background: 'white',
                border: 'none',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                transition: 'all 0.3s',
                zIndex: 10
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'rotate(90deg)';
                e.currentTarget.style.background = '#fee2e2';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'rotate(0)';
                e.currentTarget.style.background = 'white';
              }}
            >
              <span style={{ fontSize: '20px', fontWeight: 'bold', color: '#6b7280' }}>×</span>
            </button>

            {/* Content Container */}
            <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '32px', maxWidth: '380px', margin: '0 auto' }}>
              
              {/* Header */}
              <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                <p style={{ fontSize: '24px', color: '#22c55e', fontWeight: 'bold', marginBottom: '12px' }}>Welcome to NextHire</p>
                <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#1f2937', marginBottom: '8px' }}>
                  {authMode === 'login' ? 'Login to your account' : 'Create your account'}
                </h2>
              </div>

              {/* Google Login Button */}
              <button
                onClick={handleGoogleLogin}
                disabled={isGoogleLoading}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  padding: '12px',
                  marginBottom: '24px',
                  border: '2px solid #e5e7eb',
                  background: isGoogleLoading ? '#f9fafb' : 'white',
                  color: '#374151',
                  borderRadius: '8px',
                  fontWeight: 500,
                  cursor: isGoogleLoading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s',
                  opacity: isGoogleLoading ? 0.7 : 1
                }}
                onMouseEnter={(e) => {
                  if (!isGoogleLoading) {
                    e.currentTarget.style.background = '#f9fafb';
                    e.currentTarget.style.borderColor = '#d1d5db';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isGoogleLoading) {
                    e.currentTarget.style.background = 'white';
                    e.currentTarget.style.borderColor = '#e5e7eb';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }
                }}
              >
                {isGoogleLoading ? (
                  <>
                    <svg width="20" height="20" viewBox="0 0 24 24" style={{ animation: 'spin 1s linear infinite' }}>
                      <circle cx="12" cy="12" r="10" stroke="#d1d5db" strokeWidth="4" fill="none" />
                      <path d="M12 2a10 10 0 0 1 10 10" stroke="#22c55e" strokeWidth="4" fill="none" strokeLinecap="round" />
                    </svg>
                    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                    Signing in...
                  </>
                ) : (
                  <>
                    <svg width="20" height="20" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    Continue with Google
                  </>
                )}
              </button>

              {/* Divider */}
              <div style={{ position: 'relative', textAlign: 'center', margin: '24px 0' }}>
                <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: '1px', background: '#e5e7eb' }}></div>
                <span style={{ background: 'white', padding: '0 16px', color: '#6b7280', fontSize: '14px', position: 'relative' }}>or</span>
              </div>

              {/* Form Fields */}
              <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
                {authMode === 'signup' && (
                  <div>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '4px' }}>Name</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Your full name"
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        border: '2px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '14px',
                        color: '#374151',
                        transition: 'border-color 0.3s',
                        outline: 'none'
                      }}
                      onFocus={(e) => e.currentTarget.style.borderColor = '#22c55e'}
                      onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
                      required
                    />
                  </div>
                )}
                
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '4px' }}>Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Your email address"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '14px',
                      color: '#374151',
                      transition: 'border-color 0.3s',
                      outline: 'none'
                    }}
                    onFocus={(e) => e.currentTarget.style.borderColor = '#22c55e'}
                    onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
                    required
                  />
                </div>
                
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '4px' }}>Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder="Your password"
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        paddingRight: '48px',
                        border: '2px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '14px',
                        color: '#374151',
                        transition: 'border-color 0.3s',
                        outline: 'none'
                      }}
                      onFocus={(e) => e.currentTarget.style.borderColor = '#22c55e'}
                      onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: '#6b7280',
                        cursor: 'pointer',
                        padding: '4px'
                      }}
                    >
                      {showPassword ? '🙈' : '👁️'}
                    </button>
                  </div>
                </div>

                {authMode === 'signup' && (
                  <div>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '4px' }}>Confirm Password</label>
                    <input
                      type="password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      placeholder="Confirm your password"
                      style={{
                        width: '100%',
                        padding: '12px 16px',
                        border: '2px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '14px',
                        color: '#374151',
                        transition: 'border-color 0.3s',
                        outline: 'none'
                      }}
                      onFocus={(e) => e.currentTarget.style.borderColor = '#22c55e'}
                      onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
                      required
                    />
                  </div>
                )}

                {authMode === 'login' && (
                  <div style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#6b7280',
                        fontSize: '14px',
                        cursor: 'pointer',
                        textDecoration: 'none'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = '#22c55e';
                        e.currentTarget.style.textDecoration = 'underline';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = '#6b7280';
                        e.currentTarget.style.textDecoration = 'none';
                      }}
                    >
                      Forgot Password?
                    </button>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: '#1f2937',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.3s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#111827';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#1f2937';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  {authMode === 'login' ? 'Login now' : 'Create Account'}
                </button>
              </form>

              {/* Switch Auth Mode */}
              <div style={{ textAlign: 'center' }}>
                <p style={{ color: '#6b7280', fontSize: '14px' }}>
                  {authMode === 'login' ? "Don't have an account? " : "Already have an account? "}
                  <button
                    onClick={switchAuthMode}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#22c55e',
                      fontWeight: 500,
                      cursor: 'pointer',
                      textDecoration: 'none'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
                    onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
                  >
                    {authMode === 'login' ? 'Create an account' : 'Login'}
                  </button>
                </p>
              </div>

              {/* Decorative Bottom Border */}
              <div style={{ width: '100%', height: '1px', background: 'linear-gradient(to right, transparent, #d1d5db, transparent)', marginTop: '48px' }}></div>
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default Navbar;