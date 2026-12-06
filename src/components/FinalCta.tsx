import { COPY } from '../data/copy';
import { TrialForm } from './TrialForm';

export function FinalCta() {
  return (
    <section className="sec final" id="join" aria-labelledby="cta-h">
      <div className="final-line" aria-hidden="true" />
      <div className="container">
        <h2 id="cta-h" data-reveal>
          {COPY.cta.titleParts.map((part, i) =>
            part.accent ? <em key={i}>{part.text}</em> : <span key={i}>{part.text}</span>
          )}
        </h2>
        <p className="lede" data-reveal>
          {COPY.cta.sub}
        </p>

        <TrialForm
          id="join-form"
          solo
          emailLabel="Email"
          emailPlaceholder={COPY.cta.emailPlaceholder}
          ctaLabel={COPY.cta.button}
          micro={COPY.cta.micro}
          invalidMessage={COPY.cta.invalid}
          successMessage={COPY.cta.success}
        />
      </div>
    </section>
  );
}
