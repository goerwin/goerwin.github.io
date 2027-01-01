'use client';

import { type ReactNode, useLayoutEffect, useRef } from 'react';

const storageKey = 'more-projects';

/** Stays open when you come back from a project. */
export function MoreProjects({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useLayoutEffect(() => {
    if (ref.current) ref.current.open = !!sessionStorage.getItem(storageKey);
  }, []);

  return (
    <details
      ref={ref}
      className="group/more"
      onToggle={(ev) =>
        sessionStorage.setItem(storageKey, ev.currentTarget.open ? '1' : '')
      }
    >
      <summary className="border-line text-dim hover:text-ink cursor-pointer list-none border-t py-4 group-open/more:hidden [&::-webkit-details-marker]:hidden">
        Show more projects
      </summary>
      {children}
    </details>
  );
}
