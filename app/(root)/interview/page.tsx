"use client";

import Agent from "@/components/Agent";
import { auth } from "@/firebase/client";
import { onAuthStateChanged } from "firebase/auth";
import { useState, useEffect } from "react";

interface User {
  id: string;
  name: string;
  email: string;
  profileURL?: string;
}

const Page = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Scroll to top when page loads
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          id: firebaseUser.uid,
          name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
          email: firebaseUser.email || '',
          profileURL: firebaseUser.photoURL || undefined
        });
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (isLoading) {
    return null; // LoadingScreen component in layout will handle this
  }
  
  return (
    <>
      {/* <h3>Interview generation</h3> */}
      <h3 className="text-2xl font-bold text-white mb-4 mt-4 text-center">Start Your AI-Powered Interview</h3>

      <Agent
        userName={user?.name || "Guest User"}
        userId={user?.id || "guest"}
        profileImage={user?.profileURL}
        type="generate"
      />
    </>
  );
};

export default Page;
