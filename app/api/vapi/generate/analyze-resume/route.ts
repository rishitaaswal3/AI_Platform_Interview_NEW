import { NextRequest, NextResponse } from "next/server";

const PYTHON_BACKEND_URL = process.env.PYTHON_BACKEND_URL || 'http://localhost:5000';

export async function POST(request: NextRequest) {
  try {
    console.log('Received resume analysis request');
    
    // Get the form data from the request
    const formData = await request.formData();
    
    const resume = formData.get('resume');
    const userId = formData.get('userId');

    if (!resume) {
      return NextResponse.json(
        { error: "No resume file provided" },
        { status: 400 }
      );
    }

    console.log(`Analyzing resume for user: ${userId}`);

    // Forward the request to Python backend
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout for resume analysis

    const pythonFormData = new FormData();
    pythonFormData.append('file', resume);  // Python backend expects 'file' not 'resume' resume == file
    if (userId) {
      pythonFormData.append('userId', userId as string);
    }

    const response = await fetch(`${PYTHON_BACKEND_URL}/analyze-resume`, {
      method: 'POST',
      body: pythonFormData,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Python backend resume analysis error: ${response.status} - ${errorText}`);
      
      return NextResponse.json(
        { 
          error: `Resume analysis service error: ${response.status}`,
          details: errorText 
        },
        { status: response.status }
      );
    }

    const result = await response.json();
    console.log('Resume analysis completed successfully');

    return NextResponse.json(result);

  } catch (error: any) {
    console.error('Error in resume analysis route:', error);

    if (error.name === 'AbortError') {
      return NextResponse.json(
        { error: 'Resume analysis timeout - please try again with a smaller file' },
        { status: 408 }
      );
    }

    if (error.code === 'ECONNREFUSED') {
      return NextResponse.json(
        { error: 'AI backend service unavailable - please ensure Python backend is running' },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { 
        error: 'Failed to analyze resume',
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

