import { NextRequest, NextResponse } from "next/server";
import { getFeedbackByInterviewId, getInterviewById } from "@/lib/actions/general.action";
import { getCurrentUser } from "@/lib/actions/auth.action";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();

    // Fetch interview data
    const interview = await getInterviewById(id);
    if (!interview) {
      return NextResponse.json(
        { error: "Interview not found" },
        { status: 404 }
      );
    }

    // Try to fetch feedback if user is authenticated
    let feedback = null;
    if (user?.id) {
      feedback = await getFeedbackByInterviewId({
        interviewId: id,
        userId: user.id,
      });
    } else {
      // If no user, try to fetch feedback by interview ID only
      // This allows viewing feedback even when not logged in
      feedback = await getFeedbackByInterviewId({
        interviewId: id,
        userId: interview.userId || "", // Use the interview's userId
      });
    }

    return NextResponse.json({
      interview,
      feedback,
    });
  } catch (error) {
    console.error("Error fetching interview feedback:", error);
    return NextResponse.json(
      { error: "Failed to fetch feedback" },
      { status: 500 }
    );
  }
}

