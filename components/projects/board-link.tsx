"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

export function BoardLink({ href, labelledBy, children }: {
  href: string;
  labelledBy: string;
  children: ReactNode;
}) {
  const [interested, setInterested] = useState(false);

  return (
    <Link href={href} aria-labelledby={labelledBy} prefetch={interested}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") setInterested(true);
      }}
      onFocus={() => setInterested(true)}
      className="rounded-md after:absolute after:inset-0 after:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
      {children}
    </Link>
  );
}
