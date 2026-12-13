import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ShieldCheck, Sparkles } from 'lucide-react';
import { FAMILY_MAP } from '../data/family';
import { audioEngine } from '../lib/audio';
import type { Participant } from '../types/santa';

interface SpinningWheelScreenProps {
  participant: Participant;
  previewPool: Participant[];
  onCommitSpin: () => Promise<{ recipient: Participant; eligiblePool: Participant[] }>;
  onSpinFinished: (recipient: Participant) => void;
  onBack: () => void;
}

interface ReelSlot {
  key: string;
  person: Participant;
  isWinnerSlot: boolean;
}

const CARD_GAP = 16;

function buildReelStrip(pool: Participant[], winner: Participant | null, landingIndex: number): ReelSlot[] {
  const safePool = pool.length > 0 ? pool : winner ? [winner] : [];
  if (safePool.length === 0) return [];

  const totalSlots = landingIndex + 10;
  const slots: ReelSlot[] = [];

  for (let i = 0; i < totalSlots; i++) {
    if (winner && i === landingIndex) {
      slots.push({
        key: `slot-${i}-${winner.id}`,
        person: winner,
        isWinnerSlot: true,
      });
    } else {
      let candidate = safePool[i % safePool.length];
      // Avoid placing the exact winner right next to the landing slot when multiple people are eligible
      if (winner && safePool.length > 1 && (i === landingIndex - 1 || i === landingIndex + 1) && candidate.id === winner.id) {
        candidate = safePool[(i + 1) % safePool.length];
      }
      slots.push({
        key: `slot-${i}-${candidate.id}`,
        person: candidate,
        isWinnerSlot: false,
      });
    }
  }

  return slots;
}

export function SpinningWheelScreen({
  participant,
  previewPool,
  onCommitSpin,
  onSpinFinished,
  onBack,
}: SpinningWheelScreenProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const [phase, setPhase] = useState<'ready' | 'spinning' | 'landed'>('ready');
  const [spinError, setSpinError] = useState<string | null>(null);
  const [winner, setWinner] = useState<Participant | null>(null);
  const [activePool, setActivePool] = useState<Participant[]>(previewPool);
  const [cardWidth, setCardWidth] = useState<number>(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 132 : 168,
  );

  const landingIndex = 36;

  useEffect(() => {
    const updateSize = () => {
      setCardWidth(window.innerWidth < 640 ? 132 : 168);
    };
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const slots = useMemo(
    () => buildReelStrip(activePool, winner, landingIndex),
    [activePool, winner],
  );

  const stride = cardWidth + CARD_GAP;

  const handleSpinClick = async () => {
    if (phase !== 'ready') return;
    setSpinError(null);

    try {
      audioEngine.playSpinStart();
      const result = await onCommitSpin();
      setActivePool(result.eligiblePool);
      setWinner(result.recipient);
      setPhase('spinning');

      // Wait a frame so DOM renders the updated strip with the exact pre-assigned winner at landingIndex
      window.requestAnimationFrame(() => {
        const viewport = viewportRef.current;
        const track = trackRef.current;
        if (!viewport || !track) {
          onSpinFinished(result.recipient);
          return;
        }

        const viewportWidth = viewport.clientWidth;
        const startOffset = viewportWidth / 2 - (2 * stride + cardWidth / 2);
        const targetOffset = viewportWidth / 2 - (landingIndex * stride + cardWidth / 2);
        const totalDistance = targetOffset - startOffset;
        const durationMs = 5400;
        const startTime = performance.now();
        let lastPassedSlot = 2;

        const animate = (now: number) => {
          const elapsed = now - startTime;
          const progress = Math.min(1, elapsed / durationMs);
          // Smooth quartic-out deceleration: fast start, dramatic slow finish
          const eased = 1 - Math.pow(1 - progress, 4);
          const currentX = startOffset + totalDistance * eased;

          track.style.transform = `translate3d(${currentX}px, 0, 0)`;

          // Synchronized wheel tick sound each time a portrait passes the center spotlight
          const centerTrackPos = viewportWidth / 2 - currentX;
          const currentSlot = Math.floor(centerTrackPos / stride);
          if (currentSlot !== lastPassedSlot && currentSlot >= 0) {
            lastPassedSlot = currentSlot;
            audioEngine.playWheelTick(progress);
          }

          if (progress < 1) {
            rafRef.current = window.requestAnimationFrame(animate);
          } else {
            track.style.transform = `translate3d(${targetOffset}px, 0, 0)`;
            setPhase('landed');
            audioEngine.playWheelStop();
            window.setTimeout(() => {
              onSpinFinished(result.recipient);
            }, 1250);
          }
        };

        track.style.transform = `translate3d(${startOffset}px, 0, 0)`;
        rafRef.current = window.requestAnimationFrame(animate);
      });
    } catch (err) {
      setSpinError(err instanceof Error ? err.message : 'Unable to start the spin.');
      setPhase('ready');
    }
  };

  const family = FAMILY_MAP[participant.familyId];

  return (
    <section className="relative z-20 mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-5xl flex-col items-center justify-center px-4 pt-2 pb-24 text-center sm:px-6">
      {/* Back button (only before spinning) */}
      {phase === 'ready' && (
        <div className="mb-3 flex w-full justify-start">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-[#0A182D]/75 px-3.5 py-1.5 text-xs font-medium text-slate-300 backdrop-blur-md transition hover:border-[#F4C553]/50 hover:text-[#FFE49E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Change Participant</span>
          </button>
        </div>
      )}

      {/* Participant Greeting */}
      <div className="inline-flex items-center gap-2.5 rounded-full border border-[#F4C553]/35 bg-[#0B1C34]/80 px-4 py-1.5 backdrop-blur-md">
        <img
          src={participant.photo}
          alt={participant.name}
          className="h-7 w-7 rounded-full border border-[#F4C553] object-cover"
        />
        <span className="text-xs font-semibold tracking-wider text-[#FFE49E] uppercase">
          {participant.name}&apos;s Turn • {family.name}
        </span>
      </div>

      {/* Main Heading */}
      <h1 className="font-display text-gold-gradient mt-4 text-3xl font-extrabold tracking-wide sm:text-5xl">
        FIND YOUR CHRISTMAS FRIEND!
      </h1>

      <p className="mt-2 max-w-xl text-xs text-slate-300 sm:text-sm">
        Showing only your <strong className="text-[#FFE49E]">{activePool.length}</strong> eligible family{' '}
        {activePool.length === 1 ? 'member' : 'members'} — excluding yourself, {family.name}, and previously claimed recipients.
      </p>

      {spinError && (
        <div className="mt-4 rounded-xl border border-rose-400/40 bg-rose-950/75 px-4 py-2.5 text-sm text-rose-100">
          {spinError}
        </div>
      )}

      {/* Ornate Horizontal Slot-Machine Spinning Wheel */}
      <div className="relative mt-8 w-full max-w-4xl">
        {/* Outer Golden Bezel */}
        <div className="relative overflow-hidden rounded-3xl border-2 border-[#F4C553]/70 bg-gradient-to-b from-[#1A0E16]/95 via-[#0E1D33]/95 to-[#1A0E16]/95 p-3 shadow-[0_24px_70px_rgba(0,0,0,0.75),0_0_45px_rgba(244,197,83,0.22)] sm:p-5">
          {/* Top & Bottom Marquee Lights */}
          <div className="mb-3 flex justify-around px-2">
            {Array.from({ length: 14 }).map((_, idx) => (
              <span
                key={idx}
                className={`h-2.5 w-2.5 rounded-full ${
                  idx % 2 === 0
                    ? 'animate-bulb-a bg-[#F4C553] text-[#F4C553]'
                    : 'animate-bulb-b bg-[#FF4D5E] text-[#FF4D5E]'
                }`}
              />
            ))}
          </div>

          {/* Center Golden Pointer (Top Triangle) */}
          <div className="pointer-events-none absolute top-7 left-1/2 z-30 -translate-x-1/2 sm:top-9">
            <div className="h-0 w-0 border-x-[13px] border-t-[18px] border-x-transparent border-t-[#F4C553] drop-shadow-[0_0_12px_rgba(244,197,83,0.9)]" />
          </div>

          {/* Center Golden Spotlight Frame */}
          <div
            className={`pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 transition-all duration-300 ${
              phase === 'landed'
                ? 'border-[#FFE49E] bg-[#F4C553]/15 shadow-[0_0_45px_rgba(244,197,83,0.75)]'
                : 'border-[#F4C553]/85 bg-[#F4C553]/[0.05] shadow-[0_0_24px_rgba(244,197,83,0.35)]'
            }`}
            style={{ width: `${cardWidth + 14}px`, height: '216px' }}
          />

          {/* Reel Viewport */}
          <div
            ref={viewportRef}
            className="relative h-56 w-full overflow-hidden rounded-2xl bg-[#071120]/95 shadow-inner"
          >
            {/* Left & Right Vignette Fade */}
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#071120] to-transparent sm:w-28" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#071120] to-transparent sm:w-28" />

            {/* Moving Horizontal Track */}
            <div
              ref={trackRef}
              className="flex h-full items-center will-change-transform"
              style={{
                gap: `${CARD_GAP}px`,
                transform:
                  phase === 'ready'
                    ? 'translate3d(24px, 0, 0)'
                    : undefined,
              }}
            >
              {slots.map((slot) => {
                const highlightWinner = phase === 'landed' && slot.isWinnerSlot;
                return (
                  <div
                    key={slot.key}
                    style={{ width: `${cardWidth}px`, minWidth: `${cardWidth}px` }}
                    className={`flex flex-col items-center justify-center rounded-2xl border px-3 py-4 transition-all duration-300 ${
                      highlightWinner
                        ? 'scale-105 border-[#FFE49E] bg-gradient-to-b from-[#2A4266] to-[#172844] shadow-[0_0_32px_rgba(244,197,83,0.7)]'
                        : 'border-[#F4C553]/25 bg-gradient-to-b from-[#122640]/95 to-[#0B172A]/95'
                    }`}
                  >
                    <div
                      className={`relative h-24 w-24 overflow-hidden rounded-full border-2 sm:h-28 sm:w-28 ${
                        highlightWinner
                          ? 'border-[#FFE49E] shadow-[0_0_24px_rgba(255,228,158,0.85)]'
                          : 'border-[#F4C553]/60'
                      }`}
                    >
                      <img
                        src={slot.person.photo}
                        alt={slot.person.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span className="font-display mt-3 truncate text-sm font-bold tracking-wider text-[#FDF8EF] sm:text-base">
                      {slot.person.name}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Marquee Lights */}
          <div className="mt-3 flex justify-around px-2">
            {Array.from({ length: 14 }).map((_, idx) => (
              <span
                key={idx}
                className={`h-2.5 w-2.5 rounded-full ${
                  idx % 2 === 0
                    ? 'animate-bulb-b bg-[#2EE59D] text-[#2EE59D]'
                    : 'animate-bulb-a bg-[#F4C553] text-[#F4C553]'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Spin Button & Status */}
      <div className="mt-8 flex flex-col items-center gap-3">
        <button
          type="button"
          disabled={phase !== 'ready'}
          onClick={() => void handleSpinClick()}
          className={`font-display inline-flex items-center gap-3 rounded-full px-8 py-4 text-sm font-bold tracking-[0.14em] uppercase transition sm:px-10 sm:py-5 sm:text-base ${
            phase === 'ready'
              ? 'btn-christmas-gold cursor-pointer text-[#FFF7E2]'
              : 'cursor-wait border border-[#F4C553]/40 bg-[#12243E]/85 text-[#FFE49E]'
          }`}
        >
          <Sparkles className={`h-5 w-5 ${phase === 'spinning' ? 'animate-spin' : ''}`} />
          <span>
            {phase === 'ready'
              ? 'SPIN FOR MY CHRISTMAS FRIEND!'
              : phase === 'spinning'
                ? 'SPINNING THE NORTH POLE WHEEL...'
                : 'MATCH FOUND! REVEALING...'}
          </span>
        </button>

        <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-[#5ED3A4]" />
          <span>Pre-validated family-safe matching • One spin per participant</span>
        </div>
      </div>
    </section>
  );
}
