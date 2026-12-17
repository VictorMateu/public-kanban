import type { ReactNode } from "react";

export function Skeleton({ label, className, children }: {
  label: string;
  className: string;
  children: ReactNode;
}) {
  return <>
    <span role="status" className="sr-only">{label}</span>
    <div aria-hidden="true" className={`loading-skeleton ${className}`}>{children}</div>
  </>;
}

export function TextSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div className="space-y-3 rounded-2xl border border-border/10 bg-surface/80 p-4">
      <div className="h-4 w-2/5 rounded-full bg-pine/15" />
      {!compact && <>
        <div className="h-3 w-full rounded-full bg-foreground/10" />
        <div className="h-3 w-3/4 rounded-full bg-foreground/10" />
      </>}
    </div>
  );
}
