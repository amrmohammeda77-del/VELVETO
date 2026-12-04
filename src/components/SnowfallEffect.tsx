import { useEffect, useRef } from 'react';
import { useStore } from '../context/StoreContext';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
  swayOffset: number;
  swayFreq: number;
  crystal: boolean;
}

export function SnowfallEffect({ routeKey }: { routeKey: string }) {
  const { resolvedTheme } = useStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gustRef = useRef<number>(0);
  const spawnBurstRef = useRef<(() => void) | null>(null);
  const themeRef = useRef(resolvedTheme);
  themeRef.current = resolvedTheme;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const count = width < 640 ? 44 : 78;
    const makeFlake = (startAtTop: boolean): Snowflake => ({
      x: Math.random() * width,
      y: startAtTop ? -Math.random() * height * 0.45 : Math.random() * height,
      radius: 1.1 + Math.random() * 2.6,
      speedY: 0.45 + Math.random() * 1.15,
      speedX: (Math.random() - 0.5) * 0.45,
      opacity: 0.25 + Math.random() * 0.55,
      swayOffset: Math.random() * Math.PI * 2,
      swayFreq: 0.008 + Math.random() * 0.014,
      crystal: Math.random() > 0.72,
    });

    const flakes: Snowflake[] = Array.from({ length: count }, () => makeFlake(false));

    spawnBurstRef.current = () => {
      gustRef.current = 1;
      for (let i = 0; i < Math.min(24, Math.floor(flakes.length * 0.4)); i++) {
        flakes[i] = makeFlake(true);
        flakes[i].speedY = 1.2 + Math.random() * 1.8;
        flakes[i].opacity = Math.min(0.9, flakes[i].opacity + 0.2);
      }
    };

    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 1;
      if (gustRef.current > 0.01) {
        gustRef.current *= 0.975;
      } else {
        gustRef.current = 0;
      }

      ctx.clearRect(0, 0, width, height);
      const isDark = themeRef.current === 'dark';

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const sway = Math.sin(tick * f.swayFreq + f.swayOffset) * 0.42;
        const boost = 1 + gustRef.current * 1.45;
        f.y += f.speedY * boost;
        f.x += (f.speedX + sway + gustRef.current * 0.55) * boost;

        if (f.y > height + 8) {
          f.y = -8;
          f.x = Math.random() * width;
          f.speedY = 0.45 + Math.random() * 1.15;
        }
        if (f.x > width + 8) f.x = -8;
        if (f.x < -8) f.x = width + 8;

        const alpha = Math.min(1, f.opacity * (isDark ? 0.85 : 0.72));
        ctx.fillStyle = isDark
          ? `rgba(226, 238, 252, ${alpha})`
          : `rgba(118, 152, 192, ${alpha})`;

        if (f.crystal && f.radius > 2.2) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.strokeStyle = isDark
            ? `rgba(218, 234, 252, ${alpha * 0.85})`
            : `rgba(104, 140, 182, ${alpha * 0.75})`;
          ctx.lineWidth = 0.75;
          const r = f.radius * 1.35;
          ctx.beginPath();
          ctx.moveTo(-r, 0);
          ctx.lineTo(r, 0);
          ctx.moveTo(0, -r);
          ctx.lineTo(0, r);
          ctx.moveTo(-r * 0.7, -r * 0.7);
          ctx.lineTo(r * 0.7, r * 0.7);
          ctx.moveTo(r * 0.7, -r * 0.7);
          ctx.lineTo(-r * 0.7, r * 0.7);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      spawnBurstRef.current = null;
    };
  }, []);

  // Trigger subtle snowfall flurry burst whenever the route/page changes
  useEffect(() => {
    if (spawnBurstRef.current) {
      spawnBurstRef.current();
    }
  }, [routeKey]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-30 no-print"
    />
  );
}
