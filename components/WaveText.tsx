"use client";

import React from "react";

interface WaveTextProps {
  children: string;
  className?: string;
}

const WaveText: React.FC<WaveTextProps> = ({ children, className = "" }) => {
  const handleMouseMove = (e: React.MouseEvent<HTMLSpanElement>) => {
    const chars = e.currentTarget.querySelectorAll('.wave-char') as NodeListOf<HTMLElement>;
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    
    chars.forEach((char: HTMLElement, index: number) => {
      const charRect = char.getBoundingClientRect();
      const charCenterX = charRect.left + charRect.width / 2 - rect.left;
      const distance = Math.abs(mouseX - charCenterX);
      
      // Only animate if cursor is close to the character (within 30px)
      if (distance < 30) {
        const intensity = Math.max(0, 1 - distance / 30);
        const translateY = -15 * intensity;
        char.style.transform = `translateY(${translateY}px)`;
        char.style.transition = 'transform 0.2s ease-out';
      } else {
        char.style.transform = 'translateY(0px)';
        char.style.transition = 'transform 0.3s ease-out';
      }
    });
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLSpanElement>) => {
    const chars = e.currentTarget.querySelectorAll('.wave-char') as NodeListOf<HTMLElement>;
    chars.forEach((char: HTMLElement) => {
      char.style.transform = 'translateY(0px)';
      char.style.transition = 'transform 0.3s ease-out';
    });
  };

  return (
    <span 
      className={`wave-text ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {children.split('').map((char: string, index: number) => (
        <span 
          key={index} 
          className="wave-char"
        >
          {char === ' ' ? '\u00A0' : char}
        </span>
      ))}
    </span>
  );
};

export default WaveText;