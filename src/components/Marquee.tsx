import { COPY } from '../data/copy';

export function Marquee() {
  const passes = [0, 1, 2, 3];

  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {passes.map((pass) =>
          COPY.marquee.map((phrase, idx) => (
            <span key={`${pass}-${idx}`} className="contents">
              <span>{phrase}</span>
              <i>/</i>
            </span>
          ))
        )}
      </div>
    </div>
  );
}
