import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { COPY } from '../data/copy';
import { prefersReducedMotion } from '../lib/motion';
import {
  DEFAULT_PLAN_INPUT,
  DISTANCES,
  MAX_WEEKS,
  formatPlanSummary,
  generatePlan,
  type DistanceId,
  type PhaseId,
  type PlanInput,
  type PlanWeek,
} from '../lib/planEngine';
import { TrialForm } from './TrialForm';

const PHASE_ORDER: PhaseId[] = ['base', 'build', 'peak', 'taper', 'race'];

function AnimatedStatValue({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLElement>(null);
  const currentRef = useRef(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      el.textContent = Math.round(value).toLocaleString('en-US') + suffix;
      currentRef.current = value;
      return;
    }
    const proxy = { v: currentRef.current };
    gsap.to(proxy, {
      v: value,
      duration: 0.7,
      ease: 'power2.out',
      overwrite: true,
      onUpdate: () => {
        if (el) {
          el.textContent = Math.round(proxy.v).toLocaleString('en-US') + suffix;
        }
      },
      onComplete: () => {
        currentRef.current = value;
      },
    });
  }, [value, suffix]);

  return (
    <b ref={ref}>
      {Math.round(value).toLocaleString('en-US')}
      {suffix}
    </b>
  );
}

export function PlanBuilder() {
  const [input, setInput] = useState<PlanInput>(DEFAULT_PLAN_INPUT);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [chartWidth, setChartWidth] = useState(720);
  const [animateTrigger, setAnimateTrigger] = useState(0);

  const chartRef = useRef<HTMLDivElement>(null);
  const distGroupRef = useRef<HTMLDivElement>(null);
  const daysGroupRef = useRef<HTMLDivElement>(null);

  const currentSpec = useMemo(
    () => DISTANCES.find((d) => d.id === input.dist) ?? DISTANCES[2],
    [input.dist]
  );

  const plan = useMemo(() => generatePlan(input), [input]);
  const summary = useMemo(() => formatPlanSummary(input), [input]);

  // Index of peak non-race week (default highlighted week)
  const peakWeekIdx = useMemo(
    () =>
      plan.weeks.reduce(
        (best, w, idx, arr) => (w.phase !== 'race' && w.km > arr[best].km ? idx : best),
        0
      ),
    [plan.weeks]
  );

  const activeIdx = hoveredIdx !== null && hoveredIdx < plan.weeks.length ? hoveredIdx : peakWeekIdx;
  const activeWeek: PlanWeek = plan.weeks[activeIdx] ?? plan.weeks[0];

  const showSafetyFlag =
    plan.spec.km >= 21 && plan.longest < plan.spec.km * 0.5;

  const flagMessage = COPY.plan.flag
    .replace('{long}', String(plan.longest))
    .replace('{race}', String(Math.round(plan.spec.km)));

  // Observe chart width for responsive SVG coordinate system
  useEffect(() => {
    const el = chartRef.current;
    if (!el) return;
    setChartWidth(Math.max(280, el.clientWidth));
    const ro = new ResizeObserver(() => {
      const next = Math.max(280, el.clientWidth);
      setChartWidth((prev) => (Math.abs(next - prev) > 2 ? next : prev));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Animate bars on first scroll into view
  useEffect(() => {
    const el = chartRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setAnimateTrigger((n) => n + 1);
          io.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // GSAP bar rise animation when triggered
  useEffect(() => {
    if (animateTrigger === 0 || prefersReducedMotion() || !chartRef.current) return;
    const svgH = chartWidth < 520 ? 270 : 340;
    const baseLine = svgH - 56;
    const bars = chartRef.current.querySelectorAll('.bar-r, .bar-race');
    const flag = chartRef.current.querySelector('.flag');
    gsap.from(bars, {
      attr: { height: 0, y: baseLine },
      duration: 0.7,
      ease: 'power3.out',
      stagger: { each: 0.018, from: 'start' },
    });
    if (flag) {
      gsap.from(flag, { opacity: 0, y: -10, duration: 0.5, delay: 0.5 });
    }
  }, [animateTrigger, chartWidth]);

  // Chart geometry
  const svgHeight = chartWidth < 520 ? 270 : 340;
  const pad = { l: chartWidth < 520 ? 30 : 38, r: 6, t: 22, b: 56 };
  const plotW = chartWidth - pad.l - pad.r;
  const plotH = svgHeight - pad.t - pad.b;
  const numWeeks = plan.weeks.length;
  const gap = numWeeks > 18 ? 3 : 5;
  const barW = (plotW - gap * (numWeeks - 1)) / numWeeks;
  const maxKm = Math.max(...plan.weeks.map((w) => w.km));
  const step = maxKm > 100 ? 40 : maxKm > 60 ? 20 : 10;
  const yMax = Math.ceil((maxKm * 1.04) / step) * step;
  const yPos = (val: number) => pad.t + plotH - (val / yMax) * plotH;
  const tickEvery = barW < 14 ? 4 : barW < 22 ? 2 : 1;

  const yTicks: number[] = [];
  for (let v = 0; v <= yMax; v += step) yTicks.push(v);

  // Phase strip segments
  const phaseSegments: { phase: PhaseId; x: number; w: number }[] = [];
  let idx = 0;
  while (idx < numWeeks) {
    let end = idx;
    while (end + 1 < numWeeks && plan.weeks[end + 1].phase === plan.weeks[idx].phase) {
      end++;
    }
    const xStart = pad.l + idx * (barW + gap);
    const xEnd = pad.l + end * (barW + gap) + barW;
    phaseSegments.push({ phase: plan.weeks[idx].phase, x: xStart, w: xEnd - xStart });
    idx = end + 1;
  }

  const lastWeek = plan.weeks[numWeeks - 1];
  const flagX = pad.l + (numWeeks - 1) * (barW + gap) + barW / 2;
  const flagY = yPos(lastWeek.km) - 4;

  const selectDist = (distId: DistanceId, shouldAnimate = true) => {
    const spec = DISTANCES.find((d) => d.id === distId) ?? DISTANCES[2];
    setInput((prev) => ({
      ...prev,
      dist: distId,
      weeks: spec.defaultWeeks,
    }));
    setHoveredIdx(null);
    if (shouldAnimate) setAnimateTrigger((n) => n + 1);
  };

  const selectDays = (days: number, shouldAnimate = true) => {
    setInput((prev) => ({ ...prev, days }));
    if (shouldAnimate) setAnimateTrigger((n) => n + 1);
  };

  const handleRadioKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    container: HTMLDivElement | null
  ) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key) || !container) {
      return;
    }
    const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('button'));
    const cur = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    const nextBtn = buttons[(cur + dir + buttons.length) % buttons.length];
    nextBtn.focus();
    nextBtn.click();
    e.preventDefault();
  };

  const weeksPct =
    ((input.weeks - currentSpec.minWeeks) / Math.max(1, MAX_WEEKS - currentSpec.minWeeks)) * 100;
  const kmPct = ((input.km - 10) / (120 - 10)) * 100;

  // Active week detail breakdown
  const detailItems: string[] = [];
  if (activeWeek.phase === 'race') {
    detailItems.push(`${Math.round(plan.spec.km)} km race day`);
  } else {
    detailItems.push(`${activeWeek.easy} easy`);
    if (activeWeek.quality) {
      detailItems.push(`${activeWeek.quality} ${activeWeek.quality > 1 ? 'quality' : 'tempo'}`);
    }
    detailItems.push(`1 long (${activeWeek.long} km)`);
  }

  return (
    <section className="sec plan" id="plan" aria-labelledby="plan-h">
      <div className="container">
        <header className="sec-head" data-reveal>
          <p className="eyebrow">
            <b>{COPY.plan.index}</b>
            <span>{COPY.plan.eyebrow}</span>
          </p>
          <h2 id="plan-h">
            {COPY.plan.titleParts.map((part, i) =>
              part.accent ? <em key={i}>{part.text}</em> : <span key={i}>{part.text}</span>
            )}
          </h2>
          <p className="lede">{COPY.plan.sub}</p>
        </header>

        <div className="plan-grid">
          <form
            className="plan-controls"
            id="plan-form"
            data-reveal
            onSubmit={(e) => e.preventDefault()}
            aria-label="Plan builder"
          >
            <fieldset className="ctl">
              <legend>{COPY.plan.distanceLabel}</legend>
              <div
                ref={distGroupRef}
                className="seg"
                id="seg-dist"
                role="radiogroup"
                aria-label={COPY.plan.distanceLabel}
                onKeyDown={(e) => handleRadioKeyDown(e, distGroupRef.current)}
              >
                {DISTANCES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    role="radio"
                    aria-checked={input.dist === d.id}
                    onClick={() => selectDist(d.id, true)}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="ctl">
              <label htmlFor="in-weeks">
                <span>{COPY.plan.weeksLabel}</span>
                <output id="out-weeks" htmlFor="in-weeks">
                  {input.weeks} {COPY.plan.weeksUnit}
                </output>
              </label>
              <input
                type="range"
                id="in-weeks"
                min={currentSpec.minWeeks}
                max={MAX_WEEKS}
                step={1}
                value={input.weeks}
                style={{ '--p': `${weeksPct}%` } as React.CSSProperties}
                onChange={(e) => setInput((prev) => ({ ...prev, weeks: Number(e.target.value) }))}
                onPointerUp={() => setAnimateTrigger((n) => n + 1)}
              />
            </div>

            <fieldset className="ctl">
              <legend>{COPY.plan.daysLabel}</legend>
              <div
                ref={daysGroupRef}
                className="seg"
                id="seg-days"
                role="radiogroup"
                aria-label={COPY.plan.daysLabel}
                onKeyDown={(e) => handleRadioKeyDown(e, daysGroupRef.current)}
              >
                {[3, 4, 5, 6].map((dayCount) => (
                  <button
                    key={dayCount}
                    type="button"
                    role="radio"
                    aria-checked={input.days === dayCount}
                    onClick={() => selectDays(dayCount, true)}
                  >
                    {dayCount}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="ctl">
              <label htmlFor="in-km">
                <span>{COPY.plan.kmLabel}</span>
                <output id="out-km" htmlFor="in-km">
                  {input.km} {COPY.plan.kmUnit}
                </output>
              </label>
              <input
                type="range"
                id="in-km"
                min={10}
                max={120}
                step={5}
                value={input.km}
                style={{ '--p': `${kmPct}%` } as React.CSSProperties}
                onChange={(e) => setInput((prev) => ({ ...prev, km: Number(e.target.value) }))}
                onPointerUp={() => setAnimateTrigger((n) => n + 1)}
              />
            </div>
          </form>

          <div className="plan-out" data-reveal data-reveal-delay="0.1">
            <ul className="pstats" id="pstats">
              <li>
                <span className="l">{COPY.plan.stats.peak}</span>
                <AnimatedStatValue value={plan.peak} suffix=" km" />
              </li>
              <li>
                <span className="l">{COPY.plan.stats.long}</span>
                <AnimatedStatValue value={plan.longest} suffix=" km" />
              </li>
              <li>
                <span className="l">{COPY.plan.stats.total}</span>
                <AnimatedStatValue value={plan.total} suffix=" km" />
              </li>
              <li>
                <span className="l">{COPY.plan.stats.runs}</span>
                <AnimatedStatValue value={plan.runs} suffix="" />
              </li>
            </ul>

            <p className="plan-flag" id="plan-flag" role="status" hidden={!showSafetyFlag}>
              {showSafetyFlag ? flagMessage : ''}
            </p>

            <div className="chart-wrap">
              <div className="chart-head">
                <h3>{COPY.plan.chartTitle}</h3>
                <ul className="legend" id="legend">
                  {PHASE_ORDER.map((ph) => (
                    <li key={ph}>
                      <i className={`sw p-${ph}`} />
                      {COPY.plan.phases[ph]}
                    </li>
                  ))}
                </ul>
              </div>

              <div
                ref={chartRef}
                className={`chart${hoveredIdx !== null ? ' hov' : ''}`}
                id="chart"
                role="group"
                aria-label="Weekly kilometres chart"
              >
                <svg
                  viewBox={`0 0 ${chartWidth} ${svgHeight}`}
                  width={chartWidth}
                  height={svgHeight}
                  role="presentation"
                >
                  {yTicks.map((tick) => (
                    <g key={tick}>
                      <line
                        className="grid"
                        x1={pad.l}
                        x2={chartWidth - pad.r}
                        y1={yPos(tick)}
                        y2={yPos(tick)}
                      />
                      <text className="ytick" x={pad.l - 6} y={yPos(tick) + 3.5} textAnchor="end">
                        {tick}
                      </text>
                    </g>
                  ))}

                  {plan.weeks.map((wk, wIdx) => {
                    const x = pad.l + wIdx * (barW + gap);
                    const baseH = ((wk.km - wk.raceKm) / yMax) * plotH;
                    const raceH = (wk.raceKm / yMax) * plotH;
                    const barY = pad.t + plotH - baseH;
                    const isOn = activeIdx === wIdx;

                    return (
                      <g key={wk.week}>
                        <g
                          className={`bar${isOn ? ' on' : ''}`}
                          tabIndex={0}
                          role="img"
                          aria-label={`Week ${wk.week}, ${COPY.plan.phases[wk.phase]}, ${wk.km} kilometres`}
                          onPointerEnter={() => setHoveredIdx(wIdx)}
                          onFocus={() => setHoveredIdx(wIdx)}
                          onPointerLeave={() => setHoveredIdx(null)}
                          onBlur={() => setHoveredIdx(null)}
                        >
                          <rect
                            className="hit"
                            x={x - gap / 2}
                            y={pad.t}
                            width={barW + gap}
                            height={plotH}
                          />
                          <rect
                            className={`bar-r p-${wk.phase}`}
                            x={x}
                            y={barY}
                            width={barW}
                            height={Math.max(1, baseH)}
                            rx={1.5}
                          />
                          {wk.raceKm > 0 && (
                            <rect
                              className="bar-race"
                              x={x}
                              y={barY - raceH}
                              width={barW}
                              height={raceH}
                              rx={1.5}
                            />
                          )}
                        </g>
                        {(wIdx % tickEvery === 0 || wIdx === numWeeks - 1) && (
                          <text
                            className="xtick"
                            x={x + barW / 2}
                            y={pad.t + plotH + 15}
                            textAnchor="middle"
                          >
                            {wk.week}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {phaseSegments.map((seg, sIdx) => {
                    const stripY = pad.t + plotH + 26;
                    return (
                      <g key={`${seg.phase}-${sIdx}`}>
                        <rect
                          className={`pstrip p-${seg.phase}`}
                          x={seg.x}
                          y={stripY}
                          width={seg.w}
                          height={4}
                          rx={2}
                        />
                        {seg.w > 46 && (
                          <text
                            className="ptxt"
                            x={seg.x + seg.w / 2}
                            y={stripY + 17}
                            textAnchor="middle"
                          >
                            {COPY.plan.phases[seg.phase].toUpperCase()}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  <g className="flag" transform={`translate(${flagX} ${flagY})`}>
                    <path d="M0 0 V-16 H11 L8 -11 L11 -6 H0" fill="var(--red)" />
                    <path d="M0 0 V-16" stroke="var(--bone)" strokeWidth="1.5" />
                  </g>
                </svg>
              </div>

              <p className="chart-info" id="chart-info" aria-live="polite">
                <b>Week {String(activeWeek.week).padStart(2, '0')}</b>
                <span className={`phase p-${activeWeek.phase}`}>
                  {COPY.plan.phases[activeWeek.phase]}
                  {activeWeek.stepBack ? ' / step-back week' : ''}
                </span>
                <span className="v">{activeWeek.km} km</span>
                <span className="d">{detailItems.join(' + ')}</span>
              </p>
              <p className="chart-hint">{COPY.plan.chartHint}</p>
            </div>
          </div>
        </div>

        <TrialForm
          id="trial"
          summary={summary}
          note={COPY.plan.note}
          emailLabel={COPY.plan.emailLabel}
          emailPlaceholder={COPY.plan.emailPlaceholder}
          ctaLabel={COPY.plan.cta}
          micro={COPY.plan.micro}
          invalidMessage={COPY.plan.invalid}
          successMessage={COPY.plan.success}
        />
      </div>
    </section>
  );
}
