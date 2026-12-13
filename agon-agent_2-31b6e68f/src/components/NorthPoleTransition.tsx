import { useEffect } from 'react';
import { Snowflake, Sparkles } from 'lucide-react';
import type { Participant } from '../types/santa';

interface NorthPoleTransitionProps {
  participant: Participant;
  onComplete: () => void;
}

export function NorthPoleTransition({ participant, onComplete }: NorthPoleTransitionProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onComplete();
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <section className="relative z-20 mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-3xl flex-col items-center justify-center px-4 pb-20 text-center">
      {/* Animated North Pole Medallion */}
      <div className="relative flex h-36 w-36 items-center justify-center">
        <div className="animate-halo-spin absolute inset-0 rounded-full border-2 border-dashed border-[#F4C553]/65" />
        <div className="absolute inset-3 rounded-full bg-gradient-to-br from-[#C82333]/35 via-[#F4C553]/25 to-[#14533C]/35 blur-md" />
        <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#F4C553] bg-[#0B1C33] shadow-[0_0_40px_rgba(244,197,83,0.45)]">
          <Snowflake className="h-12 w-12 animate-spin text-[#FFE49E]" style={{ animationDuration: '6s' }} />
        </div>
      </div>

      <p className="mt-8 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.25em] text-[#FFE49E] uppercase">
        <Sparkles className="h-4 w-4 text-[#F4C553]" />
        <span>Welcome, {participant.name}</span>
        <Sparkles className="h-4 w-4 text-[#F4C553]" />
      </p>

      <h1 className="font-display text-gold-gradient mt-4 max-w-2xl text-2xl leading-snug font-extrabold tracking-wide sm:text-4xl">
        THE NORTH POLE IS PREPARING SOMETHING SPECIAL...
      </h1>

      <p className="font-festive mt-4 text-base text-slate-300 italic sm:text-lg">
        Checking family lists, polishing the magical wheel, and sealing your secret...
      </p>

      {/* Smooth loading shimmer bar */}
      <div className="mt-8 h-2 w-64 overflow-hidden rounded-full border border-[#F4C553]/30 bg-[#0A182D]">
        <div className="h-full w-full origin-left animate-pulse rounded-full bg-gradient-to-r from-[#C82333] via-[#F4C553] to-[#5ED3A4]" />
      </div>
    </section>
  );
}
