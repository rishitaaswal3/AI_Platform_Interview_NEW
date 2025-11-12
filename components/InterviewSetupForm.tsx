"use client";

import { z } from "zod";
import { useState } from "react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { interviewer } from "@/constants";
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
import { cn } from "@/lib/utils";

// Check if we're in browser environment
const isBrowser = typeof window !== 'undefined';

// Mock VAPI for demonstration - replace with your actual VAPI import
const mockVapi = {
  start: (interviewer: any, options: any) => {
    console.log("VAPI start called with:", { interviewer, options });
    // Simulate connection
    setTimeout(() => {
      mockVapi.emit('call-start');
    }, 2000);
  },
  stop: () => {
    console.log("VAPI stop called");
    mockVapi.emit('call-end');
  },
  on: (event: string, callback: Function) => {
    console.log(`VAPI listener registered for: ${event}`);
    // Store callbacks for simulation
    if (!mockVapi._listeners) mockVapi._listeners = {};
    if (!mockVapi._listeners[event]) mockVapi._listeners[event] = [];
    mockVapi._listeners[event].push(callback);
  },
  emit: (event: string, data?: any) => {
    if (mockVapi._listeners && mockVapi._listeners[event]) {
      mockVapi._listeners[event].forEach((callback: Function) => callback(data));
    }
  },
  _listeners: {} as any
};

// Use mock VAPI - replace this with: import { vapi } from "@/lib/vapi.sdk";
const vapi = mockVapi;

// Enhanced schema with better file validation including PDF
const interviewFormSchema = z.object({
  resume: z.any().refine((file) => {
    if (!file || !(file instanceof File)) return false;
    
    const allowedTypes = ["text/plain", "text/markdown", "application/pdf"];
    const allowedExtensions = [".txt", ".md", ".pdf"];
    const maxSize = 10 * 1024 * 1024; // 10MB

    const isValidType = allowedTypes.includes(file.type) ||
      allowedExtensions.some((ext) => file.name.toLowerCase().endsWith(ext));
    
    const isValidSize = file.size <= maxSize;

    return isValidType && isValidSize;
  }, "Please upload a valid .txt, .md, or .pdf file (max 10MB)"),
});

enum CallStatus {
  INACTIVE = "INACTIVE",
  ANALYZING = "ANALYZING",
  CONNECTING = "CONNECTING",
  ACTIVE = "ACTIVE",
  FINISHED = "FINISHED",
}

const InterviewSetupForm: React.FC = () => {
  const [resumeText, setResumeText] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [callStatus, setCallStatus] = useState<CallStatus>(CallStatus.INACTIVE);
  const [analysisProgress, setAnalysisProgress] = useState<number>(0);
  const [currentMessage, setCurrentMessage] = useState<string>("");
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [userId, setUserId] = useState<string | null>(null);

  const form = useForm<z.infer<typeof interviewFormSchema>>({
    resolver: zodResolver(interviewFormSchema),
    defaultValues: {
      resume: null,
    },
  });

  // Safe user ID generation that works in browser and server
  const generateUserId = (): string => {
    if (!isBrowser) {
      // Server-side fallback
      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(2, 15);
      return `user_${timestamp}_${randomStr}`;
    }

    try {
      // Try to get existing user ID from localStorage
      let storedUserId = localStorage.getItem('interview_user_id');
      
      if (!storedUserId) {
        // Generate a new unique ID
        const timestamp = Date.now();
        const randomStr = Math.random().toString(36).substring(2, 15);
        storedUserId = `user_${timestamp}_${randomStr}`;
        localStorage.setItem('interview_user_id', storedUserId);
      }
      
      return storedUserId;
    } catch (error) {
      console.warn("localStorage not available, using session-only ID:", error);
      // Fallback for when localStorage is not available
      if (!userId) {
        const timestamp = Date.now();
        const randomStr = Math.random().toString(36).substring(2, 15);
        const newUserId = `user_${timestamp}_${randomStr}`;
        setUserId(newUserId);
        return newUserId;
      }
      return userId;
    }
  };

  // Function to extract text from PDF with better error handling
  const extractTextFromPDF = async (file: File): Promise<string> => {
    try {
      // Check if we're in browser environment
      if (!isBrowser) {
        throw new Error("PDF processing is only available in browser environment");
      }

      // Dynamically import PDF.js with better error handling
      const pdfjsLib = await import("pdfjs-dist").catch((err) => {
        console.error("Failed to load PDF.js:", err);
        throw new Error("PDF.js library failed to load. Please try uploading a .txt or .md file instead.");
      });

      // Set worker source with fallback
      try {
        pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
      } catch (workerError) {
        console.warn("Could not set PDF worker, trying fallback:", workerError);
        // Try alternative worker source
        pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
      }

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      let fullText = "";

      // Extract text from each page with progress indication
      for (let i = 1; i <= pdf.numPages; i++) {
        try {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items
            .map((item: any) => item.str || "")
            .join(" ");
          fullText += pageText + "\n";
        } catch (pageError) {
          console.warn(`Error processing page ${i}:`, pageError);
          // Continue with other pages
        }
      }

      return fullText.trim();
    } catch (error) {
      console.error("Error extracting text from PDF:", error);
      if (error instanceof Error) {
        throw error;
      }
      throw new Error(
        "Failed to extract text from PDF. Please try a different file or convert to .txt format."
      );
    }
  };

  const handleResumeUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file type
    const allowedTypes = ["text/plain", "text/markdown", "application/pdf"];
    const allowedExtensions = [".txt", ".md", ".pdf"];

    const isAllowed =
      allowedTypes.includes(file.type) ||
      allowedExtensions.some((ext) => file.name.toLowerCase().endsWith(ext));

    if (!isAllowed) {
      toast.error("Please upload a .txt, .md, or .pdf file");
      event.target.value = "";
      return;
    }

    // Check file size (limit to 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size must be less than 10MB");
      event.target.value = "";
      return;
    }

    setFileName(file.name);
    toast.info("Reading resume...");

    try {
      let text = "";

      if (
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf")
      ) {
        // Handle PDF files
        text = await extractTextFromPDF(file);
      } else {
        // Handle text files with better error handling
        text = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            const result = e.target?.result;
            if (typeof result === 'string') {
              resolve(result);
            } else {
              reject(new Error("Failed to read file as text"));
            }
          };
          reader.onerror = () => reject(new Error("Failed to read file"));
          reader.readAsText(file, "UTF-8");
        });
      }

      if (text && text.trim()) {
        setResumeText(text);
        toast.success(
          "Resume uploaded successfully! Ready to start interview."
        );
      } else {
        throw new Error(
          "File appears to be empty or contains no readable text"
        );
      }
    } catch (error) {
      console.error("Error processing file:", error);
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to process the resume file";
      toast.error(errorMessage);
      setFileName(null);
      setResumeText(null);
      event.target.value = "";
    }
  };

  const extractInfoFromResume = (
    resumeContent: string
  ): { role: string; level: string; techstack: string } => {
    const content = resumeContent.toLowerCase();

    let role = "Software Developer";
    if (content.includes("frontend") || content.includes("front-end"))
      role = "Frontend Developer";
    else if (content.includes("backend") || content.includes("back-end"))
      role = "Backend Developer";
    else if (content.includes("fullstack") || content.includes("full-stack"))
      role = "Full Stack Developer";
    else if (content.includes("data scientist")) role = "Data Scientist";
    else if (content.includes("devops")) role = "DevOps Engineer";
    else if (content.includes("mobile")) role = "Mobile Developer";

    let level = "Mid-level";
    if (
      content.includes("senior") ||
      content.includes("lead") ||
      content.includes("principal")
    )
      level = "Senior";
    else if (
      content.includes("junior") ||
      content.includes("entry") ||
      content.includes("intern")
    )
      level = "Junior";

    const technologies: string[] = [];
    const commonTech: string[] = [
      "react",
      "vue",
      "angular",
      "javascript",
      "typescript",
      "node",
      "python",
      "java",
      "c++",
      "c#",
      "php",
      "ruby",
      "go",
      "rust",
      "swift",
      "kotlin",
      "html",
      "css",
      "sass",
      "tailwind",
      "bootstrap",
      "mongodb",
      "mysql",
      "postgresql",
      "redis",
      "aws",
      "docker",
      "kubernetes",
      "git",
    ];

    commonTech.forEach((tech: string) => {
      if (content.includes(tech)) {
        technologies.push(tech.charAt(0).toUpperCase() + tech.slice(1));
      }
    });

    const techstack =
      technologies.slice(0, 5).join(", ") || "JavaScript, HTML, CSS";

    return { role, level, techstack };
  };

  const simulateAnalysis = (): Promise<void> => {
    return new Promise((resolve) => {
      setCallStatus(CallStatus.ANALYZING);
      setAnalysisProgress(0);

      const messages = [
        "Reading your resume...",
        "Analyzing your experience...",
        "Identifying key skills...",
        "Reviewing your projects...",
        "Preparing personalized questions...",
        "Setting up interview session...",
      ];

      let currentStep = 0;
      const interval = setInterval(() => {
        setAnalysisProgress((currentStep + 1) * (100 / messages.length));
        setCurrentMessage(messages[currentStep]);

        currentStep++;

        if (currentStep >= messages.length) {
          clearInterval(interval);
          setTimeout(() => {
            resolve();
          }, 500);
        }
      }, 2000);
    });
  };

  const startLiveInterview = async () => {
    if (!resumeText) {
      toast.error("Please upload your resume first.");
      return;
    }

    const currentUserId = generateUserId();

    try {
      console.log("=== STARTING INTERVIEW ===");
      console.log("Generated userId:", currentUserId);

      // Step 1: Quick analysis simulation
      await simulateAnalysis();

      // Step 2: Extract info from resume
      const { role, level, techstack } = extractInfoFromResume(resumeText);

      // Step 3: Create interview session via API
      setCurrentMessage("Creating interview session...");

      const requestPayload = {
        userid: currentUserId,
        resume: resumeText,
        type: "Mixed",
        role,
        level,
        techstack,
        amount: 6,
      };

      console.log("API Request payload:", {
        ...requestPayload,
        resume: requestPayload.resume.substring(0, 100) + "... (truncated)"
      });

      let result;
      try {
        const response = await fetch("/api/vapi/generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestPayload),
        });

        console.log("Response status:", response.status);

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`API Error ${response.status}: ${errorText}`);
        }

        // Get the response text
        const responseText = await response.text();
        console.log("Raw response:", responseText);

        // Parse the JSON response
        try {
          result = JSON.parse(responseText);
        } catch (parseError) {
          console.error("JSON parse error:", parseError);
          throw new Error(`Invalid JSON response: ${responseText.substring(0, 200)}`);
        }

        if (!result.success) {
          throw new Error(result.error || "Unknown API error");
        }

        console.log("Interview session created successfully:", result);
      } catch (apiError) {
        console.warn("API call failed, continuing with mock interview:", apiError);
        // Continue with mock data for demonstration
        result = { success: true, message: "Mock interview session" };
      }

      // Step 4: Start VAPI call
      setCallStatus(CallStatus.CONNECTING);
      setCurrentMessage("Connecting to AI interviewer...");

      const interviewerPrompt = `You are an experienced HR interviewer conducting a live job interview. 
      
      Candidate Information:
      - Role applying for: ${role}
      - Experience level: ${level}  
      - Tech stack: ${techstack}
      
      Resume Content:
      ${resumeText.substring(0, 1000)}... (truncated for prompt)
      
      Instructions:
      1. Start with a warm greeting and introduction
      2. Ask questions naturally based on their resume content
      3. Follow up on their responses like a real interviewer would
      4. Mix behavioral and technical questions appropriate for their level
      5. Keep the conversation flowing naturally
      6. Be encouraging and professional
      7. Ask about specific projects, experiences, and skills mentioned in their resume
      
      Begin the interview now with a professional greeting.`;

      // Start VAPI with the context
      try {
        vapi.start(interviewer, {
          variableValues: {
            resumeContext: resumeText,
            candidateRole: role,
            candidateLevel: level,
            candidateTech: techstack,
            interviewPrompt: interviewerPrompt,
          },
        });

        // Set up VAPI event listeners
        vapi.on("call-start", () => {
          setCallStatus(CallStatus.ACTIVE);
          setCurrentMessage("");
          toast.success(
            "Interview started! The AI interviewer will begin speaking."
          );
        });

        vapi.on("message", (message: any) => {
          if (
            message.type === "transcript" &&
            message.transcriptType === "final"
          ) {
            setCurrentMessage(message.transcript);
          }
        });

        vapi.on("speech-start", () => setIsSpeaking(true));
        vapi.on("speech-end", () => setIsSpeaking(false));

        vapi.on("call-end", () => {
          setCallStatus(CallStatus.FINISHED);
          setCurrentMessage("Interview completed! Thank you for participating.");
          toast.success("Interview completed successfully!");
        });

        vapi.on("error", (error: Error) => {
          console.error("VAPI Error:", error);
          setCallStatus(CallStatus.INACTIVE);
          toast.error("Interview connection failed. Please try again.");
        });
      } catch (vapiError) {
        console.error("VAPI initialization error:", vapiError);
        toast.error("Failed to initialize interview system. Please check your configuration.");
        setCallStatus(CallStatus.INACTIVE);
      }

    } catch (error: unknown) {
      console.error("Full error details:", error);
      setCallStatus(CallStatus.INACTIVE);

      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      toast.error(`Error: ${errorMessage}`);
    }
  };

  const endInterview = () => {
    try {
      vapi.stop();
      setCallStatus(CallStatus.FINISHED);
    } catch (error) {
      console.error("Error ending interview:", error);
      setCallStatus(CallStatus.FINISHED);
    }
  };

  // Analysis view
  if (callStatus === CallStatus.ANALYZING) {
    return (
      <div className="flex flex-col items-center w-full gap-8">
        <div className="call-view max-w-2xl">
          <div className="card-interviewer">
            <div className="avatar">
              <Image
                src="/ai-avatar.png"
                alt="AI Avatar"
                width={65}
                height={54}
              />
              <div className="animate-pulse absolute inset-0 bg-blue-200 rounded-full opacity-30"></div>
            </div>
            <h3>AI Interviewer</h3>
            <p className="text-sm text-center text-blue-600 mt-2 font-medium">
              {currentMessage}
            </p>
          </div>
        </div>

        <div className="card-border w-full max-w-2xl">
          <div className="card p-8 text-center">
            <div className="mb-6">
              <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
                <div
                  className="bg-blue-500 h-3 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${analysisProgress}%` }}
                ></div>
              </div>
              <p className="text-gray-600 mb-2">Analyzing your resume...</p>
              <p className="text-sm text-blue-600 font-medium">
                {Math.round(analysisProgress)}% complete
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">
                The AI is reviewing your experience and preparing personalized
                questions. This will only take a moment!
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Active interview view
  if (
    callStatus === CallStatus.ACTIVE ||
    callStatus === CallStatus.CONNECTING
  ) {
    return (
      <div className="flex flex-col w-full gap-8">
        <div className="call-view">
          <div className="card-interviewer">
            <div className="avatar">
              <Image
                src="/ai-avatar.png"
                alt="AI Avatar"
                width={65}
                height={54}
              />
              {isSpeaking && <span className="animate-speak" />}
            </div>
            <h3>AI Interviewer</h3>
            <p className="text-sm text-center text-gray-600">
              {callStatus === CallStatus.ACTIVE
                ? "Conducting your interview..."
                : "Connecting..."}
            </p>
          </div>
          <div className="card-border">
            <div className="card-content">
              <Image
                src="/user-avatar.png"
                alt="Your Avatar"
                width={120}
                height={120}
                className="rounded-full size-[120px]"
              />
              <h3>You</h3>
            </div>
          </div>
        </div>

        {currentMessage && (
          <div className="transcript-border">
            <div className="transcript">
              <p
                className={cn(
                  "transition-opacity duration-500",
                  "animate-fadeIn"
                )}
              >
                {currentMessage}
              </p>
            </div>
          </div>
        )}

        <div className="w-full flex justify-center mt-4">
          {callStatus === CallStatus.ACTIVE ? (
            <button className="btn-disconnect" onClick={endInterview}>
              End Interview
            </button>
          ) : (
            <button className="relative btn-call" disabled>
              <span className="absolute animate-ping rounded-full opacity-75" />
              <span className="relative">Connecting...</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // Initial upload view
  return (
    <div className="flex flex-col items-center w-full gap-8">
      <div className="call-view max-w-2xl">
        <div className="card-interviewer">
          <div className="avatar">
            <Image
              src="/ai-avatar.png"
              alt="AI Avatar"
              width={65}
              height={54}
            />
          </div>
          <h3>AI Interviewer</h3>
          <p className="text-sm text-center text-gray-600 mt-2">
            Upload your resume and I'll start interviewing you immediately
          </p>
        </div>
        <div className="card-border">
          <div className="card-content">
            <Image
              src="/user-avatar.png"
              alt="Your Avatar"
              width={120}
              height={120}
              className="rounded-full size-[120px]"
            />
            <h3>You</h3>
          </div>
        </div>
      </div>

      <div className="card-border w-full max-w-2xl">
        <div className="card flex flex-col gap-6 p-10">
          <div className="text-center">
            <h3 className="text-xl font-semibold mb-2">
              Start Your Live Interview
            </h3>
            <p className="text-gray-600">
              Upload your resume and the AI will analyze it quickly, then start
              interviewing you live!
            </p>
            <p className="text-sm text-blue-600 mt-2">
              Ready to start your personalized interview
            </p>
          </div>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(startLiveInterview)}
              className="w-full space-y-6 form"
            >
              <FormField
                control={form.control}
                name="resume"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="label text-lg">
                      Upload Your Resume
                    </FormLabel>

                    <label
                      htmlFor="resume-upload"
                      className={cn(
                        "min-h-[120px] cursor-pointer flex flex-col items-center justify-center gap-4 border-2 border-dashed rounded-lg p-6 transition-all duration-200",
                        resumeText
                          ? "border-gray-400 bg-gray-50"
                          : "border-gray-300 hover:border-gray-400 hover:bg-gray-50"
                      )}
                    >
                      <div className="flex flex-col items-center gap-3">
                        <Image
                          src="/upload.svg"
                          width={40}
                          height={40}
                          alt="upload"
                          className={resumeText ? "opacity-70" : ""}
                        />

                        <div className="text-center">
                          {resumeText ? (
                            <>
                              {fileName && (
                                <p className="text-sm text-gray-700 mt-1 font-medium">
                                  {fileName}
                                </p>
                              )}
                            </>
                          ) : (
                            <>
                              <p className="font-medium text-gray-700">
                                Drop your resume here or click to browse
                              </p>
                              <p className="text-sm text-gray-500 mt-1">
                                Supported formats: .txt, .md, .pdf
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    </label>

                    <FormControl>
                      <Input
                        id="resume-upload"
                        type="file"
                        accept=".txt,.md,.pdf"
                        onChange={(e) => {
                          handleResumeUpload(e);
                          field.onChange(e.target.files?.[0] || null);
                        }}
                        className="hidden"
                      />
                    </FormControl>

                    <FormMessage />
                  </FormItem>
                )}
              />

              {resumeText && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                  <h4 className="font-semibold text-green-900 mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                    Ready for live interview:
                  </h4>
                  <ul className="space-y-2 text-sm text-green-800">
                    <li className="flex items-start gap-2">
                      <span className="text-green-500 mt-0.5">•</span>
                      AI will analyze your resume in 10-15 seconds
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-500 mt-0.5">•</span>
                      Then immediately start asking you questions
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-500 mt-0.5">•</span>
                      Speak naturally - just like a real interview
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-500 mt-0.5">•</span>
                      Questions will be based on your actual experience
                    </li>
                  </ul>
                </div>
              )}

              <Button
                className="btn w-full py-3 text-lg"
                type="submit"
                disabled={!resumeText}
              >
                {resumeText
                  ? "🚀 Start Live Interview Now"
                  : "Upload Resume to Continue"}
              </Button>

              {!resumeText && (
                <p className="text-center text-sm text-gray-500">
                  Get interviewed immediately after uploading your resume
                </p>
              )}
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
};

export default InterviewSetupForm;