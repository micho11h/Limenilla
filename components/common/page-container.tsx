import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageContainerProps {
  children: ReactNode;
  className?: string;
}

export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-6 p-4 sm:p-6 animate-fade-in",
        className
      )}
    >
      {children}
    </div>
  );
}
