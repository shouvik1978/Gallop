import type Lenis from 'lenis';
import { BRAND, COPY } from '../data/copy';
import { prefersReducedMotion } from '../lib/motion';

interface FooterProps {
  lenis: Lenis | null;
}

export function Footer({ lenis }: FooterProps) {
  const handleAnchor = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith('#') || href.length < 2) return;
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    if (lenis) {
      lenis.scrollTo(target as HTMLElement, {
        offset: href === '#top' ? 0 : -56,
        duration: 1.3,
      });
    } else {
      target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
    history.replaceState(null, '', href);
  };

  return (
    <footer className="foot">
      <div className="container foot-grid">
        <div className="foot-brand">
          <a className="logo" href="#top" onClick={(e) => handleAnchor(e, '#top')}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M2 18 L9 4 H14 L7 18 Z M12 18 L19 4 H22 L15 18 Z" fill="currentColor" />
            </svg>
            <span>{BRAND.name}</span>
          </a>
          <p>{COPY.footer.blurb}</p>
        </div>

        <div className="foot-cols" id="foot-cols">
          {COPY.footer.cols.map((col) => (
            <div key={col.title}>
              <h4>{col.title}</h4>
              <ul>
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} onClick={(e) => handleAnchor(e, link.href)}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="container foot-legal">
        <p>{COPY.footer.legal}</p>
      </div>
    </footer>
  );
}
