import { useEffect, useRef, useState } from 'react';
import type Lenis from 'lenis';
import { BRAND, COPY, LINKS } from '../data/copy';
import { prefersReducedMotion } from '../lib/motion';

interface HeaderProps {
  lenis: Lenis | null;
}

export function Header({ lenis }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('nav-open', open);
    if (open) {
      lenis?.stop();
    } else {
      lenis?.start();
    }
  }, [open, lenis]);

  // Close drawer on Escape, outside click, and trap focus inside drawer + toggle when open
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuBtnRef.current?.focus();
        return;
      }

      if (e.key === 'Tab' && headerRef.current) {
        const focusables = Array.from(
          headerRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith('#') || href.length < 2) return;
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    setOpen(false);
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
    <header
      ref={headerRef}
      className={`nav${solid ? ' solid' : ''}${open ? ' open' : ''}`}
      data-intro="nav"
    >
      <a
        className="logo"
        href="#top"
        aria-label={`${BRAND.name} home`}
        onClick={(e) => handleAnchorClick(e, '#top')}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path d="M2 18 L9 4 H14 L7 18 Z M12 18 L19 4 H22 L15 18 Z" fill="currentColor" />
        </svg>
        <span>{BRAND.name}</span>
      </a>

      <nav
        ref={drawerRef}
        className="nav-links"
        id="nav-links"
        aria-label="Primary"
      >
        <ul>
          {COPY.nav.links.map((link) => (
            <li key={link.href}>
              <a href={link.href} onClick={(e) => handleAnchorClick(e, link.href)}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <a
        className="btn btn-sm"
        href={LINKS.primary}
        onClick={(e) => handleAnchorClick(e, LINKS.primary)}
      >
        {COPY.nav.cta}
      </a>

      <button
        ref={menuBtnRef}
        className="menu"
        type="button"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        aria-controls="nav-links"
        onClick={() => setOpen((prev) => !prev)}
      >
        <span />
        <span />
      </button>
    </header>
  );
}
