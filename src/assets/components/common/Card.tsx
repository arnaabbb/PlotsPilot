import React from "react";
import type { HTMLAttributes } from "react";

export const Card: React.FC<HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = "",
  ...props
}) => {
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200 shadow-xs p-6 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};