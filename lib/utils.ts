import { interviewCovers, mappings } from "@/constants";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const techIconBaseURL = "https://cdn.jsdelivr.net/gh/devicons/devicon/icons";

const normalizeTechName = (tech: string) => {
  const key = tech.toLowerCase().replace(/\.js$/, "").replace(/\s+/g, "");
  return mappings[key as keyof typeof mappings];
};

const checkIconExists = async (url: string) => {
  try {
    const response = await fetch(url, { method: "HEAD" });
    return response.ok; // Returns true if the icon exists
  } catch {
    return false;
  }
};

export const getTechLogos = async (techArray: string[]) => {
  // Validate input - ensure techArray is an array
  if (!Array.isArray(techArray)) {
    console.warn('getTechLogos: techArray is not an array:', techArray);
    return [];
  }

  // Filter out any invalid entries
  const validTechArray = techArray.filter(tech => typeof tech === 'string' && tech.trim() !== '');

  if (validTechArray.length === 0) {
    return [];
  }

  const logoURLs = validTechArray.map((tech) => {
    const normalized = normalizeTechName(tech);
    return {
      tech,
      url: `${techIconBaseURL}/${normalized}/${normalized}-original.svg`,
    };
  });

  const results = await Promise.all(
    logoURLs.map(async ({ tech, url }) => ({
      tech,
      url: (await checkIconExists(url)) ? url : "/tech.svg",
    }))
  );

  return results;
};

export const getRandomInterviewCover = () => {
  const randomIndex = Math.floor(Math.random() * interviewCovers.length);
  return `/covers${interviewCovers[randomIndex]}`;
};

// Role-based company logo mapping
const roleToCompanyMap: Record<string, string[]> = {
  // ML/AI/Data roles - companies known for ML
  "machine learning": ["/amazon.png", "/facebook.png", "/spotify.png", "/tiktok.png"],
  "data scientist": ["/amazon.png", "/facebook.png", "/spotify.png", "/pinterest.png"],
  "ai engineer": ["/amazon.png", "/facebook.png", "/tiktok.png", "/spotify.png"],
  "data engineer": ["/amazon.png", "/facebook.png", "/yahoo.png", "/spotify.png"],
  
  // Frontend roles
  "frontend": ["/facebook.png", "/pinterest.png", "/spotify.png", "/reddit.png"],
  "react": ["/facebook.png", "/pinterest.png", "/reddit.png", "/yahoo.png"],
  "ui/ux": ["/adobe.png", "/pinterest.png", "/spotify.png", "/facebook.png"],
  
  // Backend roles
  "backend": ["/amazon.png", "/facebook.png", "/reddit.png", "/yahoo.png"],
  "full stack": ["/amazon.png", "/facebook.png", "/reddit.png", "/spotify.png"],
  
  // Mobile
  "mobile": ["/facebook.png", "/spotify.png", "/telegram.png", "/tiktok.png"],
  "android": ["/facebook.png", "/spotify.png", "/telegram.png", "/reddit.png"],
  "ios": ["/facebook.png", "/spotify.png", "/pinterest.png", "/telegram.png"],
  
  // DevOps/Cloud
  "devops": ["/amazon.png", "/hostinger.png", "/reddit.png", "/yahoo.png"],
  "cloud": ["/amazon.png", "/hostinger.png", "/yahoo.png", "/facebook.png"],
  
  // Design
  "designer": ["/adobe.png", "/pinterest.png", "/spotify.png", "/facebook.png"],
  "graphic": ["/adobe.png", "/pinterest.png", "/tiktok.png", "/spotify.png"],
};

// Get a consistent cover image based on interview role and ID
export const getInterviewCover = (interviewId: string, role?: string) => {
  // Create a hash from the interview ID for consistency
  let hash = 0;
  for (let i = 0; i < interviewId.length; i++) {
    const char = interviewId.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  
  // If role is provided, try to match it to relevant companies
  if (role) {
    const roleLower = role.toLowerCase();
    
    // Find matching role category
    for (const [key, companies] of Object.entries(roleToCompanyMap)) {
      if (roleLower.includes(key)) {
        // Use hash to consistently select from relevant companies
        const index = Math.abs(hash) % companies.length;
        return `/covers${companies[index]}`;
      }
    }
  }
  
  // Fallback to all companies if no match found
  const index = Math.abs(hash) % interviewCovers.length;
  return `/covers${interviewCovers[index]}`;
};
