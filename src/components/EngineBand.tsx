import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { COPY, MEDIA } from '../data/copy';
import { prefersReducedMotion } from '../lib/motion';
import { createRisoStage, type RisoStageHandle } from '../lib/risoStage';

export function EngineBand() {
  const bandRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const words = COPY.band.title.split(' ');
  const mid = Math.ceil(words.length / 2);
  const line1 = words.slice(0, mid).join(' ');
  const line2 = words.slice(mid).join(' ');

  useEffect(() => {
    const band = bandRef.current;
    const canvas = canvasRef.current;
    if (!band || !canvas) return;

    let stage: RisoStageHandle | null = null;
    let started = false;

    const initStage = () => {
      if (started) return;
      started = true;
      try {
        stage = createRisoStage(canvas, {
          src: MEDIA.gallopClose,
          playbackRate: 0.8,
          focus: [0.5, 0.5],
          zoom: 1.02,
          contrast: 1.3,
          gamma: [1.1, 1.1, 1.1],
          gain: [1.08, 1.08, 1.08],
          map: {
            shadow: '#000000',
            mid: '#6d9610',
            high: '#C6FF2E',
            amount: 0.55,
          },
          style: 'riso',
          styleMix: 0.96,
          styleScale: window.innerWidth < 760 ? 5.5 : 8,
          tone: 1.7,
          detail: 0.08,
          red: '#FF3B2F',
          mis: [-9, 6],
          paper: 0.5,
          invert: 1,
          grain: 0.02,
          grainSize: 2.2,
          halation: 0,
          aberration: 0.001,
          vignette: 0.12,
          depth: 0.02,
          lens: 'none',
          pointerTarget: band,
        });
      } catch {
        // Silent fallback if WebGL unavailable
      }
    };

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          initStage();
          obs.disconnect();
        }
      },
      { rootMargin: '500px 0px' }
    );
    obs.observe(band);

    let tween: gsap.core.Tween | null = null;
    if (!prefersReducedMotion()) {
      tween = gsap.fromTo(
        band.querySelectorAll('.band-giant span'),
        { xPercent: (idx: number) => (idx ? 6 : -6) },
        {
          xPercent: (idx: number) => (idx ? -6 : 6),
          ease: 'none',
          scrollTrigger: {
            trigger: band,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }

    return () => {
      obs.disconnect();
      tween?.scrollTrigger?.kill();
      tween?.kill();
      stage?.destroy();
    };
  }, []);

  return (
    <section ref={bandRef} className="band" id="band" aria-label="The engine">
      <h2 className="band-giant" aria-hidden="true">
        <span>{line1}</span>
        <span>{line2}</span>
      </h2>
      <canvas ref={canvasRef} className="band-canvas" aria-hidden="true" />
      <div className="container band-copy">
        <p className="eyebrow dark" data-reveal>
          <span>{COPY.band.kicker}</span>
        </p>
        <p className="band-h sr-only">{COPY.band.title}</p>
        <p className="band-sub" data-reveal>
          {COPY.band.sub}
        </p>
        <ul className="band-stats" id="band-stats">
          {COPY.band.stats.map((stat) => (
            <li key={stat.label}>
              <b
                data-count={stat.n}
                data-decimals={stat.decimals ?? 0}
                data-suffix={stat.suffix}
              >
                0
              </b>
              <span>{stat.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
