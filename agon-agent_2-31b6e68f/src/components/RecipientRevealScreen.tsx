import { useEffect, useRef } from 'react';
import { EyeOff, Gift, Sparkles } from 'lucide-react';
import { FAMILY_MAP } from '../data/family';
import { audioEngine } from '../lib/audio';
import type { Participant } from '../types/santa';

interface RecipientRevealScreenProps {
  giver: Participant;
  recipient: Participant;
  onKeepSecret: () => void;
}

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  decay: number;
  kind: 'spark' | 'confetti';
  rotation: number;
  vRot: number;
}

const CELEBRATION_COLORS = ['#F4C553', '#FFE49E', '#E03142', '#2EE59D', '#FDF8EF', '#FF9F1C'];

export function RecipientRevealScreen({
  giver,
  recipient,
  onKeepSecret,
}: RecipientRevealScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    audioEngine.playReveal();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const particles: FireworkParticle[] = [];

    const spawnFirework = (cx: number, cy: number) => {
      const count = 46;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
        const speed = 1.8 + Math.random() * 4.8;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: CELEBRATION_COLORS[i % CELEBRATION_COLORS.length],
          size: 2.2 + Math.random() * 2.6,
          alpha: 1,
          decay: 0.012 + Math.random() * 0.01,
          kind: 'spark',
          rotation: 0,
          vRot: 0,
        });
      }
    };

    const spawnConfetti = (count: number) => {
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: -15 - Math.random() * 120,
          vx: (Math.random() - 0.5) * 2.2,
          vy: 1.5 + Math.random() * 2.6,
          color: CELEBRATION_COLORS[Math.floor(Math.random() * CELEBRATION_COLORS.length)],
          size: 6 + Math.random() * 6,
          alpha: 0.95,
          decay: 0.0028,
          kind: 'confetti',
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.16,
        });
      }
    };

    // Initial celebratory bursts
    spawnFirework(width * 0.25, height * 0.28);
    spawnFirework(width * 0.75, height * 0.26);
    spawnFirework(width * 0.5, height * 0.2);
    spawnConfetti(75);

    const burstInterval = window.setInterval(() => {
      spawnFirework(
        width * (0.18 + Math.random() * 0.64),
        height * (0.16 + Math.random() * 0.32),
      );
      spawnConfetti(18);
    }, 1500);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.kind === 'spark') {
          p.vy += 0.045;
          p.vx *= 0.985;
        } else {
          p.rotation += p.vRot;
          p.x += Math.sin(p.y * 0.025) * 0.45;
        }
        p.alpha -= p.decay;

        if (p.alpha <= 0 || p.y > height + 30) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;

        if (p.kind === 'spark') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    render();

    return () => {
      window.clearInterval(burstInterval);
      window.removeEventListener('resize', handleResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const recipientFamily = FAMILY_MAP[recipient.familyId];

  return (
    <section className="relative z-20 mx-auto flex min-h-[calc(100vh-7rem)] w-full max-w-3xl flex-col items-center justify-center px-4 pt-2 pb-24 text-center sm:px-6">
      {/* Golden Fireworks & Christmas Confetti Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-10 h-full w-full"
        aria-hidden="true"
      />

      <div className="glass-winter relative z-20 w-full rounded-3xl border-2 border-[#F4C553]/60 px-6 py-8 shadow-[0_24px_80px_rgba(0,0,0,0.75),0_0_60px_rgba(244,197,83,0.28)] sm:px-10 sm:py-10">
        {/* Privacy Pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-[#F4C553]/35 bg-[#09172A]/85 px-4 py-1 text-[11px] font-semibold tracking-[0.2em] text-[#FFE49E] uppercase">
          <Sparkles className="h-3.5 w-3.5 text-[#F4C553]" />
          <span>For {giver.name}&apos;s Eyes Only</span>
          <Sparkles className="h-3.5 w-3.5 text-[#F4C553]" />
        </div>

        {/* Dramatic Headings */}
        <p className="font-display mt-5 text-sm font-bold tracking-[0.25em] text-[#F4C553] uppercase sm:text-base">
          THE MAGIC HAS CHOSEN!
        </p>

        <p className="font-festive mt-2 text-lg text-slate-200 italic sm:text-xl">
          YOUR SECRET CHRISTMAS FRIEND IS...
        </p>

        {/* Glowing Recipient Photograph Frame */}
        <div className="relative mx-auto my-7 flex h-48 w-48 items-center justify-center sm:h-56 sm:w-56">
          <div className="animate-halo-spin absolute inset-0 rounded-full border-2 border-dashed border-[#F4C553]/80 shadow-[0_0_45px_rgba(244,197,83,0.55)]" />
          <div className="absolute inset-2 rounded-full bg-gradient-to-tr from-[#F4C553]/45 via-[#E03142]/30 to-[#FFE49E]/55 blur-md" />
          <div className="relative h-40 w-40 overflow-hidden rounded-full border-4 border-[#FFE49E] bg-[#091628] shadow-[0_0_45px_rgba(244,197,83,0.75)] sm:h-48 sm:w-48">
            <img
              src={recipient.photo}
              alt={recipient.name}
              className="h-full w-full object-cover"
            />
          </div>
          <span className="absolute -bottom-2 inline-flex items-center gap-1 rounded-full border border-[#F4C553]/70 bg-[#9B1624] px-3 py-1 text-xs font-bold tracking-wider text-[#FFF7E2] shadow-lg">
            <Gift className="h-3.5 w-3.5 text-[#FFE49E]" />
            <span>{recipientFamily.name}</span>
          </span>
        </div>

        {/* Assigned Name Announcement */}
        <h1 className="font-display text-gold-gradient text-3xl leading-tight font-extrabold tracking-wide uppercase sm:text-4xl">
          YOUR SECRET CHRISTMAS FRIEND IS {recipient.name.toUpperCase()}!
        </h1>

        {/* Mission Message */}
        <p className="font-festive mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#FDF8EF]/92 italic sm:text-lg">
          Your mission is to make their Christmas unforgettable. Choose wisely, keep the secret, and spread some happiness!
        </p>

        {/* Keep It Secret CTA */}
        <div className="mt-8 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onKeepSecret}
            className="btn-christmas-gold font-display inline-flex cursor-pointer items-center gap-2.5 rounded-full px-9 py-4 text-sm font-bold tracking-[0.16em] text-[#FFF7E2] uppercase sm:text-base"
          >
            <EyeOff className="h-5 w-5 text-[#FFE49E]" />
            <span>KEEP IT SECRET</span>
          </button>
          <p className="text-xs text-slate-400">
            Clicking above clears this reveal from the screen so the next family member can take their turn.
          </p>
        </div>
      </div>
    </section>
  );
}
