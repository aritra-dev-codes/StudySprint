import { useState } from 'react';

interface StudySprintLogoProps {
  size?: number;
  className?: string;
}

/**
 * Renders the official StudySprint brand icon consistently across
 * the opening experience, desktop sidebar, mobile navigation, top bar, and settings.
 */
export function StudySprintLogo({ size = 32, className = '' }: StudySprintLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <rect width="36" height="36" rx="9" fill="#0C1324" />
        <rect x="0.75" y="0.75" width="34.5" height="34.5" rx="8.25" stroke="rgba(148,178,255,0.28)" strokeWidth="1.5" />
        <path d="M11 24L16.5 11H21L15.5 24H11Z" fill="#3B82F6" />
        <path d="M19.5 24L23 15.5H26.5L23 24H19.5Z" fill="#A3E635" />
      </svg>
    );
  }

  return (
    <img
      src="/assets/aistudio/image_bda4aa95.png"
      alt="StudySprint official icon"
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-[22%] object-cover shadow-sm ring-1 ring-white/15 ${className}`}
    />
  );
}
