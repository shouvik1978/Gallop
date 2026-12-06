import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { BRAND, COPY, LINKS, MEDIA } from '../data/copy';
import { prefersReducedMotion, splitWordsForIntro } from '../lib/motion';
import {
  createPointerTracker,
  createRisoStage,
  type RisoStageHandle,
} from '../lib/risoStage';

const HORSE_BOUNDS = {
  x0: 0.095,
  x1: 0.85,
  y0: 0.125,
  y1: 0.926,
  cx: 0.47,
};

export function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const giantRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const reticleRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const rulerStripRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);

  const [rulerStartMeters, setRulerStartMeters] = useState(12480);
  const [hud, setHud] = useState(() => ({
    paceSec: 252,
    hr: 162,
    cadence: 184,
    dist: 12.48,
    spark: Array.from({ length: 48 }, (_, i) => 160 + Math.sin(i / 3) * 4),
    tick: 0,
  }));

  // Precompute speed lines once so they stay stable across re-renders
  const speedLines = useMemo(
    () =>
      Array.from({ length: 18 }, (_, idx) => {
        const seed = (idx * 73 + 19) % 100;
        const w = 90 + ((seed * 3.2) % 320);
        const top = 12 + ((idx * 37 + 11) % 62);
        const dur = 0.9 + ((idx * 19) % 18) * 0.1;
        const delay = -(((idx * 29) % 30) * 0.1);
        const isAccent = idx % 2 === 0;
        const height = idx % 3 === 0 ? 2 : 1;
        const opacity = 0.14 + ((idx * 13) % 28) * 0.01;
        return { w, top, dur, delay, isAccent, height, opacity };
      }),
    []
  );

  // Format HUD values
  const paceStr = `${Math.floor(hud.paceSec / 60)}:${String(Math.round(hud.paceSec % 60)).padStart(2, '0')}`;
  const hrRounded = Math.round(hud.hr);
  const zone = hrRounded < 130 ? 1 : hrRounded < 150 ? 2 : hrRounded < 165 ? 3 : hrRounded < 178 ? 4 : 5;
  const sparkPath = hud.spark
    .map((val, i) => {
      const x = (i / (hud.spark.length - 1)) * 200;
      const y = 36 - ((val - 140) / (184 - 140)) * 36;
      return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const strideText = `STRIDE ${(6.1 + Math.sin(hud.tick / 3) * 0.3).toFixed(1)} M / ${(2.38 + Math.sin(hud.tick / 4) * 0.06).toFixed(2)} HZ`;

  // Live HUD telemetry ticker (pauses when tab hidden or reduced motion)
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setHud((prev) => {
        const nextTick = prev.tick + 1;
        const paceSec =
          prev.paceSec +
          (252 + Math.sin(nextTick / 5) * 5 - prev.paceSec) * 0.4 +
          (Math.random() - 0.5) * 2;
        const hr =
          prev.hr +
          (163 + Math.sin(nextTick / 7) * 5 - prev.hr) * 0.35 +
          (Math.random() - 0.5) * 2;
        const cadence =
          prev.cadence +
          (184 + Math.sin(nextTick / 4) * 2 - prev.cadence) * 0.4 +
          (Math.random() - 0.5) * 1.2;
        const dist = prev.dist + (1000 / paceSec / 1000) * 0.52;
        const spark = [...prev.spark.slice(1), hr];
        return { paceSec, hr, cadence, dist, spark, tick: nextTick };
      });
    }, 520);
    return () => window.clearInterval(id);
  }, []);

  // Ruler iteration counter
  useEffect(() => {
    const strip = rulerStripRef.current;
    if (!strip || prefersReducedMotion()) return;
    const onIter = () => setRulerStartMeters((m) => m + 10);
    strip.addEventListener('animationiteration', onIter);
    return () => strip.removeEventListener('animationiteration', onIter);
  }, []);

  // Hero stage composition, WebGL riso shader, intro & pointer parallax
  useEffect(() => {
    const hero = heroRef.current;
    const canvas = canvasRef.current;
    const poster = posterRef.current;
    const giant = giantRef.current;
    const copy = copyRef.current;
    const reticle = reticleRef.current;
    const ruler = rulerRef.current;
    if (!hero || !canvas || !poster || !giant || !copy || !reticle || !ruler) return;

    let stage: RisoStageHandle | null = null;
    let layout = { zoom: 0.8, fx: 0.47, fy: 0.3 };

    const compose = () => {
      const W = hero.clientWidth;
      const mobile = W < 720;
      const topInset = mobile ? 58 : 76;
      const hudPad = mobile ? 78 : 18;
      const copyH = copy.offsetHeight;
      const spanX = HORSE_BOUNDS.x1 - HORSE_BOUNDS.x0;
      const spanY = HORSE_BOUNDS.y1 - HORSE_BOUNDS.y0;
      const targetWidthRatio = mobile ? 0.96 : 0.74;

      let groundY: number;
      let ceilingY: number;

      if (mobile) {
        const subjectH = (targetWidthRatio * W) / ((spanX * 1920) / (spanY * 1080));
        groundY = topInset + hudPad + 26 + subjectH;
        hero.style.paddingTop = `${groundY + 46}px`;
        ceilingY = groundY - subjectH;
      } else {
        hero.style.paddingTop = '';
        groundY = Math.max(hero.clientHeight * 0.45, hero.clientHeight - copyH - 44);
        ceilingY = topInset + hudPad + 14;
      }

      const H = hero.clientHeight || 1;
      const ar = W / H;
      const vr = 16 / 9;
      const sx = ar > vr ? 1 : ar / vr;
      const sy = ar > vr ? vr / ar : 1;
      const availH = Math.max(120, groundY - ceilingY);
      const zoomY = (availH * sy) / (spanY * H);
      const zoomX = (targetWidthRatio * sx) / spanX;
      const zoom = Math.min(zoomY, zoomX);
      const fx = HORSE_BOUNDS.cx + (mobile ? 0 : -0.012);
      const fy = 1 - HORSE_BOUNDS.y1 - (1 - groundY / H - 0.5) * (sy / zoom);

      layout = { zoom, fx, fy };

      stage?.set({
        focus: [fx, fy],
        zoom,
        styleScale: mobile ? 4.2 : W > 1700 ? 7.5 : 6.4,
        lensRadius: (availH / H) * (mobile ? 0.34 : 0.26),
        lensFloor: Math.max(0, 1 - (groundY + 10) / H),
      });

      const posterW = W / (sx / zoom);
      const posterH = H / (sy / zoom);
      const posX = fx - 0.5 * (sx / zoom);
      const posY = fy + 0.5 * (sy / zoom);
      poster.style.backgroundSize = `${posterW}px ${posterH}px`;
      poster.style.backgroundPosition = `${-posX * posterW}px ${-(1 - posY) * posterH}px`;

      const mapX = (nx: number) => (((nx - fx) * zoom) / sx + 0.5) * W;
      const mapY = (ny: number) => (1 - (((1 - ny - fy) * zoom) / sy + 0.5)) * H;

      const rx0 = mapX(HORSE_BOUNDS.x0 - 0.01);
      const rx1 = mapX(HORSE_BOUNDS.x1 + 0.01);
      const ry0 = mapY(HORSE_BOUNDS.y0 - 0.02);
      const ry1 = mapY(HORSE_BOUNDS.y1 + 0.012);
      Object.assign(reticle.style, {
        left: `${rx0}px`,
        top: `${ry0}px`,
        width: `${rx1 - rx0}px`,
        height: `${ry1 - ry0}px`,
      });

      const groundLineY = mapY(HORSE_BOUNDS.y1);
      ruler.style.top = `${groundLineY + 5}px`;

      const giantTargetW = Math.min(W * (mobile ? 0.98 : 0.84), 2400);
      giant.style.fontSize = '100px';
      const measuredW =
        Array.from(giant.children).reduce(
          (sum, child) => sum + child.getBoundingClientRect().width,
          0
        ) || 300;
      giant.style.fontSize = `${(100 * giantTargetW) / measuredW}px`;
      const giantH = giant.offsetHeight;
      const centerY = (ry0 + ry1) / 2 - (mobile ? 6 : 10);
      giant.style.top = `${centerY - giantH / 2}px`;
      hero.style.setProperty('--ground', `${groundLineY}px`);
    };

    compose();
    document.fonts.ready.then(() => compose());

    try {
      stage = createRisoStage(canvas, {
        src: MEDIA.gallopWide,
        poster: MEDIA.posterWide,
        playbackRate: 0.9,
        crossfade: true,
        focus: [layout.fx, layout.fy],
        zoom: layout.zoom,
        contrast: 1.3,
        saturation: 1,
        gamma: [1.12, 1.12, 1.12],
        gain: [1.08, 1.08, 1.08],
        map: {
          shadow: '#000000',
          mid: '#6d9610',
          high: '#C6FF2E',
          amount: 0.55,
        },
        style: 'riso',
        styleMix: 0.96,
        styleScale: hero.clientWidth < 720 ? 4.2 : 6.4,
        tone: 1.12,
        detail: 0.28,
        red: '#FF3B2F',
        mis: [8, -5],
        paper: 0.5,
        grain: 0.02,
        grainSize: 2.2,
        halation: 0.3,
        halationColor: '#c6ff2e',
        aberration: 0.0012,
        vignette: 0.22,
        depth: 0.016,
        lens: 'invert',
        lensRadius: 0.15,
        lensSoft: 0.02,
        lensAlways: true,
        pointerTarget: hero,
        onReady: () => {
          gsap.to(poster, { opacity: 0, duration: 0.5, delay: 0.1, ease: 'power1.out' });
        },
      });
      compose();
    } catch {
      // Poster fallback remains visible if WebGL fails
    }

    const resizeObs = new ResizeObserver(() => compose());
    resizeObs.observe(hero);
    resizeObs.observe(copy);
    const onOrient = () => setTimeout(compose, 250);
    window.addEventListener('orientationchange', onOrient);

    // Pointer parallax on giant wordmark & reticle
    const tracker = createPointerTracker(hero);
    const gx = gsap.quickTo(giant, 'x', { duration: 0.9, ease: 'power3.out' });
    const gy = gsap.quickTo(giant, 'y', { duration: 0.9, ease: 'power3.out' });
    const rx = gsap.quickTo(reticle, 'x', { duration: 1.2, ease: 'power3.out' });
    const ry = gsap.quickTo(reticle, 'y', { duration: 1.2, ease: 'power3.out' });

    let prev = performance.now();
    const tickParallax = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      tracker.update(dt);
      if (!prefersReducedMotion()) {
        gx(-tracker.nx * 26);
        gy(tracker.ny * 10);
        rx(tracker.nx * 8);
        ry(-tracker.ny * 5);
      }
    };
    gsap.ticker.add(tickParallax);

    // Hero intro sequence
    const giantLetters = gsap.utils.toArray<HTMLElement>('.giant .gl i');
    const hudEls = ['.frame', '.reticle', '.ruler', '.hud'];
    const headlineWords = headlineRef.current ? splitWordsForIntro(headlineRef.current) : [];

    if (prefersReducedMotion()) {
      gsap.set(hudEls, { opacity: 1 });
      gsap.set(giantLetters, { clearProps: 'all' });
      gsap.set(['[data-intro]', ...headlineWords], { clearProps: 'all' });
    } else {
      gsap.set(giantLetters, { yPercent: 105 });
      gsap.set('.speed', { opacity: 0 });
      gsap.to(giantLetters, {
        yPercent: 0,
        duration: 1.1,
        ease: 'power4.out',
        stagger: 0.07,
        delay: 0.2,
      });
      gsap.to('.speed', { opacity: 1, duration: 1.2, delay: 0.6 });
      gsap.to('.frame', { opacity: 1, duration: 0.9, delay: 0.9 });
      gsap.to('.hud', { opacity: 1, duration: 0.9, delay: 1.1 });
      gsap.to(['.reticle', '.ruler'], { opacity: 1, duration: 0.9, delay: 1.3 });

      gsap.set('[data-intro]', { opacity: 0, y: 14 });
      gsap.set(headlineWords, { yPercent: 110, opacity: 0 });
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .to('[data-intro="nav"]', { opacity: 1, y: 0, duration: 0.9 }, 0.1)
        .to('[data-intro="eyebrow"]', { opacity: 1, y: 0, duration: 0.8 }, 0.3)
        .to(headlineWords, { yPercent: 0, opacity: 1, duration: 1, stagger: 0.07 }, 0.45)
        .to('[data-intro="sub"]', { opacity: 1, y: 0, duration: 0.9 }, 1.05)
        .to('[data-intro="cta"]', { opacity: 1, y: 0, duration: 0.8, stagger: 0.1 }, 1.3)
        .to('[data-intro="proof"]', { opacity: 1, y: 0, duration: 0.9 }, 1.6);
    }

    return () => {
      stage?.destroy();
      tracker.destroy();
      resizeObs.disconnect();
      window.removeEventListener('orientationchange', onOrient);
      gsap.ticker.remove(tickParallax);
    };
  }, []);

  return (
    <section ref={heroRef} className="hero" id="hero" aria-label="Gallop">
      <div className="giant-wrap" aria-hidden="true">
        <div ref={giantRef} className="giant">
          {BRAND.name.split('').map((ch, idx) => (
            <span key={idx} className="gl">
              <i>{ch}</i>
            </span>
          ))}
        </div>
      </div>

      <div className="speed" aria-hidden="true">
        {speedLines.map((line, idx) => (
          <i
            key={idx}
            style={{
              top: `${line.top.toFixed(1)}%`,
              width: `${line.w.toFixed(0)}px`,
              height: `${line.height}px`,
              animationDuration: `${line.dur.toFixed(2)}s`,
              animationDelay: `${line.delay.toFixed(2)}s`,
              background: line.isAccent ? 'var(--accent)' : 'var(--bone)',
              opacity: Number(line.opacity.toFixed(2)),
            }}
          />
        ))}
      </div>

      {/* Eager preload of the hero poster so LCP fires immediately while WebGL initializes */}
      <img
        src={MEDIA.posterWide}
        alt=""
        width={1920}
        height={1080}
        fetchPriority="high"
        className="sr-only"
      />
      <div
        ref={posterRef}
        className="hero-poster"
        aria-hidden="true"
        style={{ backgroundImage: `url(${MEDIA.posterWide})` }}
      />
      <canvas ref={canvasRef} className="stage" aria-hidden="true" />
      <div className="hero-scrim" aria-hidden="true" />

      <div className="frame" aria-hidden="true">
        <i className="c tl" />
        <i className="c tr" />
        <i className="c bl" />
        <i className="c br" />
      </div>

      <div ref={reticleRef} className="reticle" aria-hidden="true">
        <i className="c tl" />
        <i className="c tr" />
        <i className="c bl" />
        <i className="c br" />
        <span className="r-label">
          <b>{COPY.hero.reticle}</b>
          <em>{COPY.hero.reticleSub}</em>
        </span>
        <span className="r-val" id="r-stride">
          {strideText}
        </span>
      </div>

      <div ref={rulerRef} className="ruler" aria-hidden="true">
        <div ref={rulerStripRef} className="ruler-strip">
          {Array.from({ length: 20 }, (_, i) => (
            <span
              key={i}
              data-l={((rulerStartMeters + i * 10) / 1000).toFixed(2)}
            />
          ))}
        </div>
      </div>

      <aside className="hud" aria-hidden="true">
        <div className="hud-title">
          <i className="rec" />
          <span>{COPY.hero.hud.title}</span>
        </div>
        <dl className="hud-grid">
          <div>
            <dt>{COPY.hero.hud.pace}</dt>
            <dd id="h-pace">{paceStr}</dd>
          </div>
          <div className="hr">
            <dt>{COPY.hero.hud.hr}</dt>
            <dd id="h-hr">{hrRounded}</dd>
          </div>
          <div>
            <dt>{COPY.hero.hud.cadence}</dt>
            <dd id="h-cad">{Math.round(hud.cadence)}</dd>
          </div>
          <div>
            <dt>{COPY.hero.hud.dist}</dt>
            <dd id="h-dist">{hud.dist.toFixed(2)}</dd>
          </div>
        </dl>
        <svg
          className="hud-spark"
          viewBox="0 0 200 36"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            id="h-spark"
            d={sparkPath}
            fill="none"
            stroke="var(--red)"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="hud-zone">
          <span>{COPY.hero.hud.zone}</span>
          <b id="h-zone">{`Z${zone}`}</b>
          <i id="h-bars">
            {[1, 2, 3, 4, 5].map((bar) => (
              <b key={bar} className={bar <= zone ? 'on' : undefined} />
            ))}
          </i>
        </div>
      </aside>

      <ul className="proof" data-intro="proof" id="hero-proof">
        {COPY.hero.proof.map((item) => (
          <li key={item.label}>
            <b data-count={item.n} data-decimals={item.decimals ?? 0}>
              0
            </b>
            <span>{item.label}</span>
          </li>
        ))}
      </ul>

      <div ref={copyRef} className="hero-copy container">
        <div className="hero-left">
          <span className="chip" data-intro="eyebrow">
            <i className="dot" />
            <span>{COPY.hero.eyebrow}</span>
          </span>
          <h1 ref={headlineRef} data-hero-headline>
            {COPY.hero.headlineParts.map((part, idx) =>
              part.accent ? <em key={idx}>{part.text}</em> : <span key={idx}>{part.text}</span>
            )}
          </h1>
        </div>
        <div className="hero-right">
          <p data-intro="sub">{COPY.hero.sub}</p>
          <div className="btns" data-intro="cta">
            <a className="btn" href={LINKS.primary}>
              <span>{COPY.hero.cta1}</span>
              <i className="arr" aria-hidden="true">
                &rarr;
              </i>
            </a>
            <a className="btn ghost" href={LINKS.secondary}>
              <span>{COPY.hero.cta2}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
