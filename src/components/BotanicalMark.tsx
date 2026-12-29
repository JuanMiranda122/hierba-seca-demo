import React from "react";

interface BotanicalMarkProps {
  className?: string;
}

/**
 * Handcrafted botanical sprig placeholder emblem for Hierba Seca.
 * Replaceable via config/component when official client logo vectors are supplied.
 */
export function BotanicalMark({ className }: BotanicalMarkProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="24"
        cy="24"
        r="21.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="2 2.5"
        opacity="0.55"
      />
      <circle
        cx="24"
        cy="24"
        r="18"
        stroke="currentColor"
        strokeWidth="1"
        opacity="0.9"
      />
      {/* Central dried herb stem */}
      <path
        d="M24 37C24 29 24.5 21 25.5 11"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      {/* Left botanical leaves */}
      <path
        d="M24.2 31C20.2 30 17.5 27.5 16.5 24.2C19.8 24.5 22.6 26.8 24.2 31Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M24.7 23.5C21 22.2 18.6 19.8 18 16.8C21 17.4 23.4 19.7 24.7 23.5Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Right botanical leaves */}
      <path
        d="M24.3 28.2C28.3 27.2 31 24.6 31.8 21.3C28.5 21.8 25.8 24.1 24.3 28.2Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M25 20.4C28.4 19.2 30.6 17 31.2 14C28.3 14.7 26.1 16.9 25 20.4Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Small top bud */}
      <circle cx="25.6" cy="10.2" r="1.4" fill="currentColor" />
    </svg>
  );
}
