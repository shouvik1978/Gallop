import { COPY } from '../data/copy';

export function HowItWorks() {
  return (
    <section className="sec how" id="how" aria-labelledby="how-h">
      <div className="container">
        <header className="sec-head" data-reveal>
          <p className="eyebrow">
            <b>{COPY.how.index}</b>
            <span>{COPY.how.eyebrow}</span>
          </p>
          <h2 id="how-h">
            {COPY.how.titleParts.map((part, i) =>
              part.accent ? <em key={i}>{part.text}</em> : <span key={i}>{part.text}</span>
            )}
          </h2>
          <p className="lede">{COPY.how.sub}</p>
        </header>

        <ol className="steps" id="steps">
          {COPY.how.steps.map((step, idx) => (
            <li
              key={step.n}
              className="step"
              data-reveal
              data-reveal-delay={(idx * 0.08).toFixed(2)}
            >
              <span className="n" aria-hidden="true">
                {step.n}
              </span>
              <span className="tag">{step.tag}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
