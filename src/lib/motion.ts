import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function initLenis(): Lenis | null {
  if (prefersReducedMotion()) return null;
  const lenis = new Lenis({
    lerp: 0.1,
    wheelMultiplier: 1,
  });
  lenis.on('scroll', ScrollTrigger.update);
  const tickerFn = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tickerFn);
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function splitWordsForIntro(el: HTMLElement): HTMLElement[] {
  const originalText = el.textContent || '';
  const clone = (node: Node, target: Node) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        (child.textContent || '').split(/(\s+)/).forEach((token) => {
          if (!token) return;
          if (/^\s+$/.test(token)) {
            target.appendChild(document.createTextNode(' '));
            return;
          }
          const mask = document.createElement('span');
          mask.className = 'w-mask';
          mask.style.cssText =
            'display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.12em;margin-bottom:-.12em';
          const word = document.createElement('span');
          word.className = 'w';
          word.style.display = 'inline-block';
          word.textContent = token;
          mask.appendChild(word);
          target.appendChild(mask);
        });
      } else if (child.nodeName === 'BR') {
        target.appendChild(child.cloneNode());
      } else if (child instanceof HTMLElement) {
        const elClone = child.cloneNode(false);
        target.appendChild(elClone);
        clone(child, elClone);
      }
    });
  };

  const container = document.createElement('div');
  clone(el, container);
  el.setAttribute('aria-label', originalText);
  el.innerHTML = container.innerHTML;
  return Array.from(el.querySelectorAll<HTMLElement>('.w'));
}

export function initRevealObserver(root: ParentNode = document): () => void {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (prefersReducedMotion()) {
    gsap.set(nodes, { clearProps: 'all' });
    return () => {};
  }

  gsap.set(nodes, { opacity: 0, y: 28 });
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const el = entry.target as HTMLElement;
        const delay = parseFloat(el.dataset.revealDelay || '0');
        if (entry.isIntersecting) {
          gsap.to(el, {
            opacity: 1,
            y: 0,
            duration: 0.9,
            delay,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        } else if (entry.boundingClientRect.top > 0) {
          gsap.set(el, { opacity: 0, y: 28 });
        }
      });
    },
    { threshold: 0.15, rootMargin: '0px 0px -6% 0px' }
  );

  nodes.forEach((n) => observer.observe(n));
  return () => observer.disconnect();
}

export function initCountAnimations(root: ParentNode = document): () => void {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>('[data-count]'));
  const formatNum = (val: number, decimals: number) =>
    val.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLElement;
        const target = parseFloat(el.dataset.count || '0');
        const decimals = parseInt(el.dataset.decimals || '0', 10);
        const suffix = el.dataset.suffix || '';
        const prefix = el.dataset.prefix || '';

        if (prefersReducedMotion()) {
          el.textContent = prefix + formatNum(target, decimals) + suffix;
          observer.unobserve(el);
          return;
        }

        const proxy = { v: 0 };
        gsap.to(proxy, {
          v: target,
          duration: 1.6,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = prefix + formatNum(proxy.v, decimals) + suffix;
          },
        });
        observer.unobserve(el);
      });
    },
    { threshold: 0.4 }
  );

  nodes.forEach((n) => observer.observe(n));
  return () => observer.disconnect();
}
