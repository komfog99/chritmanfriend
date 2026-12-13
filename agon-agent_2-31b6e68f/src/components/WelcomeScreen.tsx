import { Gift, Sparkles, Star } from 'lucide-react';
import type { EventStats } from '../types/santa';

interface WelcomeScreenProps {
  stats: EventStats | null;
  onEnter: () => void;
}

export function WelcomeScreen({ stats, onEnter }: WelcomeScreenProps) {
  return (
    <section className="relative z-20 mx-auto flex min-h-[calc(100vh-7rem)] w-full max-w-4xl flex-col items-center justify-center px-4 pb-24 text-center sm:px-6">
      {/* Ornate Golden North Pole Crest */}
      <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#F4C553]/40 bg-[#0D213B]/80 px-4 py-1.5 text-xs font-semibold tracking-[0.2em] text-[#FFE49E] uppercase shadow-[0_0_24px_rgba(244,197,83,0.18)] backdrop-blur-md">
        <Star className="h-3.5 w-3.5 fill-[#F4C553] text-[#F4C553]" />
        <span>Private Family Christmas Edition</span>
        <Star className="h-3.5 w-3.5 fill-[#F4C553] text-[#F4C553]" />
      </div>

      {/* Main Heading */}
      <h1 className="font-display text-gold-gradient max-w-3xl text-4xl leading-tight font-extrabold tracking-wide drop-shadow-[0_6px_28px_rgba(0,0,0,0.65)] sm:text-5xl md:text-6xl">
        THE MAGIC OF CHRISTMAS IS HERE!
      </h1>

      {/* Decorative Divider */}
      <div className="my-6 flex items-center gap-3 text-[#F4C553]/80">
        <span className="h-px w-14 bg-gradient-to-r from-transparent to-[#F4C553]/70 sm:w-24" />
        <Sparkles className="h-5 w-5 text-[#FFE49E]" />
        <span className="h-px w-14 bg-gradient-to-l from-transparent to-[#F4C553]/70 sm:w-24" />
      </div>

      {/* Subtitle */}
      <p className="font-festive max-w-2xl text-lg leading-relaxed text-[#FDF8EF]/92 italic sm:text-2xl">
        One family. Fifteen hearts. Fifteen surprises. One magical Christmas.
      </p>

      {/* Primary Animated CTA Button */}
      <div className="mt-10 flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={onEnter}
          className="btn-christmas-gold font-display group relative inline-flex cursor-pointer items-center gap-3 rounded-full px-8 py-4 text-sm font-bold tracking-[0.14em] text-[#FFF7E2] uppercase sm:px-10 sm:py-5 sm:text-base"
        >
          <Gift className="h-5 w-5 text-[#FFE49E] transition-transform duration-300 group-hover:rotate-12" />
          <span>ENTER THE CHRISTMAS WORLD</span>
          <Sparkles className="h-5 w-5 text-[#FFE49E] transition-transform duration-300 group-hover:scale-125" />
        </button>

        {/* Live Family Progress Pill */}
        {stats && (
          <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#F4C553]/20 bg-[#081527]/75 px-4 py-1.5 text-xs text-slate-300 backdrop-blur-md">
            <span className="inline-block h-2 w-2 rounded-full bg-[#5ED3A4] shadow-[0_0_8px_#5ED3A4]" />
            <span>
              <strong className="text-[#FFE49E]">{stats.completed}</strong> of{' '}
              <strong className="text-[#FFE49E]">{stats.total}</strong> family draws revealed
            </span>
            <span className="text-slate-500">•</span>
            <span>5 Family Groups Protected</span>
          </div>
        )}
      </div>

      {/* Festive Family Rules Summary Card */}
      <div className="glass-winter mt-12 grid w-full max-w-2xl grid-cols-1 gap-3 rounded-2xl p-5 text-left sm:grid-cols-3 sm:gap-4">
        <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3.5">
          <p className="font-display text-xs font-bold tracking-wider text-[#F4C553]">01. SELECT</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Choose your name from our 15 family members. Each person draws once.
          </p>
        </div>
        <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3.5">
          <p className="font-display text-xs font-bold tracking-wider text-[#F4C553]">02. SPIN</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Watch the magical North Pole wheel glide past eligible family faces.
          </p>
        </div>
        <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3.5">
          <p className="font-display text-xs font-bold tracking-wider text-[#F4C553]">03. SECRET</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Keep your Christmas friend a secret and make their holiday unforgettable!
          </p>
        </div>
      </div>
    </section>
  );
}
