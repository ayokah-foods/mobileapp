"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";

export interface LogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  href?: string;
  className?: string;
}

const sizeMap = {
  sm: { icon: 32, title: "text-xl", tagline: "text-[10px]" },
  md: { icon: 42, title: "text-2xl", tagline: "text-xs" },
  lg: { icon: 56, title: "text-3xl", tagline: "text-sm" },
};

export function Logo({
  size = "md",
  showTagline = false,
  href = "/",
  className = "",
}: LogoProps) {
  const s = sizeMap[size];

  const content = (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        style={{ width: s.icon, height: s.icon }}
        className="shrink-0 bg-background flex items-center justify-center overflow-hidden"
      >
        <Image
          src="/apple-touch-icon.png"
          alt="Àyòkáh"
          width={s.icon}
          height={s.icon}
          className="w-full h-full object-contain"
        />
      </span>

      <span className="flex flex-col leading-none">
        <span
          className={`font-heading font-extrabold tracking-tight text-primary ${s.title}`}
        >
          ÀYÒKÁH
        </span>
        {showTagline && (
          <span className={`italic text-foreground/80 mt-0.5 ${s.tagline}`}>
            ...source from the roots of Africa
          </span>
        )}
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex items-center touch-manipulation">
      {content}
    </Link>
  );
}
