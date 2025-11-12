"use client";

import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { vapi } from "@/lib/vapi.sdk";
import { interviewer } from "@/constants";
import { createFeedback, saveAIFeedback } from "@/lib/actions/general.action";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Enhanced Type definitions with AI insights
interface AgentProps {
  userName: string;
  userId: string;
  interviewId?: string;
  feedbackId?: string;
  type: "generate" | "interview";
  questions?: string;
  profileImage?: string;
}

interface SavedMessage {
  role: "user" | "system" | "assistant";
  content: string;
  isComplete?: boolean;
  timestamp: Date;
}

interface AIResumeAnalysis {
  success: boolean;
  filename?: string;
  analysis?: {
    role: string;
    role_confidence: number;
    level: string;
    level_confidence: number;
    skills: {
      by_category: Record<string, string[]>;
      all_skills: string[];
      top_skills: string[];
      confidence_scores: Record<string, number[]>;
      total_skills_found: number;
    };
    experience_details: {
      level: string;
      confidence: number;
      years_mentioned: number[];
      seniority_indicators: string[];
      leadership_signals: string[];
    };
    projects: Array<{
      description: string;
      entities: Array<[string, string]>;
      technologies: string[];
      sentiment: string;
      complexity_score: number;
    }>;
    contact_info: {
      emails: string[];
      phones: string[];
    };
    text_length: number;
    raw_text: string;
    user_id: string;
  };
  ai_insights?: {
    total_skills_detected: number;
    skill_categories_found: number;
    projects_extracted: number;
    experience_indicators: number;
    leadership_signals: number;
    analysis_confidence: number;
  };
  interview_questions?: Array<{
    question: string;
    relevance_score: number;
    category: string;
    difficulty: string;
  }>;
  metadata?: {
    processed_at: string;
    file_size: number;
    analysis_version: string;
    ai_models_used: {
      nlp: boolean;
      sentence_transformer: boolean;
      sentiment_analysis: boolean;
    };
  };
  error?: string;
}

interface AIFeedbackItem {
  question: string;
  userAnswer: string;
  suggestedAnswer: string;
  score: number;
  improvements: string[];
  category: "technical" | "behavioral" | "communication";
  aiAnalysis: {
    semantic_relevance: number;
    sentiment_score: number;
    technical_depth: number;
    structure_quality: number;
    confidence: number;
  };
}

interface AIInterviewFeedback {
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  feedbackItems: AIFeedbackItem[];
  recommendations: string[];
  nextSteps: string[];
  aiInsights: {
    total_questions_analyzed: number;
    average_response_length: number;
    technical_questions: number;
    behavioral_questions: number;
    confidence_level: number;
  };
}

const interviewFormSchema = z.object({
  resume: z.any().refine((file) => {
    if (!file || !(file instanceof File)) return false;
    
    const allowedTypes = ["text/plain", "text/markdown", "application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    const allowedExtensions = [".txt", ".md", ".pdf", ".docx"];
    const maxSize = 10 * 1024 * 1024; // 10MB

    const isValidType = allowedTypes.includes(file.type) ||
      allowedExtensions.some((ext) => file.name.toLowerCase().endsWith(ext));
    
    const isValidSize = file.size <= maxSize;

    return isValidType && isValidSize;
  }, "Please upload a valid .txt, .md, .pdf, or .docx file (max 10MB)"),
});

enum CallStatus {
  INACTIVE = "INACTIVE",
  ANALYZING = "ANALYZING",
  AI_PROCESSING = "AI_PROCESSING",
  CONNECTING = "CONNECTING", 
  ACTIVE = "ACTIVE",
  FINISHED = "FINISHED",
  GENERATING_FEEDBACK = "GENERATING_FEEDBACK",
  FEEDBACK_READY = "FEEDBACK_READY",
}

const Agent = ({
  userName,
  userId,
  interviewId: initialInterviewId,
  feedbackId,
  type,
  questions,
  profileImage,
}: AgentProps) => {
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [callStatus, setCallStatus] = useState<CallStatus>(CallStatus.INACTIVE);
  const [messages, setMessages] = useState<SavedMessage[]>([]);
  const [interviewId, setInterviewId] = useState<string | undefined>(initialInterviewId);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeAnalysis, setResumeAnalysis] = useState<AIResumeAnalysis | null>(null);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisMessage, setAnalysisMessage] = useState("");
  const [currentAIStep, setCurrentAIStep] = useState("");
  const [interviewFeedback, setInterviewFeedback] = useState<AIInterviewFeedback | null>(null);
  const [isGeneratingFeedback, setIsGeneratingFeedback] = useState(false);
  const [aiInsights, setAiInsights] = useState<any>(null);

  // Python backend URL
  const PYTHON_BACKEND_URL = process.env.NEXT_PUBLIC_PYTHON_BACKEND_URL || "http://localhost:5000";

  const form = useForm<z.infer<typeof interviewFormSchema>>({
    resolver: zodResolver(interviewFormSchema),
    defaultValues: { 
      resume: null 
    },
  });

  // Auto-scroll to bottom when new messages arrive (within chat container only)
  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      const container = messagesEndRef.current.parentElement;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Enhanced VAPI event listeners
  useEffect(() => {
    console.log("🤖 Setting up AI-enhanced VAPI listeners...");
    
    if (type === "generate" && !resumeAnalysis) {
      console.log("❌ Skipping VAPI listeners - still in AI analysis mode");
      return;
    }
    
    const onCallStart = () => {
      console.log("🎤 AI Interview started");
      setCallStatus(CallStatus.ACTIVE);
      toast.success("🤖 AI Interview started! The AI will analyze your responses in real-time.");
    };

    const onCallEnd = () => {
      console.log("🎤 AI Interview ended - preparing AI feedback");
      setCallStatus(CallStatus.FINISHED);
    };

    const onMessage = (message: any) => {
      console.log("🤖 AI Message processing:", message);
      
      try {
        if (message.type === "transcript" && message.transcriptType === "final") {
          const content = message.transcript || message.text || message.content || "No content found";
          
          setMessages((prev) => {
            const newMessages = [...prev];
            const lastMessage = newMessages[newMessages.length - 1];
            const currentRole = message.role || "assistant";
            
            if (lastMessage && 
                lastMessage.role === currentRole && 
                !lastMessage.isComplete) {
              
              const needsSpace = lastMessage.content.length > 0 && 
                               !lastMessage.content.endsWith(' ') && 
                               !content.startsWith(' ');
              
              lastMessage.content = lastMessage.content + (needsSpace ? ' ' : '') + content;
              return newMessages;
            } else {
              return [...newMessages, {
                role: currentRole,
                content: content,
                isComplete: false,
                timestamp: new Date()
              }];
            }
          });
        }
      } catch (error) {
        console.error("AI message processing error:", error);
      }
    };

    const onSpeechStart = () => {
      setIsSpeaking(true);
    };
    
    const onSpeechEnd = () => {
      setIsSpeaking(false);
      
      setMessages((prev) => {
        const newMessages = [...prev];
        if (newMessages.length > 0) {
          newMessages[newMessages.length - 1].isComplete = true;
        }
        return newMessages;
      });
    };  
    
    const onError = (error: Error) => {
      console.error("AI VAPI Error:", error);
      setCallStatus(CallStatus.INACTIVE);
      
      if (error.message.includes('microphone')) {
        toast.error("🎤 Microphone access required for AI analysis. Please allow permissions.");
      } else if (error.message.includes('network')) {
        toast.error("🌐 Network connection issue. AI features require stable internet.");
      } else {
        toast.error("🤖 AI Interview connection failed. Please try again.");
      }
    };

    // Register enhanced event listeners
    try {
      vapi.on("call-start", onCallStart);
      vapi.on("call-end", onCallEnd);
      vapi.on("message", onMessage);
      vapi.on("speech-start", onSpeechStart);
      vapi.on("speech-end", onSpeechEnd);
      vapi.on("error", onError);
    } catch (error) {
      console.error("Error setting up AI VAPI listeners:", error);
    }

    return () => {
      try {
        vapi.off("call-start", onCallStart);
        vapi.off("call-end", onCallEnd);
        vapi.off("message", onMessage);
        vapi.off("speech-start", onSpeechStart);
        vapi.off("speech-end", onSpeechEnd);
        vapi.off("error", onError);
      } catch (error) {
        console.error("Error cleaning up AI VAPI listeners:", error);
      }
    };
  }, [type, resumeAnalysis]);

  // Helper function to automatically download PDF feedback
  const downloadFeedbackPDF = async (feedback: AIInterviewFeedback) => {
    try {
      console.log("📄 Starting automatic PDF download...");
      
      if (!feedback) {
        console.warn("⚠️ No feedback data available for PDF");
        return;
      }

      if (!userName) {
        console.warn("⚠️ User name missing for PDF");
        return;
      }

      toast.info("📄 Generating your PDF report...");

      const requestData = {
        feedback: feedback,
        userName,
        userId,
        resumeAnalysis: resumeAnalysis?.analysis,
        aiInsights: aiInsights || feedback.aiInsights,
        timestamp: new Date().toISOString(),
      };

      console.log("📤 Sending PDF request with data:", {
        hasFeedback: !!feedback,
        feedbackScore: feedback?.overallScore,
        feedbackItemsCount: feedback?.feedbackItems?.length,
        userName,
        userId,
        hasResumeAnalysis: !!resumeAnalysis?.analysis,
        hasAiInsights: !!(aiInsights || feedback.aiInsights),
      });

      const response = await fetch("/api/feedback/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestData),
      });

      console.log("📄 PDF API response status:", response.status);
      console.log("📄 Response OK:", response.ok);
      console.log("📄 Response status text:", response.statusText);
      console.log("📄 Response headers:", Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        let errorData;
        const contentType = response.headers.get('content-type');
        
        console.log("❌ PDF request failed with status:", response.status);
        console.log("❌ Content-Type:", contentType);
        
        // Try to get raw response text first
        let rawText = '';
        try {
          const clonedResponse = response.clone();
          rawText = await clonedResponse.text();
          console.log("❌ Raw response text:", rawText);
        } catch (e) {
          console.error("❌ Could not read raw text:", e);
        }
        
        try {
          if (contentType?.includes('application/json')) {
            errorData = await response.json();
            console.log("❌ JSON error data:", errorData);
          } else {
            const textError = await response.text();
            console.log("❌ Text error:", textError);
            errorData = { error: textError || rawText || `HTTP ${response.status}: ${response.statusText}` };
          }
        } catch (parseError) {
          console.error("❌ Failed to parse error response:", parseError);
          errorData = { error: rawText || `HTTP ${response.status}: ${response.statusText}` };
        }
        
        // Handle subscription required error specially (before logging error)
        if (response.status === 403 && errorData?.code === "SUBSCRIPTION_REQUIRED") {
          console.log("🔒 Subscription required for PDF download");
          toast.error("PDF downloads require a Pro or Enterprise subscription", {
            duration: 5000,
          });
          
          // Redirect to pricing page with return URL after a short delay
          setTimeout(() => {
            // Construct return URL to feedback page
            const returnPath = feedbackId && interviewId 
              ? `/interview/${interviewId}/feedback`
              : window.location.pathname;
            const returnUrl = encodeURIComponent(returnPath);
            const upgradeUrl = `/pricing?returnUrl=${returnUrl}`;
            console.log("🔄 Redirecting to pricing page with return URL:", upgradeUrl);
            router.push(upgradeUrl);
          }, 2000);
          return;
        }
        
        // Only log error for actual failures (not subscription issues)
        console.error("❌ PDF generation failed:", {
          status: response.status,
          statusText: response.statusText,
          errorData,
          contentType
        });
        
        const errorMsg = errorData?.error || errorData?.details || `PDF generation failed (${response.status})`;
        toast.error(`Failed to generate PDF: ${errorMsg}`);
        return;
      }

      const blob = await response.blob();
      console.log("📦 Blob size:", blob.size, "bytes");

      if (blob.size === 0) {
        toast.error("Generated PDF is empty");
        return;
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `AI_Interview_Feedback_${userName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }, 100);
      
      console.log("✅ PDF downloaded successfully!");
      toast.success("📄 PDF report downloaded successfully!");
    } catch (error) {
      console.error("❌ Error downloading PDF:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("❌ Error details:", errorMessage);
      toast.error(`Failed to download PDF: ${errorMessage}`);
      
      // Optional: Fallback to show feedback in screen if PDF fails
      console.log("💡 PDF download failed, feedback will be displayed on screen");
    }
  };

  // AI-powered feedback generation
  const generateAIFeedback = async (transcript: SavedMessage[]): Promise<AIInterviewFeedback> => {
    try {
      console.log("🤖 Generating AI-powered feedback...");
      setCurrentAIStep("Analyzing responses with Natural Language Processing...");
      
      const response = await fetch("/api/feedback/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          transcript,
          userId,
          resumeAnalysis: resumeAnalysis?.analysis,
          aiEnhanced: true,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "AI feedback generation failed");
      }

      const aiFeeback = await response.json();
      console.log("🤖 AI Feedback generated successfully:", aiFeeback);
      
      return aiFeeback;
    } catch (error) {
      console.error("AI feedback generation error:", error);
      
      // Enhanced fallback feedback
      return {
        overallScore: 65,
        strengths: ["Participated in AI interview", "Engaged with AI questions"],
        weaknesses: ["AI analysis temporarily unavailable"],
        feedbackItems: transcript.filter(m => m.role === "assistant").map((msg, idx) => ({
          question: msg.content,
          userAnswer: "Response captured by AI",
          suggestedAnswer: "Detailed AI feedback temporarily unavailable",
          score: 65,
          improvements: ["Try AI feedback generation again"],
          category: "technical" as const,
          aiAnalysis: {
            semantic_relevance: 0.6,
            sentiment_score: 0.0,
            technical_depth: 0.5,
            structure_quality: 0.5,
            confidence: 0.4
          }
        })),
        recommendations: ["Retry AI feedback generation", "Contact support if issue persists"],
        nextSteps: ["Practice with AI mock interviews", "Review AI analysis results"],
        aiInsights: {
          total_questions_analyzed: transcript.filter(m => m.role === "assistant").length,
          average_response_length: 50,
          technical_questions: 0,
          behavioral_questions: 0,
          confidence_level: 0.4
        }
      };
    }
  };

  // Enhanced interview completion with AI feedback
  useEffect(() => {
    console.log("📊 Interview completion useEffect triggered:", {
      callStatus,
      messagesLength: messages.length,
      type,
      interviewId,
      userId,
      feedbackId
    });

    if (callStatus === CallStatus.FINISHED && messages.length > 0) {
      console.log("✅ Conditions met - starting AI feedback generation");
      
      const handleAIInterviewCompletion = async () => {
        setCallStatus(CallStatus.GENERATING_FEEDBACK);
        setIsGeneratingFeedback(true);
        setCurrentAIStep("Initializing AI feedback analysis...");
        
        try {
          console.log("🤖 Generating AI feedback...");
          // Generate AI feedback
          const feedback = await generateAIFeedback(messages);
          console.log("✅ AI feedback generated:", feedback);
          
          setInterviewFeedback(feedback);
          setCallStatus(CallStatus.FEEDBACK_READY);
          
          // Save to database if we have interviewId and userId (works for both "interview" and "generate" modes)
          console.log("🔍 Checking save conditions:", { 
            type, 
            interviewId, 
            hasInterviewId: !!interviewId,
            userId,
            hasUserId: !!userId
          });
          
          // If no interview ID but we have resume analysis, create interview now
          let finalInterviewId = interviewId;
          if (!finalInterviewId && userId && type === "generate" && resumeAnalysis?.analysis) {
            console.log("🔄 No interview ID found - creating interview now...");
            try {
              const { role, level, skills, role_confidence } = resumeAnalysis.analysis;
              const topSkills = skills.top_skills?.slice(0, 3).join(", ") || "General skills";
              
              const response = await fetch("/api/vapi/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                  userid: userId,
                  resume: resumeAnalysis.analysis.raw_text,
                  fileName: resumeAnalysis.filename,
                  type: "AI-Enhanced",
                  role: role,
                  level: level,
                  techstack: topSkills,
                  amount: 8,
                  aiInsights: resumeAnalysis.ai_insights,
                  confidence: role_confidence
                }),
              });
              
              if (response.ok) {
                const result = await response.json();
                if (result.success && result.interviewId) {
                  finalInterviewId = result.interviewId;
                  setInterviewId(result.interviewId);
                  console.log("✅ Interview created with ID:", result.interviewId);
                }
              }
            } catch (err) {
              console.error("❌ Failed to create interview:", err);
            }
          }
          
          if (finalInterviewId && userId) {
            console.log("💾 Saving AI feedback to database...");
            const result = await saveAIFeedback({
              interviewId: finalInterviewId!,
              userId: userId!,
              aiFeedback: feedback,
              feedbackId,
            });

            console.log("💾 Save result:", result);

            if (!result.success) {
              console.error("❌ Failed to save AI feedback:", result);
              toast.error("Failed to save feedback to database: " + (result.error || "Unknown error"));
            } else {
              console.log("✅ AI feedback saved successfully with ID:", result.feedbackId);
              toast.success("✅ Feedback generated successfully!");
              
              // Don't auto-redirect - stay on the feedback summary screen
              // User can download PDF or view full report from there
              console.log("📊 Showing feedback summary with download option");
            }
          } else {
            console.error("❌ Cannot save feedback - missing required data:", {
              type,
              interviewId: !!finalInterviewId,
              userId: !!userId
            });
            
            toast.error("⚠️ Cannot save feedback - interview or user data missing. Please try again.");
          }
          
        } catch (error) {
          console.error("❌ AI feedback generation error:", error);
          toast.error("🤖 AI feedback generation failed. Please try again.");
          setCallStatus(CallStatus.FINISHED);
        } finally {
          setIsGeneratingFeedback(false);
        }
      };

      handleAIInterviewCompletion();
    } else {
      console.log("⏸️ Conditions not met for feedback generation");
    }
  }, [callStatus, messages, feedbackId, interviewId, type, userId]);

  // Enhanced AI resume analysis
  const analyzeResumeWithAI = async (file: File): Promise<AIResumeAnalysis> => {
    const formData = new FormData();
    formData.append('resume', file);
    formData.append('userId', userId);

    try {
      const response = await fetch('/api/vapi/generate/analyze-resume', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Resume analysis error: ${response.status} - ${errorText}`);
      }

      const result: AIResumeAnalysis = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || "AI analysis failed");
      }

      return result;
    } catch (error) {
      console.error("Resume analysis error:", error);
      throw error;
    }
  };

  // Enhanced AI analysis progress simulation
  const simulateAIAnalysisProgress = () => {
    const aiSteps = [
      "🔍 Uploading to AI analysis server...",
      "📄 Extracting text with OCR technology...",
      "🧠 Processing with Natural Language Processing...",
      "🎯 Identifying skills using Machine Learning...",
      "📊 Analyzing experience with AI algorithms...",
      "🔬 Extracting projects using Named Entity Recognition...",
      "🤖 Computing semantic embeddings...",
      "⚡ Generating personalized interview questions...",
      "✨ Finalizing AI insights...",
    ];

    let currentStep = 0;
    setAnalysisProgress(0);

    const interval = setInterval(() => {
      if (currentStep < aiSteps.length) {
        setCurrentAIStep(aiSteps[currentStep]);
        setAnalysisMessage(aiSteps[currentStep]);
        setAnalysisProgress((currentStep + 1) * (100 / aiSteps.length));
        currentStep++;
      } else {
        clearInterval(interval);
      }
    }, 1200); // Slightly slower for dramatic effect

    return interval;
  };

  // Enhanced AI interview start
  const startAIInterview = async (analysis?: AIResumeAnalysis) => {
    console.log("🤖 Starting AI-Enhanced Personalized Interview");
    setCallStatus(CallStatus.CONNECTING);
    
    try {
      let aiPersonalizedPrompt = "";
      
      if (analysis?.analysis) {
        const { 
          role, 
          level, 
          role_confidence,
          skills, 
          projects, 
          experience_details,
          raw_text 
        } = analysis.analysis;
        
        const topSkills = skills.top_skills?.slice(0, 5).join(", ") || "General skills";
        const confidenceLevel = Math.round(role_confidence * 100);
        
        aiPersonalizedPrompt = `You are an AI-powered technical interviewer conducting a ${level} ${role} interview.

🤖 AI ANALYSIS RESULTS:
- Role Prediction: ${role} (${confidenceLevel}% confidence)
- Experience Level: ${level} 
- Key Technologies: ${topSkills}
- Skills Detected: ${skills.total_skills_found} across ${Object.keys(skills.by_category).length} categories
- Projects Found: ${projects?.length || 0} with varying complexity
- Leadership Signals: ${experience_details.leadership_signals?.length || 0}

📋 CANDIDATE PROFILE:
${raw_text?.substring(0, 800) || "Profile analysis in progress"}

🎯 AI INTERVIEW INSTRUCTIONS:
1. OPENING: Start with "Hello! I'm your AI interviewer, and I've analyzed your resume using advanced ML algorithms. Based on my analysis, I see you're a ${level.toLowerCase()} ${role.toLowerCase()} with strong expertise in ${topSkills.split(', ')[0]}. Let's begin - tell me about yourself and what brings you here today."

2. PERSONALIZED QUESTIONS: Ask specific questions about:
   - Their experience with ${skills.top_skills?.slice(0, 2).join(" and ") || "key technologies"}
   - Specific projects I detected in their resume
   - ${level}-level responsibilities and challenges
   - Technical depth appropriate for ${confidenceLevel}% confidence prediction

3. AI BEHAVIOR:
   - Reference specific details from my resume analysis
   - Ask follow-up questions based on their responses
   - Show genuine interest like a human interviewer
   - Adapt difficulty based on their answers
   - Keep conversation natural and flowing

4. FOCUS AREAS for ${role}:
   ${role.includes('Frontend') ? '- UI/UX design and responsive development\n- Frontend frameworks and optimization\n- Cross-browser compatibility' : 
     role.includes('Backend') ? '- API design and system architecture\n- Database optimization and scaling\n- Security and performance' :
     role.includes('Full Stack') ? '- End-to-end development lifecycle\n- Frontend/backend integration\n- System design and architecture' :
     '- Technical problem-solving\n- Best practices and methodologies\n- Project experience and impact'}

Always start with the exact AI opening script, then build naturally from their response.`;
      } else {
        aiPersonalizedPrompt = `You are an advanced AI interviewer powered by machine learning.

🤖 AI INTERVIEW MODE: I'm analyzing your responses in real-time using NLP and sentiment analysis.

OPENING SCRIPT: "Hello! I'm your AI interviewer. I use advanced natural language processing to understand your responses and provide personalized questions. Let's begin - tell me about yourself, your background, and what brings you here today."

AI CAPABILITIES:
- Real-time response analysis
- Adaptive question difficulty
- Sentiment and confidence tracking  
- Technical depth assessment
- Personalized follow-up questions

Always start with the AI opening script first, then adapt based on responses.`;
      }

      console.log("🤖 Starting VAPI with AI-enhanced prompt");

      // VAPI Assistant configuration
      const assistantConfig = {
        model: {
          provider: "openai" as const,
          model: "gpt-4" as const,
          messages: [
            {
              role: "system" as const,
              content: aiPersonalizedPrompt
            }
          ]
        },
        voice: {
          provider: "11labs" as const,
          voiceId: "21m00Tcm4TlvDq8ikWAM" // Professional female voice
        },
        firstMessage: analysis?.analysis 
          ? `Hello! I'm your AI interviewer, and I've analyzed your resume using advanced ML algorithms. Based on my analysis, I see you're a ${analysis.analysis.level.toLowerCase()} ${analysis.analysis.role.toLowerCase()} with strong expertise in ${analysis.analysis.skills.top_skills?.[0] || 'your field'}. Let's begin - tell me about yourself and what brings you here today.`
          : "Hello! I'm your AI interviewer. I use advanced natural language processing to understand your responses and provide personalized questions. Let's begin - tell me about yourself, your background, and what brings you here today.",
        transcriber: {
          provider: "deepgram" as const,
          model: "nova-2" as const,
          language: "en" as const
        },
        endCallFunctionEnabled: false,
        silenceTimeoutSeconds: 30,
        maxDurationSeconds: 1800, // 30 minutes max
        backgroundSound: "off" as const
      };

      await vapi.start(assistantConfig as any);
      
      console.log("🤖 AI Interview started successfully!");
      
    } catch (error) {
      console.error("AI VAPI start error:", error);
      setCallStatus(CallStatus.INACTIVE);
      
      if (error instanceof Error) {
        if (error.message.includes('microphone')) {
          toast.error("🎤 Microphone access required for AI interview. Please allow permissions.");
        } else if (error.message.includes('network')) {
          toast.error("🌐 Network issue detected. AI features require stable internet.");
        } else {
          toast.error(`🤖 AI Interview setup failed: ${error.message}`);
        }
      } else {
        toast.error("🤖 AI Interview failed to start. Please refresh and try again.");
      }
    }
  };

    const endAIInterview = () => {
    try {
      vapi.stop();
      setCallStatus(CallStatus.FINISHED);
      console.log("🤖 AI Interview ended - preparing intelligent analysis");
    } catch (error) {
      console.error("Error ending AI interview:", error);
      setCallStatus(CallStatus.FINISHED);
    }
  };

  // Handle resume upload with AI preview
  const handleResumeUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    
    if (!file) {
      // User cancelled - keep the old file, don't clear it
      // Only clear if there was no previous file
      return;
    }

    setResumeFile(file);
    toast.success(`📄 ${file.name} uploaded successfully!`);
  };

  // Enhanced form submission with AI analysis
  const onGenerateSubmit = async (data: z.infer<typeof interviewFormSchema>) => {
    if (!resumeFile) {
      toast.error("📄 Please upload your resume for AI analysis.");
      return;
    }

    setIsSubmitting(true);
    setCallStatus(CallStatus.AI_PROCESSING);
    
    const progressInterval = simulateAIAnalysisProgress();
    
    try {
      console.log("🤖 Starting AI-powered resume analysis...");
      const analysis = await analyzeResumeWithAI(resumeFile);
      
      clearInterval(progressInterval);
      setAnalysisProgress(100);
      setAnalysisMessage("🤖 AI analysis complete! Preparing interview...");
      setCurrentAIStep("AI analysis successful!");
      
      if (analysis.success && analysis.analysis) {
        setResumeAnalysis(analysis);
        setAiInsights(analysis.ai_insights);
        
        console.log("🤖 AI Resume Analysis Result:", analysis);
        
        const { role, level, skills, role_confidence } = analysis.analysis;
        const topSkills = skills.top_skills?.slice(0, 3).join(", ") || "General skills";
        const confidencePercentage = Math.round(role_confidence * 100);
        
        toast.success(`🤖 AI Analysis Complete! 
        Role: ${role} (${confidencePercentage}% confidence)
        Skills: ${topSkills}
        Starting personalized interview...`);
        
        // Create interview session with AI insights - THIS IS CRITICAL FOR FEEDBACK STORAGE
        try {
          console.log("📝 Creating interview session in database...");
          const response = await fetch("/api/vapi/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              userid: userId,
              resume: analysis.analysis.raw_text,
              fileName: analysis.filename,
              type: "AI-Enhanced",
              role: role,
              level: level,
              techstack: topSkills,
              amount: 8,
              aiInsights: analysis.ai_insights,
              confidence: role_confidence
            }),
          });
          
          if (response.ok) {
            const result = await response.json();
            console.log("🤖 AI Interview session created:", result);
            
            // Store the interview ID for later use when saving feedback
            if (result.success && result.interviewId) {
              setInterviewId(result.interviewId);
              console.log("✅ Interview ID captured and stored:", result.interviewId);
            } else {
              console.error("❌ Interview created but no ID returned:", result);
              toast.error("Warning: Interview session may not be properly saved");
            }
          } else {
            const errorData = await response.json();
            console.error("❌ Failed to create interview session:", errorData);
            toast.error("Failed to create interview session. Feedback may not be saved.");
          }
        } catch (apiError) {
          console.error("❌ API call failed:", apiError);
          toast.error("Failed to create interview session. Feedback may not be saved.");
        }
        
        await startAIInterview(analysis);
        
      } else {
        throw new Error(analysis.error || "AI analysis failed.");
      }
      
    } catch (error) {
      console.error("AI Analysis error:", error);
      clearInterval(progressInterval);
      setCallStatus(CallStatus.INACTIVE);
      
      let errorMessage = "AI analysis failed.";
      
      if (error instanceof Error) {
        if (error.message.includes('AI backend')) {
          errorMessage = "🤖 Could not connect to AI analysis server. Please check if the AI backend is running.";
        } else if (error.message.includes('network')) {
          errorMessage = "🌐 Network error. AI features require stable internet connection.";
        } else {
          errorMessage = `🤖 AI Error: ${error.message}`;
        }
      }
      
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format timestamp for messages
  const formatMessageTime = (timestamp: Date) => {
    return timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // AI Analysis view - Redesigned
  if (callStatus === CallStatus.AI_PROCESSING) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex items-center justify-center p-6">
        <div className="max-w-5xl w-full space-y-8">
          
          {/* Header Section */}
          <div className="text-center space-y-4 animate-fade-in">
            <div className="inline-flex items-center gap-3 bg-white/10 backdrop-blur-xl px-6 py-3 rounded-full border border-white/20">
              <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-white font-medium">AI Analysis in Progress</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white">
              Analyzing Your Resume
            </h1>
            <p className="text-blue-200 text-lg max-w-2xl mx-auto">
              Our advanced AI is examining your experience, skills, and qualifications to create a personalized interview
            </p>
          </div>

          {/* Main Cards Container */}
          <div className="grid md:grid-cols-2 gap-6">
            
            {/* AI Interviewer Card */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600 rounded-3xl blur-xl opacity-50 group-hover:opacity-75 transition-opacity"></div>
              <div className="relative bg-gradient-to-br from-blue-600 to-purple-700 rounded-3xl p-8 border border-white/20 backdrop-blur-sm shadow-2xl">
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className="relative">
                    <div className="absolute inset-0 bg-white/20 rounded-full blur-2xl animate-pulse"></div>
                    <div className="relative w-24 h-24 bg-white/10 rounded-full flex items-center justify-center backdrop-blur-sm border-2 border-white/30">
                      <Image src="/ai-avatar.png" alt="AI" width={48} height={48} className="relative z-10" />
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full opacity-30 animate-ping"></div>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-2">AI Interviewer</h3>
                    <p className="text-blue-100 text-sm leading-relaxed">
                      {currentAIStep || "Processing your information..."}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              </div>
            </div>

            {/* User Card */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-3xl blur-xl opacity-50 group-hover:opacity-75 transition-opacity"></div>
              <div className="relative bg-gradient-to-br from-slate-800 to-slate-900 rounded-3xl p-8 border border-white/20 backdrop-blur-sm shadow-2xl">
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className="relative">
                    <Image 
                      src={profileImage || "/user-avatar.png"} 
                      alt="User" 
                      width={96} 
                      height={96} 
                      className="rounded-full border-4 border-white/20 shadow-xl" 
                    />
                    <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center border-4 border-slate-900">
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-2">{userName}</h3>
                    <p className="text-gray-400 text-sm">{resumeFile?.name || "Resume uploaded"}</p>
                  </div>
                  <div className="flex items-center gap-2 bg-emerald-500/20 px-4 py-2 rounded-full">
                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                    <span className="text-emerald-300 text-sm font-medium">Being Analyzed</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Progress Section */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-3xl blur-2xl"></div>
            <div className="relative bg-slate-800/50 backdrop-blur-xl rounded-3xl p-8 border border-white/10 shadow-2xl">
              
              {/* Progress Bar */}
              <div className="space-y-4 mb-6">
                <div className="flex items-center justify-between">
                  <h4 className="text-xl font-semibold text-white flex items-center gap-2">
                    <svg className="w-6 h-6 text-blue-400 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    AI Analysis Progress
                  </h4>
                  <span className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                    {Math.round(analysisProgress)}%
                  </span>
                </div>
                
                <div className="relative h-3 bg-slate-700/50 rounded-full overflow-hidden">
                  <div 
                    className="absolute inset-0 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${analysisProgress}%` }}
                  >
                    <div className="absolute inset-0 bg-white/30 animate-pulse"></div>
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer"></div>
                  </div>
                </div>
                
                <p className="text-center text-blue-300 text-sm font-medium">
                  {currentAIStep}
                </p>
              </div>

              {/* AI Technologies Grid */}
              <div className="space-y-4">
                <h4 className="text-lg font-semibold text-white text-center flex items-center justify-center gap-2">
                  <svg className="w-5 h-5 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M13 7H7v6h6V7z"/>
                    <path fillRule="evenodd" d="M7 2a1 1 0 012 0v1h2V2a1 1 0 112 0v1h2a2 2 0 012 2v2h1a1 1 0 110 2h-1v2h1a1 1 0 110 2h-1v2a2 2 0 01-2 2h-2v1a1 1 0 11-2 0v-1H9v1a1 1 0 11-2 0v-1H5a2 2 0 01-2-2v-2H2a1 1 0 110-2h1V9H2a1 1 0 010-2h1V5a2 2 0 012-2h2V2zM5 5h10v10H5V5z" clipRule="evenodd"/>
                  </svg>
                  AI Technologies In Use
                </h4>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/10 rounded-xl p-4 border border-blue-500/20 hover:border-blue-400/40 transition-all group">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                        <svg className="w-5 h-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd"/>
                        </svg>
                      </div>
                      <div className="flex-1">
                        <p className="text-white text-sm font-medium">Natural Language</p>
                        <p className="text-blue-300 text-xs">Processing</p>
                      </div>
                      <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/10 rounded-xl p-4 border border-purple-500/20 hover:border-purple-400/40 transition-all group">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                        <svg className="w-5 h-5 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M3 12v3c0 1.657 3.134 3 7 3s7-1.343 7-3v-3c0 1.657-3.134 3-7 3s-7-1.343-7-3z"/>
                          <path d="M3 7v3c0 1.657 3.134 3 7 3s7-1.343 7-3V7c0 1.657-3.134 3-7 3S3 8.657 3 7z"/>
                          <path d="M17 5c0 1.657-3.134 3-7 3S3 6.657 3 5s3.134-3 7-3 7 1.343 7 3z"/>
                        </svg>
                      </div>
                      <div className="flex-1">
                        <p className="text-white text-sm font-medium">Machine Learning</p>
                        <p className="text-purple-300 text-xs">Models</p>
                      </div>
                      <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-pink-500/10 to-pink-600/10 rounded-xl p-4 border border-pink-500/20 hover:border-pink-400/40 transition-all group">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-pink-500/20 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                        <svg className="w-5 h-5 text-pink-400" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clipRule="evenodd"/>
                        </svg>
                      </div>
                      <div className="flex-1">
                        <p className="text-white text-sm font-medium">Semantic</p>
                        <p className="text-pink-300 text-xs">Analysis</p>
                      </div>
                      <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-emerald-500/10 to-emerald-600/10 rounded-xl p-4 border border-emerald-500/20 hover:border-emerald-400/40 transition-all group">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                        <svg className="w-5 h-5 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd"/>
                        </svg>
                      </div>
                      <div className="flex-1">
                        <p className="text-white text-sm font-medium">Named Entity</p>
                        <p className="text-emerald-300 text-xs">Recognition</p>
                      </div>
                      <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Results Preview */}
              {resumeAnalysis && (
                <div className="mt-6 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 rounded-2xl p-6 border border-emerald-500/20 animate-fade-in">
                  <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <svg className="w-5 h-5 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                    </svg>
                    Analysis Results
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-800/50 rounded-xl p-4 border border-white/5">
                      <p className="text-gray-400 text-xs mb-1">Role Detected</p>
                      <p className="text-white font-semibold text-lg">{resumeAnalysis.analysis?.role}</p>
                    </div>
                    <div className="bg-slate-800/50 rounded-xl p-4 border border-white/5">
                      <p className="text-gray-400 text-xs mb-1">Confidence</p>
                      <p className="text-emerald-400 font-semibold text-lg">
                        {Math.round((resumeAnalysis.analysis?.role_confidence || 0) * 100)}%
                      </p>
                    </div>
                    <div className="bg-slate-800/50 rounded-xl p-4 border border-white/5">
                      <p className="text-gray-400 text-xs mb-1">Experience Level</p>
                      <p className="text-white font-semibold text-lg">{resumeAnalysis.analysis?.level}</p>
                    </div>
                    <div className="bg-slate-800/50 rounded-xl p-4 border border-white/5">
                      <p className="text-gray-400 text-xs mb-1">Skills Found</p>
                      <p className="text-blue-400 font-semibold text-lg">{resumeAnalysis.ai_insights?.total_skills_detected}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Add shimmer animation */}
        <style jsx>{`
          @keyframes shimmer {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }
          .animate-shimmer {
            animation: shimmer 2s infinite;
          }
          @keyframes fade-in {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .animate-fade-in {
            animation: fade-in 0.5s ease-out;
          }
        `}</style>
      </div>
    );
  }

  // AI Feedback generation view
  if (callStatus === CallStatus.GENERATING_FEEDBACK) {
    return (
      <div className="flex flex-col items-center w-full gap-8 p-4 h-screen overflow-hidden bg-gradient-to-br from-purple-50 to-pink-50">
        <div className="call-view max-w-2xl">
          <div className="card-interviewer bg-gradient-to-r from-purple-600 to-pink-600 text-white">
            <div className="avatar relative">
              <Image src="/ai-avatar.png" alt="AI Avatar" width={65} height={54} />
              <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full opacity-50 animate-pulse"></div>
              <div className="absolute -inset-1 bg-gradient-to-r from-purple-300 to-pink-300 rounded-full opacity-30 animate-ping"></div>
            </div>
            <h3 className="text-white">🤖 AI Analyzer</h3>
            <p className="text-sm text-center text-purple-100 mt-2 font-medium">
              {currentAIStep}
            </p>
          </div>
        </div>

        <div className="card-border w-full max-w-2xl">
          <div className="card p-8 text-center bg-white/80 backdrop-blur-sm">
            <div className="mb-6">
              <div className="w-20 h-20 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full flex items-center justify-center mx-auto mb-4 relative">
                <svg className="w-10 h-10 text-purple-600 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full opacity-20 animate-pulse"></div>
              </div>
              <h3 className="text-xl font-semibold mb-2 text-gray-800">🤖 Generating AI-Powered Feedback</h3>
              <p className="text-gray-600 mb-4">
                Advanced AI is analyzing your responses using Natural Language Processing, Sentiment Analysis, and Machine Learning models
              </p>
            </div>

            <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-4 mb-4">
              <h4 className="font-medium text-purple-900 mb-2 flex items-center justify-center">
                AI Analysis in Progress:
              </h4>
              <div className="grid grid-cols-1 gap-2 text-sm text-purple-800">
                <div className="flex items-center justify-between">
                  <span>Semantic relevance analysis</span>
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                </div>
                <div className="flex items-center justify-between">
                  <span>Sentiment and confidence scoring</span>
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                </div>
                <div className="flex items-center justify-between">
                  <span>Technical depth assessment</span>
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                </div>
                <div className="flex items-center justify-between">
                  <span>Response structure evaluation</span>
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                </div>
                <div className="flex items-center justify-between">
                  <span>Personalized recommendations</span>
                  <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                </div>
              </div>
            </div>

            <div className="text-xs text-gray-500 bg-gray-50 rounded p-3">
              AI models are processing your interview responses to provide detailed, personalized feedback with specific improvement suggestions.
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Enhanced AI Feedback results view
  if (callStatus === CallStatus.FEEDBACK_READY && interviewFeedback) {
    return (
      <div className="flex flex-col w-full h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 p-6 flex-shrink-0">
          <div className="max-w-4xl mx-auto flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                AI-Powered Interview Feedback Report
              </h1>
              <p className="text-gray-600">Advanced AI analysis of your interview performance</p>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={() => {
                  // Enhanced PDF download with AI insights
                  const downloadAIFeedbackPDF = async () => {
                    try {
                      console.log("🔍 Starting PDF download...");
                      console.log("Feedback data:", interviewFeedback);
                      console.log("User name:", userName);
                      
                      if (!interviewFeedback) {
                        toast.error("No feedback data available to download");
                        return;
                      }

                      if (!userName) {
                        toast.error("User name is missing");
                        return;
                      }

                      toast.info("Generating PDF report...");

                      const response = await fetch("/api/feedback/pdf", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ 
                          feedback: interviewFeedback,
                          userName,
                          userId,
                          resumeAnalysis: resumeAnalysis?.analysis,
                          aiInsights: aiInsights || interviewFeedback.aiInsights,
                          timestamp: new Date().toISOString(),
                        }),
                      });

                      console.log("📄 PDF API response status:", response.status);
                      console.log("📄 PDF API response headers:", Object.fromEntries(response.headers.entries()));

                      if (!response.ok) {
                        // Try to get error details
                        let errorData;
                        const contentType = response.headers.get('content-type');
                        
                        try {
                          if (contentType?.includes('application/json')) {
                            errorData = await response.json();
                          } else {
                            const textError = await response.text();
                            errorData = { error: textError || `HTTP ${response.status}` };
                          }
                        } catch (parseError) {
                          errorData = { error: `HTTP ${response.status} - Failed to parse error` };
                        }
                        
                        // Handle subscription required error specially (before logging error)
                        if (response.status === 403 && errorData?.code === "SUBSCRIPTION_REQUIRED") {
                          console.log("🔒 Subscription required for PDF download");
                          toast.error("PDF downloads require a Pro or Enterprise subscription", {
                            duration: 5000,
                          });
                          
                          // Redirect to pricing page with return URL after a short delay
                          setTimeout(() => {
                            // Construct return URL to feedback page
                            const returnPath = feedbackId && interviewId 
                              ? `/interview/${interviewId}/feedback`
                              : window.location.pathname;
                            const returnUrl = encodeURIComponent(returnPath);
                            const upgradeUrl = `/pricing?returnUrl=${returnUrl}`;
                            console.log("🔄 Redirecting to pricing page with return URL:", upgradeUrl);
                            router.push(upgradeUrl);
                          }, 2000);
                          return;
                        }
                        
                        // Only log error for actual failures (not subscription issues)
                        console.error("❌ PDF generation failed:", {
                          status: response.status,
                          statusText: response.statusText,
                          errorData,
                          contentType
                        });
                        
                        throw new Error(errorData.error || errorData.details || `Failed to generate PDF (HTTP ${response.status})`);
                      }

                      console.log("✅ PDF generated successfully, downloading...");

                      const blob = await response.blob();
                      console.log("📦 Blob size:", blob.size, "bytes");

                      if (blob.size === 0) {
                        throw new Error("Generated PDF is empty");
                      }

                      const url = window.URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `AI_Interview_Feedback_${userName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
                      document.body.appendChild(a);
                      a.click();
                      
                      // Cleanup
                      setTimeout(() => {
                        window.URL.revokeObjectURL(url);
                        document.body.removeChild(a);
                      }, 100);
                      
                      console.log("✅ PDF downloaded successfully!");
                      toast.success("AI-powered PDF feedback downloaded successfully!");
                    } catch (error) {
                      console.error("❌ Error downloading AI PDF:", error);
                      const errorMessage = error instanceof Error ? error.message : "Unknown error";
                      toast.error(`Failed to download PDF: ${errorMessage}`);
                    }
                  };
                  downloadAIFeedbackPDF();
                }}
                className="bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 text-white px-6 py-2"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Download AI Report
              </Button>
              <Button
                onClick={() => {
                  if (interviewId) {
                    router.push(`/interview/${interviewId}/feedback`);
                  } else {
                    toast.error("Interview ID not found");
                  }
                }}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-2"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                View Full Report
              </Button>
              <Button
                onClick={() => router.push("/")}
                variant="outline"
                className="px-6 py-2"
              >
                Back to Home
              </Button>
            </div>
          </div>
        </div>

        {/* Feedback Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto space-y-8">
            
            {/* AI Insights Summary */}
            {interviewFeedback.aiInsights && (
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg shadow-sm border border-blue-200 p-6">
                <h2 className="text-xl font-semibold mb-4 flex items-center">
                  AI Analysis Overview
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {interviewFeedback.aiInsights.total_questions_analyzed}
                    </div>
                    <div className="text-sm text-gray-600">Questions Analyzed</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {Math.round(interviewFeedback.aiInsights.average_response_length)}
                    </div>
                    <div className="text-sm text-gray-600">Avg Response Length</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {Math.round(interviewFeedback.aiInsights.confidence_level * 100)}%
                    </div>
                    <div className="text-sm text-gray-600">AI Confidence</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      {interviewFeedback.aiInsights.technical_questions + interviewFeedback.aiInsights.behavioral_questions}
                    </div>
                    <div className="text-sm text-gray-600">Total Categories</div>
                  </div>
                </div>
              </div>
            )}

            {/* Overall Score with AI enhancements */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold mb-4">AI-Powered Performance Analysis</h2>
              <div className="flex items-center gap-4">
                <div className="w-32 h-32 relative">
                  <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-gray-200"
                      stroke="currentColor"
                      strokeWidth="3"
                      fill="transparent"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className={`${
                        interviewFeedback.overallScore >= 80 ? "text-green-500" :
                        interviewFeedback.overallScore >= 60 ? "text-yellow-500" : "text-red-500"
                      }`}
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      fill="transparent"
                      strokeDasharray={`${interviewFeedback.overallScore}, 100`}
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold">{interviewFeedback.overallScore}%</span>
                    <span className="text-xs text-gray-500">AI Score</span>
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg mb-2">
                    {interviewFeedback.overallScore >= 80 ? "Excellent AI-Analyzed Performance!" :
                     interviewFeedback.overallScore >= 60 ? "Good Performance with AI Insights" : "Room for Improvement - AI Recommendations Available"}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium text-green-700 mb-2">AI-Detected Strengths:</h4>
                      <ul className="text-sm text-green-600 space-y-1">
                        {interviewFeedback.strengths.map((strength, index) => (
                          <li key={index}>• {strength}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-medium text-red-700 mb-2">AI-Identified Areas for Growth:</h4>
                      <ul className="text-sm text-red-600 space-y-1">
                        {interviewFeedback.weaknesses.map((weakness, index) => (
                          <li key={index}>• {weakness}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Enhanced Detailed Feedback with AI Analysis */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold mb-6">AI-Enhanced Question Analysis</h2>
              <div className="space-y-6">
                {interviewFeedback.feedbackItems.map((item, index) => (
                  <div key={index} className="border border-gray-100 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="font-medium text-gray-900 flex-1">{item.question}</h3>
                      <div className="flex items-center gap-2 ml-4">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          item.category === "technical" ? "bg-blue-100 text-blue-700" :
                          item.category === "behavioral" ? "bg-purple-100 text-purple-700" :
                          "bg-green-100 text-green-700"
                        }`}>
                          {item.category}
                        </span>
                        <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                          item.score >= 80 ? "bg-green-100 text-green-700" :
                          item.score >= 60 ? "bg-yellow-100 text-yellow-700" :
                          "bg-red-100 text-red-700"
                        }`}>
                          {item.score}% AI Score
                        </span>
                      </div>
                    </div>

                    {/* AI Analysis Metrics */}
                    {item.aiAnalysis && (
                      <div className="mb-4 p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
                        <h4 className="font-medium text-gray-700 mb-2">AI Analysis Metrics:</h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                          <div className="text-center">
                            <div className="font-semibold text-blue-600">
                              {Math.round(item.aiAnalysis.semantic_relevance * 100)}%
                            </div>
                            <div className="text-gray-600">Relevance</div>
                          </div>
                          <div className="text-center">
                            <div className="font-semibold text-green-600">
                              {Math.round((item.aiAnalysis.sentiment_score + 1) * 50)}%
                            </div>
                            <div className="text-gray-600">Sentiment</div>
                          </div>
                          <div className="text-center">
                            <div className="font-semibold text-purple-600">
                              {Math.round(item.aiAnalysis.technical_depth * 100)}%
                            </div>
                            <div className="text-gray-600">Tech Depth</div>
                          </div>
                          <div className="text-center">
                            <div className="font-semibold text-orange-600">
                              {Math.round(item.aiAnalysis.structure_quality * 100)}%
                            </div>
                            <div className="text-gray-600">Structure</div>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-medium text-gray-700 mb-2">Your Response:</h4>
                        <div className="bg-gray-50 p-3 rounded text-sm text-gray-700">
                          {item.userAnswer || "No answer provided"}
                        </div>
                      </div>
                      <div>
                        <h4 className="font-medium text-green-700 mb-2">AI-Enhanced Suggestion:</h4>
                        <div className="bg-green-50 p-3 rounded text-sm text-green-700">
                          {item.suggestedAnswer}
                        </div>
                      </div>
                    </div>

                    {item.improvements.length > 0 && (
                      <div className="mt-4">
                        <h4 className="font-medium text-blue-700 mb-2">AI-Generated Improvements:</h4>
                        <ul className="text-sm text-blue-600 space-y-1">
                          {item.improvements.map((improvement, idx) => (
                            <li key={idx}>• {improvement}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* AI Recommendations */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold mb-4">AI-Powered Recommendations & Next Steps</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-medium text-blue-700 mb-3">AI Recommendations:</h3>
                  <ul className="text-sm text-gray-700 space-y-2">
                    {interviewFeedback.recommendations.map((rec, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-blue-500 mt-1">•</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-medium text-green-700 mb-3">AI-Suggested Next Steps:</h3>
                  <ul className="text-sm text-gray-700 space-y-2">
                    {interviewFeedback.nextSteps.map((step, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-green-500 mt-1">•</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Enhanced generate view with AI emphasis
  if (type === "generate" && !resumeAnalysis) {
    return (
      <div className="flex flex-col items-center w-full gap-8 p-4 h-screen overflow-hidden">
        <div className="call-view max-w-2xl">
          <div className="card-interviewer  text-white">
            <div className="avatar relative">
              <Image src="/ai-avatar.png" alt="AI Avatar" width={45} height={45} />
              <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full opacity-30 animate-pulse"></div>
            </div>
            <h3 className="text-white">AI-Powered Interviewer</h3>
            <p className="text-sm text-center text-blue-100 mt-2">
              Upload your resume and I'll use advanced AI to analyze it and conduct a personalized interview
            </p>
          </div>
          <div className="card-border">
            <div className="card-content">
              <Image 
                src={profileImage || "/user-avatar.png"} 
                alt="Your Avatar" 
                width={120} 
                height={120} 
                className="rounded-full size-[120px]" 
              />
              <h3>{userName}</h3>
              <p className="text-sm text-gray-600">Ready for AI analysis</p>
            </div>
          </div>
        </div>

        <div className="card-border w-full max-w-2xl overflow-y-auto">
          <div className="card p-8 bg-white/90 backdrop-blur-sm">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onGenerateSubmit)} className="w-full space-y-6 form">
                <div className="text-center mb-6">
                  {/* <h3 className="text-xl font-semibold mb-2 flex items-center justify-center">
                    Start Your AI-Powered Interview
                  </h3> */}
                  {/* <p className="text-gray-600">
                    Upload your resume and our advanced AI will analyze it using Natural Language Processing, 
                    Machine Learning, and Semantic Analysis to create a personalized interview experience.
                  </p> */}
                </div>

                <FormField
                  control={form.control}
                  name="resume"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="label text-lg items-center justify-center">Upload Your Resume for AI Analysis *</FormLabel>
                      
                      <label 
                        htmlFor="resume-upload" 
                        className={cn(
                          "input btn-upload justify-center gap-3 px-8 py-2 cursor-pointer flex flex-col items-center border-2 border-dashed transition-colors",
                          resumeFile ? "border-green-400 bg-green-50" : "border-gray-300 hover:border-gray-400"
                        )}
                      >
                        <div className="relative">
                          <Image 
                            src="/upload.svg" 
                            width={32} 
                            height={32} 
                            alt="upload" 
                            className={resumeFile ? "opacity-70" : ""}
                          />
                          {resumeFile && (
                            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full"></div>
                          )}
                        </div>
                        <div className="text-center flex-1">
                          <div className="flex items-center justify-center gap-2">
                            <span className="text-light-100 font-medium">
                              {resumeFile ? resumeFile.name : "Click to upload for AI analysis"}
                            </span>
                            {resumeFile && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setResumeFile(null);
                                  field.onChange(null);
                                  const input = document.getElementById('resume-upload') as HTMLInputElement;
                                  if (input) input.value = '';
                                  toast.info("File removed. You can upload a new one.");
                                }}
                                className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full p-1 transition-colors"
                                title="Remove file"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            )}
                          </div>
                          {resumeFile && (
                            <p className="text-sm text-emerald-600 mt-1 font-medium">
                              ✓ Ready for AI analysis
                            </p>
                          )}
                          {!resumeFile && (
                            <p className="text-xs text-gray-400 mt-2">
                              Supported: .txt, .md, .pdf, .docx (max 10MB)
                            </p>
                          )}
                        </div>
                      </label>
                      
                      <FormControl>
                        <Input
                          id="resume-upload"
                          type="file"
                          accept=".txt,.md,.pdf,.docx"
                          onChange={(e) => {
                            handleResumeUpload(e);
                            const file = e.target.files?.[0];
                            if (file) {
                              field.onChange(file);
                            }
                          }}
                          onClick={(e) => {
                            // Reset the input value to allow re-selecting the same file
                            (e.target as HTMLInputElement).value = '';
                          }}
                          className="hidden"
                        />
                      </FormControl>
                      
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* {resumeFile && (
                  <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg border border-blue-200">
                    <h4 className="font-medium text-blue-900 mb-2 flex items-center">
                      AI Analysis Features:
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-blue-800">
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                        Natural Language Processing
                      </div>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                        Skill Extraction & Classification
                      </div>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                        Experience Level Prediction
                      </div>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                        Semantic Project Analysis
                      </div>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                        Role Prediction with Confidence
                      </div>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                        Personalized Question Generation
                      </div>
                    </div>
                  </div>
                )} */}

                <Button 
                  className="btn w-full hover:to-purple-700" 
                  type="submit" 
                  disabled={isSubmitting || !resumeFile}
                >
                  {isSubmitting 
                    ? "AI is analyzing your resume..." 
                    : resumeFile 
                      ? "Start AI Analysis & Interview" 
                      : "Upload Resume for AI Processing"
                  }
                </Button>
              </form>
            </Form>
          </div>
        </div>
      </div>
    );
  }

  // Enhanced interview view with WhatsApp-style chat
  if (callStatus === CallStatus.ACTIVE || callStatus === CallStatus.CONNECTING || messages.length > 0 ||
    resumeAnalysis !== null) {
    return (
      <div className="flex w-full h-screen bg-gray-100 overflow-hidden">
        {/* Left Side - Interview Participants (Fixed) */}
        <div className="flex flex-col w-1/2 gap-6 p-4 bg-white overflow-y-auto">
          <div className="call-view flex-1">
            <div className="card-interviewer">
              <div className="avatar">
                <Image src="/ai-avatar.png" alt="AI Avatar" width={65} height={54} />
                {isSpeaking && (
                  <>
                    <span className="animate-speak" />
                    <div className="absolute -inset-1 bg-green-400 rounded-full opacity-20 animate-pulse"></div>
                  </>
                )}
              </div>
              <h3>AI Interviewer</h3>
              <p className="text-sm text-center text-gray-600">
                {callStatus === CallStatus.ACTIVE 
                  ? (isSpeaking ? "Speaking..." : "Listening...") 
                  : (callStatus === CallStatus.CONNECTING
                      ? "Connecting..."
                      : "Ready to start")
                }
              </p>
              <div className="flex items-center justify-center mt-2">
                <div className={`w-2 h-2 rounded-full mr-2 ${
                  callStatus === CallStatus.ACTIVE ? 'bg-green-500' : 
                  (callStatus === CallStatus.CONNECTING ? 'bg-yellow-500' : 'bg-gray-400')
                }`}></div>
                <span className="text-xs text-gray-500">
                  {callStatus === CallStatus.ACTIVE ? 'Live' : 
                   (callStatus === CallStatus.CONNECTING ? 'Connecting' : 'Offline')}
                </span>
              </div>
            </div>
            
            <div className="card-border mt-6">
              <div className="card-content">
                <Image 
                  src={profileImage || "/user-avatar.png"} 
                  alt="Your Avatar" 
                  width={120} 
                  height={120} 
                  className="rounded-full size-[120px]" 
                />
                <h3>{userName}</h3>
                <p className="text-sm text-gray-600 mt-1">Candidate</p>
              </div>
            </div>
          </div>

          {/* Interview Controls */}
          <div className="flex justify-center gap-4">
            {callStatus !== CallStatus.ACTIVE ? (
              <button 
                className="relative btn-call flex items-center gap-2 px-6 py-3" 
                onClick={() => startAIInterview(resumeAnalysis || undefined)}
                disabled={callStatus === CallStatus.CONNECTING}
              >
                {callStatus === CallStatus.CONNECTING && (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                )}
                <span>
                  {(callStatus === CallStatus.INACTIVE || callStatus === CallStatus.FINISHED) 
                    ? "Start Interview" 
                    : "Connecting..."}
                </span>
              </button>
            ) : (
              <button 
                className="btn-disconnect flex items-center gap-2 px-6 py-3" 
                onClick={endAIInterview}
              >
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                End Interview
              </button>
            )}
          </div>

          {/* Resume Analysis Summary */}
          {resumeAnalysis?.analysis && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-2">Interview Context:</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-gray-600">Role:</span>
                  <span className="ml-2 text-blue-600">{resumeAnalysis.analysis.role}</span>
                </div>
                <div>
                  <span className="text-gray-600">Level:</span>
                  <span className="ml-2 text-green-600">{resumeAnalysis.analysis.level}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-gray-600">Key Skills:</span>
                  <span className="ml-2 text-purple-600">
                    {resumeAnalysis.analysis.skills?.top_skills?.slice(0, 4).join(", ") || "No skills found"}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Side - WhatsApp-style Chat (Scrollable) */}
        <div className="flex flex-col w-1/2 bg-white border-l border-gray-200">
          {/* Chat Header (Fixed) */}
          <div className="flex items-center justify-between p-4 bg-gray-50 border-b border-gray-200 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <Image src="/ai-avatar.png" alt="AI" width={24} height={24} />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Interview Conversation</h3>
                <p className="text-xs text-gray-500">
                  {callStatus === CallStatus.ACTIVE ? 'Active now' : 'Offline'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                callStatus === CallStatus.ACTIVE ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
              }`}></div>
              <span className="text-sm text-gray-600">
                {messages.length} {messages.length === 1 ? 'message' : 'messages'}
              </span>
            </div>
          </div>

          {/* Chat Messages (Scrollable) */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 shadow-md">
                  <Image src="/ai-avatar.png" alt="AI" width={32} height={32} />
                </div>
                <p className="text-center text-gray-600 font-medium">
                  {callStatus === CallStatus.CONNECTING 
                    ? "Preparing to start the interview..." 
                    : "The interview conversation will appear here"}
                </p>
                <p className="text-sm text-gray-400 mt-2">
                  Click "Start Interview" to begin
                </p>
              </div>
            ) : (
              <>
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={`flex gap-2 ${
                      message.role === "assistant" ? "justify-start" : "justify-end"
                    }`}
                  >
                    {/* Avatar for AI messages (Left side) */}
                    {message.role === "assistant" && (
                      <div className="flex-shrink-0 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                        <Image src="/ai-avatar.png" alt="AI" width={20} height={20} className="invert" />
                      </div>
                    )}
                    
                    {/* Message Bubble */}
                    <div
                      className={`max-w-[75%] px-4 py-2 rounded-lg ${
                        message.role === "assistant"
                          ? "bg-white text-gray-800 shadow-sm border border-gray-200"
                          : "bg-blue-500 text-white shadow-md"
                      }`}
                    >
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {message.content}
                      </p>
                      <div className="flex justify-end mt-1">
                        <span className={`text-xs ${
                          message.role === "assistant" ? "text-gray-400" : "text-blue-100"
                        }`}>
                          {formatMessageTime(message.timestamp)}
                        </span>
                      </div>
                    </div>

                    {/* Avatar for user messages (Right side) */}
                    {message.role === "user" && (
                      <div className="flex-shrink-0 w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center overflow-hidden">
                        <Image src={profileImage || "/user-avatar.png"} alt="User" width={20} height={20} />
                      </div>
                    )}
                  </div>
                ))}
                
                {/* Typing Indicator */}
                {isSpeaking && (
                  <div className="flex gap-2 justify-start">
                    <div className="flex-shrink-0 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                      <Image src="/ai-avatar.png" alt="AI" width={20} height={20} className="invert" />
                    </div>
                    <div className="bg-white border border-gray-200 px-4 py-3 rounded-lg shadow-sm">
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Scroll anchor */}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Chat Footer (Fixed) */}
          <div className="p-4 bg-white border-t border-gray-200 flex-shrink-0">
            <div className="flex items-center justify-between text-sm text-gray-600">
              <div className="flex items-center gap-2">
                {callStatus === CallStatus.ACTIVE ? (
                  <>
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span>Voice conversation active</span>
                  </>
                ) : (
                  <>
                    <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                    <span>Voice conversation inactive</span>
                  </>
                )}
              </div>
              {callStatus === CallStatus.ACTIVE && (
                <div className="flex items-center gap-2 text-green-600">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                  </svg>
                  <span>Microphone enabled</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Fallback render
  return (
    <div className="flex flex-col items-center w-full gap-8 p-4 h-screen overflow-hidden">
      <div className="text-center">
        <h3 className="text-xl font-semibold mb-2">Interview Not Ready</h3>
        <p className="text-gray-600">Please check your configuration and try again.</p>
      </div>
    </div>
  );
};

export default Agent;