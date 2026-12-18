import type { HTMLAttributes, ReactNode } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
  children: ReactNode;
}

export function Card({
  interactive = false,
  padding = "md",
  className = "",
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`ui-card ui-card--pad-${padding} ${interactive ? "ui-card--interactive" : ""} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}
