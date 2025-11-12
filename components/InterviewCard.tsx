"use client";

import { useState, useEffect } from "react";
import dayjs from "dayjs";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";

import { Button } from "./ui/button";
import DisplayTechIcons from "./DisplayTechIcons";

import { cn, getInterviewCover } from "@/lib/utils";
import { getFeedbackByInterviewId } from "@/lib/actions/general.action";

const InterviewCard = ({
  interviewId,
  userId,
  role,
  type,
  techstack,
  createdAt,
  user,
  onDelete,
}: InterviewCardProps) => {
  const [feedback, setFeedback] = useState<any>(null);
  const [isLoadingFeedback, setIsLoadingFeedback] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    const fetchFeedback = async () => {
      if (userId && interviewId) {
        try {
          const feedbackData = await getFeedbackByInterviewId({
            interviewId,
            userId,
          });
          setFeedback(feedbackData);
        } catch (error) {
          console.error("Error fetching feedback:", error);
          setFeedback(null);
        }
      }
      setIsLoadingFeedback(false);
    };

    fetchFeedback();
  }, [interviewId, userId]);

  const normalizedType = /mix/gi.test(type) ? "Mixed" : type;

  const badgeColor =
    {
      Behavioral: "bg-light-400",
      Mixed: "bg-light-600",
      Technical: "bg-light-800",
    }[normalizedType] || "bg-light-600";

  const formattedDate = dayjs(
    feedback?.createdAt || createdAt || Date.now()
  ).format("MMM D, YYYY");

  const handleDelete = async () => {
    if (!interviewId || !userId) {
      toast.error("Unable to delete interview");
      return;
    }

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/interview/${interviewId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId }),
      });

      if (!response.ok) {
        throw new Error('Failed to delete interview');
      }

      toast.success('Interview deleted successfully');
      setShowDeleteConfirm(false);
      
      // Call the onDelete callback to refresh the list
      if (onDelete) {
        onDelete(interviewId);
      }
    } catch (error) {
      console.error('Error deleting interview:', error);
      toast.error('Failed to delete interview');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="card-border w-[360px] max-sm:w-full min-h-96 relative ">
      <div className="card-interview ">
        {/* Type Badge */}
        <div
          className={cn(
            "absolute top-0 right-0 w-fit px-4 py-2 rounded-bl-lg",
            badgeColor
          )}
        >
          <p className="badge-text ">{normalizedType}</p>
        </div>

        {/* Delete Button - Below AI-Enhanced badge */}
        <div 
          className="absolute z-[50]"
          style={{ right: '12px', top: '50px' }}
        >
          {!showDeleteConfirm ? (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="p-1.5 bg-red-500/30 hover:bg-red-500/50 rounded-md transition-all duration-200 group shadow-lg border border-red-400/30"
              title="Delete interview"
            >
              <svg 
                className="w-4 h-4 text-red-300 group-hover:text-red-100" 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" 
                />
              </svg>
            </button>
          ) : (
            <div className="bg-gray-900 border border-red-500/50 rounded-lg p-2 shadow-2xl min-w-[140px]">
              <p className="text-xs text-gray-300 mb-2 px-1">Delete?</p>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isDeleting}
                  className="flex-1 px-2 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors disabled:opacity-50"
                >
                  No
                </button>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="flex-1 px-2 py-1.5 text-xs bg-red-500 hover:bg-red-600 text-white rounded transition-colors disabled:opacity-50"
                >
                  {isDeleting ? '...' : 'Yes'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div>
          {/* Cover Image */}
          <Image
            src={getInterviewCover(interviewId || "default", role)}
            alt="cover-image"
            width={90}
            height={90}
            className="rounded-full object-fit size-[90px]"
          />

          {/* Interview Role */}
          <h3 className="mt-5 capitalize">{role} Interview</h3>

          {/* Date & Score */}
          <div className="flex flex-row gap-5 mt-3">
            <div className="flex flex-row gap-2">
              <Image
                src="/calendar.svg"
                width={22}
                height={22}
                alt="calendar"
              />
              <p>{formattedDate}</p>
            </div>

            <div className="flex flex-row gap-2 items-center">
              <Image src="/star.svg" width={22} height={22} alt="star" />
              <p>{feedback?.totalScore || "---"}/100</p>
            </div>
          </div>

          {/* User Info */}
          {user && (
            <div className="flex flex-row gap-2 items-center mt-3">
              {user.profileURL ? (
                <Image
                  src={user.profileURL}
                  alt={user.name || "User Avatar"}
                  width={20}
                  height={20}
                  className="rounded-full object-cover"
                />
              ) : (
                <div className="w-5 h-5 bg-gradient-to-br from-primary-200 to-primary-100 rounded-full flex items-center justify-center">
                  <span className="text-xs font-bold text-dark-100">
                    {user.name?.charAt(0).toUpperCase() || "U"}
                  </span>
                </div>
              )}
              <p className="text-sm text-gray-300">{user.name}</p>
            </div>
          )}

          {/* Feedback or Placeholder Text */}
          <p className="line-clamp-2 mt-5">
            {feedback?.finalAssessment ||
              "You haven't taken this interview yet. Take it now to improve your skills."}
          </p>
        </div>

        <div className="flex flex-row justify-between">
          <DisplayTechIcons techStack={techstack} />

          <Button className="btn-primary">
            <Link
              href={
                feedback
                  ? `/interview/${interviewId}/feedback`
                  : `/interview/${interviewId}`
              }
            >
              {feedback ? "Check Feedback" : "View Interview"}
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default InterviewCard;