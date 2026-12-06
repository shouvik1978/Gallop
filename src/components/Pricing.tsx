import { useState } from 'react';
import type Lenis from 'lenis';
import { COPY } from '../data/copy';
import { prefersReducedMotion } from '../lib/motion';

interface PricingProps {
  lenis: Lenis | null;
}

export function Pricing({ lenis }: PricingProps) {
  const [yearly, setYearly] = useState(true);

  const handleTierClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.querySelector('#trial');
    if (!target) return;
    e.preventDefault();
    if (lenis) {
      lenis.scrollTo(target as HTMLElement, { offset: -56, duration: 1.3 });
    } else {
      target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
    const emailInput = target.querySelector<HTMLInputElement>('input[type="email"]');
    if (emailInput && !emailInput.disabled) {
      setTimeout(() => emailInput.focus({ preventScroll: true }), 450);
    }
  };

  return (
    <section className="sec pricing" id="pricing" aria-labelledby="pr-h">
      <div className="container">
        <header className="sec-head" data-reveal>
          <p className="eyebrow">
            <b>{COPY.pricing.index}</b>
            <span>{COPY.pricing.eyebrow}</span>
          </p>
          <h2 id="pr-h">
            {COPY.pricing.titleParts.map((part, i) =>
              part.accent ? <em key={i}>{part.text}</em> : <span key={i}>{part.text}</span>
            )}
          </h2>
          <p className="lede">{COPY.pricing.sub}</p>
        </header>

        <div className="bill" data-reveal>
          <span id="bill-m" className={yearly ? 'dim' : undefined}>
            {COPY.pricing.monthly}
          </span>
          <button
            type="button"
            className="switch"
            role="switch"
            aria-checked={yearly}
            aria-label={yearly ? 'Billed yearly' : 'Billed monthly'}
            onClick={() => setYearly((prev) => !prev)}
          >
            <i />
          </button>
          <span id="bill-y" className={!yearly ? 'dim' : undefined}>
            {COPY.pricing.yearly}
          </span>
          <em className="save">{COPY.pricing.save}</em>
        </div>

        <ul className="tiers" id="tiers">
          {COPY.pricing.tiers.map((tier) => {
            const amount = tier.price[yearly ? 1 : 0];
            const note =
              amount === 0
                ? ''
                : yearly
                  ? COPY.pricing.billedYearly
                  : COPY.pricing.billedMonthly;

            return (
              <li
                key={tier.name}
                className={`tier${tier.featured ? ' featured' : ''}`}
              >
                {'badge' in tier && tier.badge ? (
                  <span className="badge">{tier.badge}</span>
                ) : null}
                <h3>{tier.name}</h3>
                <p className="blurb">{tier.blurb}</p>
                <p className="price">
                  <sup>$</sup>
                  <b>{amount}</b>
                  <span>{amount === 0 ? '' : COPY.pricing.per}</span>
                </p>
                <p className="bill-note">{note || '\u00A0'}</p>
                <ul className="feat">
                  {tier.features.map((feat) => (
                    <li key={feat}>{feat}</li>
                  ))}
                </ul>
                <a
                  className={`btn${tier.featured ? '' : ' ghost'}`}
                  href="#trial"
                  onClick={handleTierClick}
                >
                  <span>{tier.cta}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
