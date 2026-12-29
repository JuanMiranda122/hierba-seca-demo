"use client";

import React from "react";
import { useExperience } from "./SmoothScrollProvider";

interface SmoothAnchorLinkProps
  extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
}

export function SmoothAnchorLink({
  href,
  onClick,
  children,
  ...rest
}: SmoothAnchorLinkProps) {
  const { scrollToTarget } = useExperience();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (href.startsWith("#")) {
      e.preventDefault();
      scrollToTarget(href);
    }
    onClick?.(e);
  };

  return (
    <a href={href} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
