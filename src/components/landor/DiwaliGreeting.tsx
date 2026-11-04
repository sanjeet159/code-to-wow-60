import { useEffect, useRef, useState } from "react";

/**
 * Diwali greeting overlay — shows once per visit when the site opens.
 * Automatically active only until 14 Nov 2026 (IST); after that it never renders.
 * Canvas-based fireworks + diyas, sized for both desktop and mobile.
 */

const DIWALI_END = new Date("2026-11-14T23:59:59+05:30").getTime();
const SESSION_KEY = "hc-diwali-shown-2026";

function isDiwaliPeriod(): boolean {
  return Date.now() <= DIWALI_END;
}

const COLORS = [
  "#FFD54A", // gold
  "#F59E0B", // amber
  "#FB7185", // rose
  "#E2E8F0", // white sparkle
  "#FFB300", // deep gold
];

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
};

type Rocket = {
  x: number;
  y: number;
  vy: number;
  color: string;
  targetY: number;
};

type Diya = {
  x: number;
  y: number;
  scale: number;
  speed: number;
  flicker: number;
  phase: number;
};

function drawDiya(ctx: CanvasRenderingContext2D, d: Diya, t: number) {
  const s = d.scale;
  const glow = 0.6 + 0.4 * Math.sin(t * 0.004 + d.phase);
  // flame
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale(s, s);
  const grad = ctx.createRadialGradient(0, -14, 0, 0, -14, 22);
  grad.addColorStop(0, `rgba(255,196,0,${0.55 * glow})`);
  grad.addColorStop(1, "rgba(255,196,0,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -14, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFC400";
  ctx.beginPath();
  ctx.ellipse(0, -13 + Math.sin(t * 0.006 + d.phase) * 1.2, 4.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFF3C4";
  ctx.beginPath();
  ctx.ellipse(0, -16, 2.2, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // diya body
  ctx.fillStyle = "#8A2A1B";
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.quadraticCurveTo(0, 12, 16, 0);
  ctx.lineTo(12, -1);
  ctx.quadraticCurveTo(0, 8, -12, -1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#B4552F";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, -1, 13, 3.4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function DiwaliOverlay({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef(0);
  const [leaving, setLeaving] = useState(false);

  // Auto-close after ~5.5s
  useEffect(() => {
    const t = window.setTimeout(() => setLeaving(true), 5500);
    return () => window.clearTimeout(t);
  }, []);

  // Fade-out exit
  useEffect(() => {
    if (!leaving) return;
    const t = window.setTimeout(onDone, 700);
    return () => window.clearTimeout(t);
  }, [leaving, onDone]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const isSmall = window.innerWidth < 640;
    const MAX_PARTICLES = isSmall ? 320 : 700;
    const ROCKET_EVERY = isSmall ? 750 : 480;

    const rockets: Rocket[] = [];
    const particles: Particle[] = [];
    const diyas: Diya[] = [];

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // Floating diyas across the bottom
    const diyaCount = isSmall ? 5 : 8;
    for (let i = 0; i < diyaCount; i++) {
      diyas.push({
        x: (w / (diyaCount + 1)) * (i + 1) + (Math.random() - 0.5) * 40,
        y: h - 46 - Math.random() * 26,
        scale: isSmall ? 1.2 : 1.6,
        speed: 0.2 + Math.random() * 0.4,
        flicker: Math.random() * Math.PI * 2,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const launch = () => {
      rockets.push({
        x: w * (0.15 + Math.random() * 0.7),
        y: h + 10,
        vy: -(h * 0.011 + Math.random() * h * 0.004),
        color: COLORS[Math.floor(Math.random() * COLORS.length)] ?? "#FFD54A",
        targetY: h * (0.16 + Math.random() * 0.3),
      });
    };

    const burst = (x: number, y: number, color: string) => {
      const count = isSmall ? 55 : 90;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.2;
        const speed = 2.2 + Math.random() * 3.6;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 42 + Math.random() * 28,
          color: Math.random() < 0.75 ? color : COLORS[Math.floor(Math.random() * COLORS.length)] ?? "#FFD54A",
          size: 1.4 + Math.random() * 2.2,
        });
      }
    };

    launch();
    launch();
    launch();
    window.setTimeout(launch, 500);

    let lastLaunch = 0;
    const start = performance.now();

    const frame = (now: number) => {
      const t = now - start;
      ctx.clearRect(0, 0, w, h);

      if (t - lastLaunch > ROCKET_EVERY) {
        launch();
        lastLaunch = t;
      }

      // rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        if (!r) continue;
        r.y += r.vy;
        r.vy *= 0.995;
        ctx.fillStyle = "rgba(255,214,110,0.9)";
        ctx.beginPath();
        ctx.arc(r.x, r.y, 1.6, 0, Math.PI * 2);
        ctx.fill();
        if (r.y <= r.targetY) {
          burst(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }

      // particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (!p) continue;
        p.life++;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.026; // gentle gravity
        p.vx *= 0.968;
        p.vy *= 0.968;
        const alpha = 1 - p.life / p.maxLife;
        if (alpha <= 0 || particles.length > MAX_PARTICLES) {
          particles.splice(i, 1);
          continue;
        }
        const twinkle = 0.75 + 0.25 * Math.sin(p.life * 0.5 + p.x);
        // soft glow halo
        ctx.globalAlpha = alpha * 0.25 * twinkle;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 2.6, 0, Math.PI * 2);
        ctx.fill();
        // bright core
        ctx.globalAlpha = alpha * twinkle;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // diyas
      diyas.forEach((d: Diya, i: number) => {
        d.x += Math.sin(t * 0.0012 + i) * d.speed * 0.4;
        drawDiya(ctx, d, t + i * 400);
      });

      rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden transition-opacity duration-700"
      style={{
        background:
          "radial-gradient(120% 90% at 50% 100%, rgba(56,18,8,0.92) 0%, rgba(20,8,4,0.96) 55%, rgba(10,5,2,0.97) 100%)",
        opacity: leaving ? 0 : 1,
      }}
      role="dialog"
      aria-label="Happy Diwali greeting"
      onClick={() => setLeaving(true)}
      onTouchStart={() => setLeaving(true)}
    >
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0" />

      <div
        className="relative z-10 flex flex-col items-center px-6 text-center transition-all duration-1000"
        style={{ opacity: leaving ? 0 : 1, transform: leaving ? "scale(0.96)" : "scale(1)" }}
      >
        <div className="flex items-center gap-3 text-[#FFD54A]">
          <span className="text-2xl sm:text-3xl">🪔</span>
          <p
            className="text-xs font-medium uppercase tracking-[0.35em] sm:text-sm"
            style={{ color: "#FFD54A" }}
          >
            Wishing you a bright festive season
          </p>
          <span className="text-2xl sm:text-3xl">🪔</span>
        </div>

        <h2
          className="mt-5 text-5xl font-semibold sm:text-7xl md:text-8xl"
          style={{
            background: "linear-gradient(120deg, #FFE082 0%, #FFD54A 40%, #FFB300 70%, #FFF3C4 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            textShadow: "none",
          }}
        >
          Happy Diwali
        </h2>

        <p className="mt-4 max-w-md text-sm leading-relaxed text-[#F5E6C8]/85 sm:text-base">
          May your home be filled with light, warmth and new beginnings —
          from the entire <span className="font-semibold" style={{ color: "#FFD54A" }}>Home Craft</span> family.
        </p>

        <button
          type="button"
          onClick={() => setLeaving(true)}
          className="mt-8 rounded-full px-7 py-3 text-sm font-semibold text-[#2A0F04] transition-transform hover:scale-105 active:scale-95"
          style={{
            background: "linear-gradient(120deg, #FFD54A, #FFB300)",
            boxShadow: "0 8px 30px rgba(255,180,0,0.35)",
          }}
        >
          Explore properties →
        </button>
      </div>

      <p className="absolute bottom-6 left-0 right-0 z-10 text-center text-[11px] tracking-wide text-[#F5E6C8]/50">
        Tap anywhere to continue
      </p>
    </div>
  );
}

export default function DiwaliGreeting() {
  const [show, setShow] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!isDiwaliPeriod()) {
      setChecked(true);
      return;
    }
    try {
      if (sessionStorage.getItem(SESSION_KEY)) {
        setChecked(true);
        return;
      }
    } catch {
      /* storage unavailable — still show */
    }
    setShow(true);
    setChecked(true);
  }, []);

  const handleDone = () => {
    setShow(false);
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  if (!checked || !show) return null;
  return <DiwaliOverlay onDone={handleDone} />;
}
