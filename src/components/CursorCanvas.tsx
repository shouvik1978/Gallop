import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/motion';

export function CursorCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = prefersReducedMotion();
    document.documentElement.classList.add('has-cursor');

    let dpr = 1;
    let width = 0;
    let height = 0;

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const trail: { x: number; y: number; t: number }[] = [];
    let cx = -100;
    let cy = -100;
    let tx = -100;
    let ty = -100;
    let active = false;
    let hover = 0;
    let targetHover = 0;
    let running = false;
    let rafId = 0;
    const TRAIL_MS = 260;

    const draw = (now: number) => {
      const lerp = reduced ? 1 : 0.35;
      cx += (tx - cx) * lerp;
      cy += (ty - cy) * lerp;
      hover += (targetHover - hover) * 0.2;

      if (
        active &&
        (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2 || trail.length) &&
        (!trail.length ||
          Math.hypot(trail[trail.length - 1].x - cx, trail[trail.length - 1].y - cy) > 1.5)
      ) {
        trail.push({ x: cx, y: cy, t: now });
      }
      while (trail.length && now - trail[0].t > TRAIL_MS) {
        trail.shift();
      }

      ctx.clearRect(0, 0, width, height);
      if (!active) {
        running = false;
        return;
      }

      if (!reduced) {
        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1];
          const curr = trail[i];
          const life = 1 - (now - curr.t) / TRAIL_MS;
          if (life <= 0) continue;
          ctx.strokeStyle = `rgba(198,255,46,${(life * 0.8).toFixed(3)})`;
          ctx.lineWidth = 1 + life * 7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
      }

      const radius = 5 + hover * 5;
      ctx.fillStyle = '#C6FF2E';
      ctx.strokeStyle = '#070707';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      rafId = requestAnimationFrame(draw);
    };

    const start = () => {
      if (!running) {
        running = true;
        rafId = requestAnimationFrame(draw);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      tx = e.clientX;
      ty = e.clientY;
      if (!active) {
        active = true;
        cx = tx;
        cy = ty;
      }
      const el = e.target as HTMLElement | null;
      targetHover = el && el.closest('a, button, input, [role="switch"], .bar, label') ? 1 : 0;
      start();
    };

    const onLeave = () => {
      active = false;
      trail.length = 0;
      ctx.clearRect(0, 0, width, height);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);

    return () => {
      document.documentElement.classList.remove('has-cursor');
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="cursor" aria-hidden="true" />;
}
