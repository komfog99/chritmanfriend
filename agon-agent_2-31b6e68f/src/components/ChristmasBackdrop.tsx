import { useEffect, useRef } from 'react';

interface Snowflake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftX: number;
  phase: number;
  opacity: number;
}

const BULB_COLORS = ['#FF4D5E', '#FFD166', '#2EE59D', '#4CC9F0', '#FF9F1C', '#F72585'];

const STARS = [
  { left: '6%', top: '12%', size: 2.5, delay: '0s' },
  { left: '15%', top: '20%', size: 2, delay: '0.7s' },
  { left: '24%', top: '10%', size: 3, delay: '1.3s' },
  { left: '36%', top: '16%', size: 2, delay: '0.4s' },
  { left: '47%', top: '11%', size: 3.5, delay: '1.9s' },
  { left: '58%', top: '18%', size: 2.2, delay: '0.9s' },
  { left: '69%', top: '12%', size: 3, delay: '2.1s' },
  { left: '81%', top: '17%', size: 2.4, delay: '0.5s' },
  { left: '91%', top: '13%', size: 3.2, delay: '1.5s' },
  { left: '12%', top: '34%', size: 2, delay: '2.4s' },
  { left: '88%', top: '31%', size: 2.5, delay: '1.1s' },
  { left: '74%', top: '26%', size: 2, delay: '2.7s' },
];

const PARTICLES = [
  { left: '10%', bottom: '12%', delay: '0s', size: 5 },
  { left: '22%', bottom: '18%', delay: '1.4s', size: 4 },
  { left: '35%', bottom: '8%', delay: '2.8s', size: 6 },
  { left: '52%', bottom: '14%', delay: '0.9s', size: 4.5 },
  { left: '68%', bottom: '10%', delay: '3.2s', size: 5.5 },
  { left: '82%', bottom: '16%', delay: '2.1s', size: 4 },
  { left: '92%', bottom: '11%', delay: '4.0s', size: 5 },
];

export function ChristmasBackdrop({ showTrees = true }: { showTrees?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const flakeCount = width < 640 ? 55 : 105;
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.1 + Math.random() * 2.8,
      speedY: 0.45 + Math.random() * 1.15,
      driftX: 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.28 + Math.random() * 0.62,
    }));

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let tick = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 0.012;

      for (const f of flakes) {
        if (!prefersReduced) {
          f.y += f.speedY;
          f.x += Math.sin(tick + f.phase) * f.driftX;
          if (f.y > height + 8) {
            f.y = -8;
            f.x = Math.random() * width;
          }
          if (f.x > width + 8) f.x = -8;
          if (f.x < -8) f.x = width + 8;
        }

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(253, 248, 239, ${f.opacity})`;
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const bulbs = Array.from({ length: 22 }, (_, i) => ({
    x: 24 + i * 64,
    y: 28 + Math.sin(i * 0.65) * 14,
    color: BULB_COLORS[i % BULB_COLORS.length],
    even: i % 2 === 0,
  }));

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none" aria-hidden="true">
      {/* Midnight winter-night sky gradient + warm lantern glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 55% at 50% 15%, rgba(28, 61, 94, 0.58) 0%, rgba(10, 23, 41, 0.94) 55%, #050b16 100%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle 420px at 50% 42%, rgba(244, 197, 83, 0.11) 0%, transparent 72%)',
        }}
      />

      {/* Twinkling stars */}
      {STARS.map((star, idx) => (
        <span
          key={idx}
          className="animate-twinkle absolute rounded-full bg-[#FFF4D1]"
          style={{
            left: star.left,
            top: star.top,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animationDelay: star.delay,
            boxShadow: '0 0 8px rgba(255, 228, 158, 0.85)',
          }}
        />
      ))}

      {/* Top Christmas Pine Vines, Garland & Glowing Multicoloured Bulbs */}
      <svg
        className="absolute top-0 left-0 h-20 w-full sm:h-24"
        viewBox="0 0 1400 100"
        preserveAspectRatio="none"
      >
        {/* Garland pine vine waves */}
        <path
          d="M0,12 Q175,46 350,18 T700,22 T1050,18 T1400,14"
          fill="none"
          stroke="#134E3A"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M0,10 Q175,42 350,14 T700,18 T1050,14 T1400,10"
          fill="none"
          stroke="#1F7552"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray="10 12"
        />
        {/* Holly berry clusters along garland */}
        {[175, 525, 875, 1225].map((cx) => (
          <g key={cx}>
            <circle cx={cx - 5} cy="30" r="4" fill="#DC2626" />
            <circle cx={cx + 5} cy="30" r="4" fill="#EF4444" />
            <circle cx={cx} cy="24" r="4" fill="#B91C1C" />
          </g>
        ))}
        {/* Wire for Christmas lights */}
        <path
          d="M0,18 Q175,54 350,24 T700,28 T1050,24 T1400,20"
          fill="none"
          stroke="rgba(244, 197, 83, 0.45)"
          strokeWidth="1.6"
        />
        {/* Glowing multicoloured Christmas bulbs */}
        {bulbs.map((b, idx) => (
          <g
            key={idx}
            className={b.even ? 'animate-bulb-a' : 'animate-bulb-b'}
            style={{ color: b.color, transformOrigin: `${b.x}px ${b.y}px` }}
          >
            <rect x={b.x - 2.5} y={b.y - 4} width="5" height="5" rx="1" fill="#C48C24" />
            <ellipse cx={b.x} cy={b.y + 6} rx="5.5" ry="7.5" fill={b.color} />
            <ellipse cx={b.x - 1.5} cy={b.y + 4} rx="1.6" ry="2.5" fill="#FFFFFF" opacity="0.65" />
          </g>
        ))}
      </svg>

      {/* Running Reindeers Silhouette Layer (top band) */}
      <div className="animate-reindeer absolute top-14 left-0 w-56 opacity-75 sm:top-16 sm:w-64">
        <svg viewBox="0 0 260 64" className="h-auto w-full drop-shadow-[0_0_12px_rgba(244,197,83,0.45)]">
          {[0, 88, 176].map((offset, idx) => (
            <g key={offset} transform={`translate(${offset}, ${idx === 1 ? 4 : 0})`}>
              {/* Graceful leaping reindeer facing left */}
              <path
                d="M44,34 C34,32 24,34 18,40 L10,50 M22,40 L18,54 M44,36 L52,50 M40,38 L44,54"
                stroke="#F4C553"
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />
              <ellipse cx="34" cy="34" rx="14" ry="7.5" fill="#F4C553" opacity="0.92" />
              <path d="M22,30 L15,18 L8,20 L14,26" fill="#F4C553" />
              <path
                d="M15,18 L12,9 M14,13 L8,11 M16,16 L20,8"
                stroke="#FFE49E"
                strokeWidth="1.8"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="8" cy="20" r="2.2" fill="#FF4D5E" />
            </g>
          ))}
        </svg>
      </div>

      {/* Santa's Sleigh & Reindeer Team Travelling Across the Night Sky */}
      <div className="animate-sleigh absolute top-24 left-0 w-72 sm:top-28 sm:w-96">
        <svg viewBox="0 0 380 86" className="h-auto w-full drop-shadow-[0_0_16px_rgba(244,197,83,0.55)]">
          {/* Golden stardust trail */}
          <path
            d="M4,54 Q45,62 90,50"
            stroke="#F4C553"
            strokeWidth="2.2"
            strokeDasharray="4 6"
            fill="none"
            opacity="0.7"
          />
          <circle cx="24" cy="52" r="2.2" fill="#FFE49E" />
          <circle cx="52" cy="58" r="1.8" fill="#FFF4D1" />
          {/* Santa's Sleigh */}
          <g transform="translate(76, 18)">
            <path d="M8,44 Q46,50 86,42 Q94,38 96,30" stroke="#F4C553" strokeWidth="3.2" fill="none" strokeLinecap="round" />
            <path d="M18,44 L22,34 M68,43 L64,34" stroke="#F4C553" strokeWidth="2.5" />
            <path d="M14,20 C16,36 28,38 74,36 C82,36 86,28 84,22 L66,24 C58,18 32,16 14,20 Z" fill="#C82333" stroke="#F4C553" strokeWidth="1.8" />
            {/* Gift sack */}
            <circle cx="32" cy="18" r="11" fill="#8C5A32" />
            <rect x="26" y="10" width="9" height="9" rx="1.5" fill="#258760" />
            {/* Santa silhouette */}
            <circle cx="56" cy="17" r="7.5" fill="#DC2626" />
            <circle cx="57" cy="10" r="4.5" fill="#FDF8F0" />
            <path d="M53,8 Q58,0 64,6 Z" fill="#DC2626" />
            <circle cx="65" cy="6" r="2" fill="#FDF8F0" />
          </g>
          {/* Reins */}
          <path d="M158,36 Q210,32 268,36 Q305,36 338,34" stroke="#FFE49E" strokeWidth="1.2" fill="none" opacity="0.75" />
          {/* Lead & Team Reindeers pulling right */}
          {[220, 286].map((rx, idx) => (
            <g key={rx} transform={`translate(${rx}, ${idx === 1 ? 18 : 22})`}>
              <ellipse cx="26" cy="24" rx="13" ry="6.8" fill="#E8B857" />
              <path d="M36,20 L43,10 L50,12 L43,17" fill="#E8B857" />
              <path d="M43,10 L46,2 M44,6 L50,4 M41,9 L38,2" stroke="#FFE49E" strokeWidth="1.6" fill="none" strokeLinecap="round" />
              <path d="M16,28 L10,40 M22,29 L20,42 M33,28 L40,40 M36,27 L46,36" stroke="#E8B857" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              {idx === 1 && <circle cx="50" cy="12" r="2.6" fill="#FF3B4E" />}
            </g>
          ))}
        </svg>
      </div>

      {/* Floating Magical Golden Particles */}
      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className="animate-sparkle absolute rounded-full bg-[#FFE49E]"
          style={{
            left: p.left,
            bottom: p.bottom,
            width: `${p.size}px`,
            height: `${p.size}px`,
            animationDelay: p.delay,
            boxShadow: '0 0 12px rgba(244, 197, 83, 0.9)',
          }}
        />
      ))}

      {/* Bottom Decorated Christmas Trees & Snow Hills */}
      {showTrees && (
        <div className="absolute right-0 bottom-0 left-0 h-44 sm:h-56">
          <svg
            viewBox="0 0 1440 240"
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            {/* Snow-covered winter hills */}
            <path
              d="M0,195 Q280,145 580,188 T1140,178 T1440,192 L1440,240 L0,240 Z"
              fill="#0E2238"
              opacity="0.92"
            />
            <path
              d="M0,212 Q360,178 720,208 T1440,198 L1440,240 L0,240 Z"
              fill="#17324F"
              opacity="0.88"
            />
            <path
              d="M0,226 Q420,202 860,224 T1440,218 L1440,240 L0,240 Z"
              fill="rgba(253, 248, 239, 0.14)"
            />

            {/* Left Decorated Christmas Tree */}
            <g transform="translate(46, 36)">
              <rect x="46" y="156" width="16" height="32" rx="3" fill="#4E311F" />
              <polygon points="54,20 12,92 96,92" fill="#14533C" />
              <polygon points="54,54 4,132 104,132" fill="#104431" />
              <polygon points="54,88 -4,166 112,166" fill="#0B3626" />
              {/* Star topper */}
              <polygon
                points="54,2 58,13 70,13 60,20 64,31 54,24 44,31 48,20 38,13 50,13"
                fill="#F4C553"
              />
              {/* Ornaments */}
              <circle cx="42" cy="72" r="4.5" fill="#E03142" />
              <circle cx="67" cy="82" r="4" fill="#F4C553" />
              <circle cx="32" cy="116" r="4.5" fill="#4CC9F0" />
              <circle cx="58" cy="112" r="4.5" fill="#E03142" />
              <circle cx="78" cy="122" r="4" fill="#F4C553" />
              <circle cx="24" cy="152" r="4.5" fill="#F4C553" />
              <circle cx="54" cy="148" r="5" fill="#E03142" />
              <circle cx="84" cy="154" r="4.5" fill="#2EE59D" />
            </g>

            {/* Secondary Smaller Left Pine */}
            <g transform="translate(158, 92) scale(0.72)">
              <rect x="46" y="156" width="16" height="28" rx="3" fill="#4E311F" />
              <polygon points="54,24 12,98 96,98" fill="#1B664A" />
              <polygon points="54,66 2,146 106,146" fill="#124B36" />
              <circle cx="44" cy="86" r="4.5" fill="#F4C553" />
              <circle cx="66" cy="118" r="4.5" fill="#E03142" />
              <circle cx="36" cy="130" r="4" fill="#4CC9F0" />
            </g>

            {/* Right Decorated Christmas Tree */}
            <g transform="translate(1284, 30)">
              <rect x="46" y="156" width="16" height="34" rx="3" fill="#4E311F" />
              <polygon points="54,20 12,92 96,92" fill="#14533C" />
              <polygon points="54,54 4,132 104,132" fill="#104431" />
              <polygon points="54,88 -4,166 112,166" fill="#0B3626" />
              <polygon
                points="54,2 58,13 70,13 60,20 64,31 54,24 44,31 48,20 38,13 50,13"
                fill="#F4C553"
              />
              <circle cx="44" cy="70" r="4.5" fill="#F4C553" />
              <circle cx="68" cy="82" r="4.5" fill="#E03142" />
              <circle cx="34" cy="114" r="4.5" fill="#2EE59D" />
              <circle cx="62" cy="114" r="4.5" fill="#4CC9F0" />
              <circle cx="80" cy="126" r="4" fill="#F4C553" />
              <circle cx="28" cy="150" r="4.5" fill="#E03142" />
              <circle cx="56" cy="148" r="5" fill="#F4C553" />
              <circle cx="84" cy="152" r="4.5" fill="#E03142" />
            </g>

            {/* Secondary Smaller Right Pine */}
            <g transform="translate(1192, 98) scale(0.68)">
              <rect x="46" y="156" width="16" height="28" rx="3" fill="#4E311F" />
              <polygon points="54,24 12,98 96,98" fill="#1B664A" />
              <polygon points="54,66 2,146 106,146" fill="#124B36" />
              <circle cx="50" cy="84" r="4.5" fill="#E03142" />
              <circle cx="38" cy="124" r="4.5" fill="#F4C553" />
              <circle cx="70" cy="126" r="4" fill="#2EE59D" />
            </g>
          </svg>
        </div>
      )}

      {/* Animated Falling Snow Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
