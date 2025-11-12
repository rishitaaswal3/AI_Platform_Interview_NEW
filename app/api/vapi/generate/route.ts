import { NextRequest, NextResponse } from "next/server";
import { db } from "@/firebase/admin";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      userid,
      resume,
      fileName,
      type,
      role,
      level,
      techstack,
      amount,
      aiInsights,
      confidence
    } = body;

    if (!userid) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Create interview session in database
    const interviewRef = db.collection("interviews").doc();
    const interviewId = interviewRef.id;

    const interviewData = {
      userId: userid,
      role: role || "General",
      level: level || "Mid",
      techstack: techstack || "",
      type: type || "AI-Enhanced",
      amount: amount || 8,
      resume: resume || "",
      fileName: fileName || "",
      aiInsights: aiInsights || null,
      confidence: confidence || 0,
      createdAt: new Date().toISOString(),
      status: "active",
      finalized: false,
    };

    await interviewRef.set(interviewData);

    console.log("✅ Interview session created:", interviewId);

    return NextResponse.json({
      success: true,
      interviewId: interviewId,
      interview: interviewData,
    });

  } catch (error: any) {
    console.error("Error creating interview session:", error);
    return NextResponse.json(
      {
        error: "Failed to create interview session",
        details: error.message,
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

