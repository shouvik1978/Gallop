import { COPY } from '../data/copy';

export function Results() {
  return (
    <section className="sec results" id="results" aria-labelledby="res-h">
      <div className="container">
        <header className="sec-head" data-reveal>
          <p className="eyebrow">
            <b>{COPY.results.index}</b>
            <span>{COPY.results.eyebrow}</span>
          </p>
          <h2 id="res-h">
            {COPY.results.titleParts.map((part, i) =>
              part.accent ? <em key={i}>{part.text}</em> : <span key={i}>{part.text}</span>
            )}
          </h2>
          <p className="lede">{COPY.results.sub}</p>
        </header>

        <ul className="rstats" id="rstats">
          {COPY.results.stats.map((stat) => (
            <li key={stat.label} data-reveal>
              <b data-count={stat.n} data-suffix={stat.suffix}>
                0
              </b>
              <span>{stat.label}</span>
            </li>
          ))}
        </ul>

        <ul className="bibs" id="bibs">
          {COPY.results.cards.map((card, idx) => (
            <li
              key={card.bib}
              className="bib"
              data-reveal
              data-reveal-delay={(idx * 0.08).toFixed(2)}
            >
              <i className="pin p1" aria-hidden="true" />
              <i className="pin p2" aria-hidden="true" />
              <i className="pin p3" aria-hidden="true" />
              <i className="pin p4" aria-hidden="true" />
              <div className="bib-top">
                <span className="bib-no">{card.bib}</span>
                <span className="bib-race">
                  {card.race}
                  <em>{card.weeks} wks</em>
                </span>
              </div>
              <div className="bib-times">
                <div>
                  <span>{COPY.results.before}</span>
                  <s>{card.before}</s>
                </div>
                <div className="arrow" aria-hidden="true">
                  &rarr;
                </div>
                <div>
                  <span>{COPY.results.after}</span>
                  <b>{card.after}</b>
                </div>
              </div>
              <p className="delta">{card.delta.replace('-', '−')}</p>
              <blockquote>{card.quote}</blockquote>
              <p className="who">{card.name}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
