import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { COPY } from '../data/copy';
import { prefersReducedMotion } from '../lib/motion';

const ZONE_COLORS = [
  'rgba(242,239,230,.14)',
  'rgba(242,239,230,.28)',
  '#C6FF2E',
  'rgba(198,255,46,.45)',
  '#FF3B2F',
];

const WEEK_KM = [0, 8, 6, 7, 0, 22, 5];

export function AppShowcase() {
  const phonesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const phones = phonesRef.current;
    if (!phones || prefersReducedMotion()) return;

    const tweenA = gsap.fromTo(
      phones.querySelector('.ph-a'),
      { y: 40 },
      {
        y: -40,
        ease: 'none',
        scrollTrigger: {
          trigger: phones,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.6,
        },
      }
    );

    const tweenB = gsap.fromTo(
      phones.querySelector('.ph-b'),
      { y: -10, rotation: -9 },
      {
        y: 50,
        rotation: -4,
        ease: 'none',
        scrollTrigger: {
          trigger: phones,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.6,
        },
      }
    );

    return () => {
      tweenA.scrollTrigger?.kill();
      tweenA.kill();
      tweenB.scrollTrigger?.kill();
      tweenB.kill();
    };
  }, []);

  const leftFeatures = COPY.app.features.slice(0, 2);
  const rightFeatures = COPY.app.features.slice(2);
  const phone = COPY.app.phone;

  return (
    <section className="sec app" id="app" aria-labelledby="app-h">
      <div className="container">
        <header className="sec-head" data-reveal>
          <p className="eyebrow">
            <b>{COPY.app.index}</b>
            <span>{COPY.app.eyebrow}</span>
          </p>
          <h2 id="app-h">
            {COPY.app.titleParts.map((part, i) =>
              part.accent ? <em key={i}>{part.text}</em> : <span key={i}>{part.text}</span>
            )}
          </h2>
          <p className="lede">{COPY.app.sub}</p>
        </header>

        <div className="app-grid">
          <ul className="feats left" id="feats-l">
            {leftFeatures.map((feat, idx) => (
              <li
                key={feat.title}
                data-reveal
                data-reveal-delay={(idx * 0.08).toFixed(2)}
              >
                <b>{feat.title}</b>
                <p>{feat.text}</p>
              </li>
            ))}
          </ul>

          <div
            ref={phonesRef}
            className="phones"
            id="phones"
            role="img"
            aria-label="Gallop app: today's tempo run screen and the week view"
          >
            {/* Secondary phone: Weekly schedule */}
            <div className="ph ph-b">
              <svg viewBox="0 0 300 620" className="ph-svg" aria-hidden="true">
                <defs>
                  <linearGradient id="pbody-b" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#1c1c1c" />
                    <stop offset="1" stopColor="#0c0c0c" />
                  </linearGradient>
                </defs>
                <rect
                  x="2"
                  y="2"
                  width="296"
                  height="616"
                  rx="46"
                  fill="url(#pbody-b)"
                  stroke="#303030"
                  strokeWidth="2"
                />
                <rect x="14" y="14" width="272" height="592" rx="34" fill="#0a0a0a" />
                <rect x="112" y="24" width="76" height="22" rx="11" fill="#000" />
                <text x="30" y="84" className="ps-mono lime">
                  {phone.week}
                </text>
                {phone.week2.map((label, idx) => {
                  const y = 100 + idx * 62;
                  const isToday = idx === 1;
                  const km = WEEK_KM[idx];
                  const barW = (km / 22) * 150;
                  return (
                    <g key={label}>
                      <rect
                        x="26"
                        y={y}
                        width="248"
                        height="52"
                        rx="12"
                        fill={isToday ? 'rgba(198,255,46,.12)' : '#121212'}
                        stroke={isToday ? '#C6FF2E' : '#222'}
                      />
                      <text
                        x="40"
                        y={y + 31}
                        className="ps-sm2"
                        fill={isToday ? '#C6FF2E' : undefined}
                      >
                        {label}
                      </text>
                      {km ? (
                        <rect
                          x="116"
                          y={y + 21}
                          width={barW}
                          height="10"
                          rx="5"
                          fill={idx === 5 ? '#FF3B2F' : '#C6FF2E'}
                          opacity={isToday ? 1 : 0.55}
                        />
                      ) : (
                        <text x="116" y={y + 31} className="ps-mono" opacity="0.35">
                          REST
                        </text>
                      )}
                    </g>
                  );
                })}
                <rect x="110" y="592" width="80" height="4" rx="2" fill="#F2EFE6" opacity="0.5" />
              </svg>
            </div>

            {/* Primary phone: Today's run */}
            <div className="ph ph-a">
              <svg viewBox="0 0 300 620" className="ph-svg" aria-hidden="true">
                <defs>
                  <clipPath id="scr">
                    <rect x="14" y="14" width="272" height="592" rx="34" />
                  </clipPath>
                  <linearGradient id="pbody-a" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#1c1c1c" />
                    <stop offset="1" stopColor="#0c0c0c" />
                  </linearGradient>
                </defs>
                <rect
                  x="2"
                  y="2"
                  width="296"
                  height="616"
                  rx="46"
                  fill="url(#pbody-a)"
                  stroke="#303030"
                  strokeWidth="2"
                />
                <rect x="-1" y="128" width="4" height="38" rx="2" fill="#262626" />
                <rect x="297" y="150" width="4" height="64" rx="2" fill="#262626" />
                <g clipPath="url(#scr)">
                  <rect x="14" y="14" width="272" height="592" fill="#0a0a0a" />
                  <circle cx="270" cy="60" r="160" fill="#C6FF2E" opacity="0.05" />
                  <rect x="112" y="24" width="76" height="22" rx="11" fill="#000" />
                  <text x="38" y="41" className="ps-mono">
                    9:41
                  </text>
                  <text x="262" y="41" className="ps-mono" textAnchor="end">
                    LTE
                  </text>
                  <text x="30" y="84" className="ps-mono lime">
                    {phone.day}
                  </text>
                  <text x="270" y="84" className="ps-mono" textAnchor="end" opacity="0.6">
                    {phone.week}
                  </text>
                  <text x="28" y="146" className="ps-big">
                    {phone.session.toUpperCase()}
                  </text>
                  <text x="30" y="170" className="ps-sm">
                    {phone.detail}
                  </text>
                  <rect
                    x="30"
                    y="182"
                    width="142"
                    height="24"
                    rx="12"
                    fill="none"
                    stroke="#C6FF2E"
                    strokeWidth="1.2"
                  />
                  <text x="101" y="198" textAnchor="middle" className="ps-mono lime">
                    {phone.target}
                  </text>

                  {phone.zones.map((z, idx) => (
                    <g key={z}>
                      <rect
                        x={30 + idx * 50}
                        y="226"
                        width="46"
                        height="8"
                        rx="4"
                        fill={ZONE_COLORS[idx]}
                      />
                      <text
                        x={53 + idx * 50}
                        y="252"
                        textAnchor="middle"
                        className={`ps-mono${idx === 2 ? ' hi' : ''}`}
                      >
                        {z}
                      </text>
                    </g>
                  ))}

                  <rect
                    x="26"
                    y="268"
                    width="248"
                    height="150"
                    rx="14"
                    fill="#121212"
                    stroke="#232323"
                  />
                  <g stroke="#262626" strokeWidth="1">
                    <path d="M38 298H262M38 328H262M38 358H262M38 388H262" />
                  </g>
                  <path
                    className="ps-pace"
                    d="M38 372 C60 360 70 340 92 346 S128 372 150 352 S190 318 214 330 S246 340 262 322"
                    fill="none"
                    stroke="#F2EFE6"
                    strokeWidth="2"
                    opacity="0.85"
                  />
                  <path
                    className="ps-hr"
                    d="M38 392 C60 376 80 382 100 360 S140 326 164 336 S204 300 226 306 S250 296 262 290"
                    fill="none"
                    stroke="#FF3B2F"
                    strokeWidth="2.5"
                  />
                  <path
                    className="ps-flow"
                    d="M38 392 C60 376 80 382 100 360 S140 326 164 336 S204 300 226 306 S250 296 262 290"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="2.5"
                    strokeDasharray="6 120"
                    strokeLinecap="round"
                  />
                  <circle className="ps-pulse" cx="262" cy="290" r="4" fill="#FF3B2F" />
                  <text x="38" y="285" className="ps-mono" opacity="0.6">
                    PACE
                  </text>
                  <text x="86" y="285" className="ps-mono" fill="#FF3B2F">
                    HR
                  </text>

                  <rect
                    x="26"
                    y="432"
                    width="248"
                    height="84"
                    rx="14"
                    fill="#121212"
                    stroke="#232323"
                  />
                  <circle cx="52" cy="462" r="14" fill="#C6FF2E" />
                  <text x="52" y="467" textAnchor="middle" className="ps-big2">
                    I
                  </text>
                  <text x="76" y="458" className="ps-mono lime">
                    {phone.note[0]}
                  </text>
                  <text x="76" y="476" className="ps-sm2">
                    {phone.note[1]}
                  </text>
                  <text x="76" y="492" className="ps-sm2">
                    {phone.note[2]}
                  </text>

                  <rect x="30" y="530" width="240" height="48" rx="24" fill="#C6FF2E" />
                  <path d="M108 546 L108 562 L122 554 Z" fill="#070707" />
                  <text x="196" y="560" textAnchor="middle" className="ps-btn">
                    {phone.start}
                  </text>
                  <rect x="110" y="592" width="80" height="4" rx="2" fill="#F2EFE6" opacity="0.5" />
                </g>
              </svg>
            </div>
          </div>

          <ul className="feats right" id="feats-r">
            {rightFeatures.map((feat, idx) => (
              <li
                key={feat.title}
                data-reveal
                data-reveal-delay={((idx + 2) * 0.08).toFixed(2)}
              >
                <b>{feat.title}</b>
                <p>{feat.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
