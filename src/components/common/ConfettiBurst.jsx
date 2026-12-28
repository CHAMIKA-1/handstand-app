import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const CONFETTI_EVENT = 'app-confetti-burst';
const DURATION_MS = 2500;

/**
 * Fires a lightweight pure-canvas confetti burst anywhere in the app.
 */
export function triggerConfettiBurst(detail = {}) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CONFETTI_EVENT, { detail }));
  }
}

function resolveThemePalette(customColors) {
  if (Array.isArray(customColors) && customColors.length > 0) {
    return customColors;
  }
  let primary = '#39FF14';
  let secondary = '#06B6D4';
  if (typeof window !== 'undefined' && document.documentElement) {
    const cs = window.getComputedStyle(document.documentElement);
    primary = cs.getPropertyValue('--accent-primary')?.trim() || primary;
    secondary = cs.getPropertyValue('--accent-secondary')?.trim() || secondary;
  }
  return [primary, secondary, '#F59E0B', '#EC4899', '#A855F7', '#FACC15', '#F8FAFC'];
}

function createParticles(width, height, colors) {
  const count = 90;
  const particles = [];
  for (let i = 0; i < count; i += 1) {
    const fromLeft = i % 2 === 0;
    const originX = fromLeft ? width * 0.22 : width * 0.78;
    const originY = height * 0.28 + (Math.random() - 0.5) * 40;
    const angle = fromLeft
      ? -Math.PI / 2 + (Math.random() * 0.9 - 0.15)
      : -Math.PI / 2 - (Math.random() * 0.9 - 0.15);
    const speed = 5.5 + Math.random() * 8.5;

    particles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 2.5,
      vy: Math.sin(angle) * speed - Math.random() * 2,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 5,
      color: colors[i % colors.length],
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.24,
      shape: i % 5 === 0 ? 'circle' : 'rect',
    });
  }
  return particles;
}

export function ConfettiBurst() {
  const [burstKey, setBurstKey] = useState(0);
  const [palette, setPalette] = useState(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handler = (ev) => {
      setPalette(resolveThemePalette(ev?.detail?.colors));
      setBurstKey((k) => k + 1);
    };
    window.addEventListener(CONFETTI_EVENT, handler);
    return () => window.removeEventListener(CONFETTI_EVENT, handler);
  }, []);

  useEffect(() => {
    if (!burstKey || typeof window === 'undefined') return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = palette || resolveThemePalette();
    const particles = createParticles(W, H, colors);
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const elapsed = now - startTime;
      if (elapsed >= DURATION_MS) {
        ctx.clearRect(0, 0, W, H);
        setBurstKey(0);
        return;
      }

      ctx.clearRect(0, 0, W, H);
      const fade = elapsed > DURATION_MS - 650 ? Math.max(0, (DURATION_MS - elapsed) / 650) : 1;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.vy += 0.24; // gravity
        p.vx *= 0.992; // air drag
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;

        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, W, H);
    };
  }, [burstKey, palette]);

  if (!burstKey) return null;

  const overlay = (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[10000] w-screen h-screen"
    />
  );

  if (typeof document !== 'undefined') {
    return createPortal(overlay, document.body);
  }
  return overlay;
}
