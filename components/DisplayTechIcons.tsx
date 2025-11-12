"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

import { cn, getTechLogos } from "@/lib/utils";

const DisplayTechIcons = ({ techStack }: TechIconProps) => {
  const [techIcons, setTechIcons] = useState<Array<{ tech: string; url: string }>>([]);

  useEffect(() => {
    const fetchTechLogos = async () => {
      try {
        // Ensure techStack is an array before passing it
        if (!techStack || !Array.isArray(techStack)) {
          console.warn('DisplayTechIcons: techStack is invalid:', techStack);
          setTechIcons([]);
          return;
        }
        
        const icons = await getTechLogos(techStack);
        setTechIcons(icons);
      } catch (error) {
        console.error("Error fetching tech logos:", error);
        setTechIcons([]);
      }
    };

    fetchTechLogos();
  }, [techStack]);

  return (
    <div className="flex flex-row">
      {techIcons.slice(0, 3).map(({ tech, url }, index) => (
        <div
          key={tech}
          className={cn(
            "relative group bg-dark-300 rounded-full p-2 flex flex-center",
            index >= 1 && "-ml-3"
          )}
        >
          <span className="tech-tooltip">{tech}</span>

          <Image
            src={url}
            alt={tech}
            width={100}
            height={100}
            className="size-5"
          />
        </div>
      ))}
    </div>
  );
};

export default DisplayTechIcons;