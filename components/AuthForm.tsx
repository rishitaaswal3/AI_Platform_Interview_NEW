"use client";

import { z } from "zod";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { auth } from "@/firebase/client";
import { useForm } from "react-hook-form";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";

import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

import { signIn, signUp } from "@/lib/actions/auth.action";
import FormField from "./FormField";

const authFormSchema = (type: FormType) => {
  return z.object({
    name: type === "sign-up" ? z.string().min(3) : z.string().optional(),
    email: z.string().email(),
    password: z.string().min(3),
  });
};

const AuthForm = ({ type }: { type: FormType }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  
  // Get the redirect parameter from URL (e.g., /sign-in?redirect=/interview)
  const redirectTo = searchParams.get('redirect') || '/';

  console.log("AuthForm component loaded - type:", type);

  const formSchema = authFormSchema(type);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  console.log("Form initialized, isLoading:", isLoading);

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    console.log("Form submitted with data:", data);
    setIsLoading(true);
    
    try {
      if (type === "sign-up") {
        const { name, email, password } = data;
        console.log("Attempting to sign up user...");

        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );
        console.log("User created in Firebase Auth:", userCredential.user.uid);

        const result = await signUp({
          uid: userCredential.user.uid,
          name: name!,
          email,
          password,
        });
        console.log("Sign up result:", result);

        if (!result.success) {
          toast.error(result.message);
          setIsLoading(false);
          return;
        }

        toast.success("Account created successfully. Please sign in.");
        
        // Preserve redirect parameter when going to sign-in
        if (redirectTo !== '/') {
          router.push(`/sign-in?redirect=${encodeURIComponent(redirectTo)}`);
        } else {
          router.push("/sign-in");
        }
      } else {
        const { email, password } = data;
        console.log("Attempting to sign in user...");

        const userCredential = await signInWithEmailAndPassword(
          auth,
          email,
          password
        );
        console.log("User signed in with Firebase:", userCredential.user.uid);

        const idToken = await userCredential.user.getIdToken();
        if (!idToken) {
          toast.error("Sign in Failed. Please try again.");
          setIsLoading(false);
          return;
        }
        console.log("ID Token obtained, calling signIn action...");

        await signIn({
          email,
          idToken,
        });
        console.log("Sign in action completed");

        toast.success("Signed in successfully.");
        
        // Redirect to the intended page or home
        router.push(redirectTo);
      }
    } catch (error: any) {
      console.error("Error during authentication:", error);
      
      // Provide more specific error messages
      let errorMessage = "An error occurred during authentication.";
      
      if (error.code === "auth/email-already-in-use") {
        errorMessage = "This email is already in use. Please sign in instead.";
      } else if (error.code === "auth/invalid-email") {
        errorMessage = "Invalid email address.";
      } else if (error.code === "auth/weak-password") {
        errorMessage = "Password should be at least 6 characters.";
      } else if (error.code === "auth/user-not-found") {
        errorMessage = "No account found with this email.";
      } else if (error.code === "auth/wrong-password") {
        errorMessage = "Incorrect password.";
      } else if (error.code === "auth/invalid-credential") {
        errorMessage = "Invalid email or password.";
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage);
      setIsLoading(false);
    }
  };

  const isSignIn = type === "sign-in";

  return (
    <div className="card-border lg:min-w-[566px]">
      <div className="flex flex-col gap-6 card py-14 px-10">
        <div className="flex flex-row gap-2 justify-center">
          <Image src="/logo.svg" alt="logo" height={32} width={38} />
          <h2 className="text-primary-100">NextHire</h2>
        </div>

        <h3>Practice job interviews with AI</h3>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="w-full space-y-6 mt-4 form"
          >
            {!isSignIn && (
              <FormField
                control={form.control}
                name="name"
                label="Name"
                placeholder="Your Name"
                type="text"
              />
            )}

            <FormField
              control={form.control}
              name="email"
              label="Email"
              placeholder="Your email address"
              type="email"
            />

            <FormField
              control={form.control}
              name="password"
              label="Password"
              placeholder="Enter your password"
              type="password"
            />

            <Button 
              className="btn" 
              type="submit" 
              disabled={isLoading}
              onClick={(e) => {
                console.log("Button clicked! Event:", e);
                console.log("Form state:", form.formState);
                console.log("Form errors:", form.formState.errors);
              }}
            >
              {isLoading ? "Please wait..." : (isSignIn ? "Sign In" : "Create an Account")}
            </Button>
            
            {/* Debug button for testing */}
            <button 
              type="button"
              onClick={() => {
                console.log("Test button clicked!");
                alert("Button is clickable!");
              }}
              style={{
                padding: '10px',
                background: 'blue',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer'
              }}
            >
              TEST BUTTON - Click Me
            </button>
          </form>
        </Form>

        <p className="text-center">
          {isSignIn ? "No account yet?" : "Have an account already?"}
          <Link
            href={
              !isSignIn 
                ? `/sign-in${redirectTo !== '/' ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}` 
                : `/sign-up${redirectTo !== '/' ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`
            }
            className="font-bold text-user-primary ml-1"
          >
            {!isSignIn ? "Sign In" : "Sign Up"}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default AuthForm;