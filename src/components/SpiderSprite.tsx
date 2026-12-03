import React from 'react';

interface SpiderSpriteProps {
  facingDeg: number;
  isVictorious: boolean;
  isDeadEnd: boolean;
}

export const SpiderSprite: React.FC<SpiderSpriteProps> = ({
  facingDeg,
  isVictorious,
  isDeadEnd,
}) => {
  return (
    <div
      className="w-full h-full flex items-center justify-center pointer-events-none select-none"
      style={{
        transform: `rotate(${facingDeg}deg) scale(${isVictorious ? 1.15 : 1})`,
        transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <svg viewBox="0 0 64 64" className="w-[82%] h-[82%] drop-shadow-sm">
        {/* Left 4 articulated legs */}
        <g className="spider-legs-left" stroke="#1E1B4B" strokeWidth="3.2" strokeLinecap="round" fill="none">
          <path d="M 24 27 L 13 15 L 7 20" />
          <path d="M 23 31 L 10 26 L 5 33" />
          <path d="M 23 36 L 11 40 L 6 48" />
          <path d="M 25 40 L 15 51 L 11 58" />
        </g>

        {/* Right 4 articulated legs */}
        <g className="spider-legs-right" stroke="#1E1B4B" strokeWidth="3.2" strokeLinecap="round" fill="none">
          <path d="M 40 27 L 51 15 L 57 20" />
          <path d="M 41 31 L 54 26 L 59 33" />
          <path d="M 41 36 L 53 40 L 58 48" />
          <path d="M 39 40 L 49 51 L 53 58" />
        </g>

        {/* Abdomen */}
        <ellipse
          cx="32"
          cy="41"
          rx="11"
          ry="13"
          fill={isDeadEnd ? '#991B1B' : isVictorious ? '#059669' : '#312E81'}
          stroke="#1E1B4B"
          strokeWidth="2.2"
        />
        {/* Abdomen pattern */}
        <circle cx="32" cy="40" r="4.5" fill={isDeadEnd ? '#FCA5A5' : '#A5B4FC'} opacity="0.45" />

        {/* Cephalothorax (head) */}
        <circle
          cx="32"
          cy="25"
          rx="8.5"
          r="8.5"
          fill={isDeadEnd ? '#B91C1C' : isVictorious ? '#10B981' : '#4338CA'}
          stroke="#1E1B4B"
          strokeWidth="2.2"
        />

        {/* Expressive friendly eyes */}
        <circle cx="28.5" cy="22.5" r="2.7" fill="#FFFFFF" />
        <circle cx="35.5" cy="22.5" r="2.7" fill="#FFFFFF" />
        <circle cx="28.5" cy="22" r="1.35" fill="#0F172A" />
        <circle cx="35.5" cy="22" r="1.35" fill="#0F172A" />

        {/* Small outer eyes */}
        <circle cx="25" cy="24.5" r="1.3" fill="#FFFFFF" />
        <circle cx="39" cy="24.5" r="1.3" fill="#FFFFFF" />

        {/* Tiny mandibles */}
        <path d="M 29.5 17 L 28 13.5" stroke="#1E1B4B" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M 34.5 17 L 36 13.5" stroke="#1E1B4B" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </div>
  );
};
