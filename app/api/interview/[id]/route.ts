import { NextRequest, NextResponse } from "next/server";
import { db } from "@/firebase/admin";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params;
    const interviewId = resolvedParams.id;
    const { userId } = await request.json();

    if (!interviewId || !userId) {
      return NextResponse.json(
        { error: "Interview ID and User ID are required" },
        { status: 400 }
      );
    }

    console.log(`🗑️ Deleting interview ${interviewId} for user ${userId}`);

    // Verify the interview belongs to the user
    const interviewDoc = await db.collection("interviews").doc(interviewId).get();

    if (!interviewDoc.exists) {
      return NextResponse.json(
        { error: "Interview not found" },
        { status: 404 }
      );
    }

    const interviewData = interviewDoc.data();
    
    if (interviewData?.userId !== userId) {
      return NextResponse.json(
        { error: "Unauthorized to delete this interview" },
        { status: 403 }
      );
    }

    // Delete the interview
    await db.collection("interviews").doc(interviewId).delete();

    // Also delete associated feedback if exists
    try {
      const feedbackSnapshot = await db
        .collection("feedbacks")
        .where("interviewId", "==", interviewId)
        .get();

      const deletePromises = feedbackSnapshot.docs.map((doc) =>
        db.collection("feedbacks").doc(doc.id).delete()
      );

      await Promise.all(deletePromises);
      console.log(`✅ Deleted ${deletePromises.length} feedback(s) for interview ${interviewId}`);
    } catch (error) {
      console.warn("Error deleting feedback:", error);
      // Continue even if feedback deletion fails
    }

    console.log(`✅ Successfully deleted interview ${interviewId}`);

    return NextResponse.json({
      success: true,
      message: "Interview deleted successfully",
    });
  } catch (error: any) {
    console.error("Error deleting interview:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete interview" },
      { status: 500 }
    );
  }
}








