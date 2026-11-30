"use client";
// ADDED: time-picker-card imports ./badge (variants outline / success / destructive), which the page never shows.

import React from "react";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "outline" | "success" | "destructive";
}

export function Badge({ variant = "default", className = "", children, ...props }: BadgeProps) {
  const variantClass =
    variant === "outline"
      ? "bg-white text-[#57575B] border-[#DBDBE5]"
      : variant === "success"
        ? "bg-[#85ECCE26] text-[#189370] border-[#85ECCE]"
        : variant === "destructive"
          ? "bg-[#FA5F671A] text-[#FA5F67] border-[#FA5F67]"
          : "bg-[#010507] text-white border-[#010507]";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${variantClass} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
