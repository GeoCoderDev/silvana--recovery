import type { ReactNode } from 'react';

export function Ornament() {
  return (
    <div aria-hidden className="mb-6 flex items-center justify-center gap-3 text-gold-400/80">
      <span className="h-px w-10 bg-gradient-to-r from-transparent to-gold-400/60" />
      <span className="text-sm leading-none">✦</span>
      <span className="h-px w-10 bg-gradient-to-l from-transparent to-gold-400/60" />
    </div>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`glass relative w-full max-w-md animate-fade-up rounded-[2rem] px-6 py-9 sm:px-9 sm:py-10 ${className}`}
    >
      <Ornament />
      {children}
    </section>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return (
    <h1 className="title-gold animate-shimmer text-balance text-center font-display text-[2.15rem] font-semibold italic leading-[1.1] sm:text-[2.5rem]">
      {children}
    </h1>
  );
}

export function Spinner() {
  return (
    <span
      aria-hidden
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-wine-800/30 border-t-wine-800"
    />
  );
}
