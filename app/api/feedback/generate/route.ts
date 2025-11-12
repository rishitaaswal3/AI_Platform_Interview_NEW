import { NextRequest, NextResponse } from "next/server";

const PYTHON_BACKEND_URL = process.env.PYTHON_BACKEND_URL || 'http://localhost:5000';

interface SavedMessage {
  role: "user" | "system" | "assistant";
  content: string;
  isComplete?: boolean;
  timestamp: Date;
}

interface ResumeAnalysis {
  role: string;
  level: string;
  skills: {
    top_skills: string[];
  };
}

export async function POST(request: NextRequest) {
  try {
    console.log('Received feedback generation request');
    
    const { transcript, userId, resumeAnalysis }: {
      transcript: SavedMessage[];
      userId: string;
      resumeAnalysis?: ResumeAnalysis;
    } = await request.json();

    if (!transcript || transcript.length === 0) {
      return NextResponse.json(
        { error: "No transcript provided" },
        { status: 400 }
      );
    }

    console.log(`Generating feedback for user: ${userId}, transcript length: ${transcript.length}`);

    // Send data to Python backend for feedback generation
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000); // 45 second timeout

    const response = await fetch(`${PYTHON_BACKEND_URL}/generate-feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        transcript: transcript,
        userId: userId,
        resumeAnalysis: resumeAnalysis,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Python backend feedback error: ${response.status} - ${errorText}`);
      
      return NextResponse.json(
        { 
          error: `Feedback service error: ${response.status}`,
          details: errorText 
        },
        { status: response.status }
      );
    }

    const feedback = await response.json();
    console.log('Feedback generated successfully');

    return NextResponse.json(feedback);

  } catch (error: any) {
    console.error('Error in feedback generation route:', error);

    if (error.name === 'AbortError') {
      return NextResponse.json(
        { error: 'Feedback generation timeout - please try again' },
        { status: 408 }
      );
    }

    if (error.code === 'ECONNREFUSED') {
      return NextResponse.json(
        { error: 'Feedback service unavailable - please try again later' },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { 
        error: 'Failed to generate feedback',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}