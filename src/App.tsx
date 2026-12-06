import { useEffect, useState } from 'react';
import type Lenis from 'lenis';
import { AppShowcase } from './components/AppShowcase';
import { CursorCanvas } from './components/CursorCanvas';
import { EngineBand } from './components/EngineBand';
import { FinalCta } from './components/FinalCta';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HowItWorks } from './components/HowItWorks';
import { Marquee } from './components/Marquee';
import { PlanBuilder } from './components/PlanBuilder';
import { Pricing } from './components/Pricing';
import { Results } from './components/Results';
import { COPY } from './data/copy';
import { initCountAnimations, initLenis, initRevealObserver } from './lib/motion';

export default function App() {
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    const instance = initLenis();
    setLenis(instance);
    const cleanupReveal = initRevealObserver(document);
    const cleanupCount = initCountAnimations(document);

    return () => {
      cleanupReveal();
      cleanupCount();
      instance?.destroy();
    };
  }, []);

  return (
    <>
      <a className="skip" href="#plan">
        {COPY.skipLink}
      </a>
      <Header lenis={lenis} />
      <main id="top">
        <Hero />
        <Marquee />
        <PlanBuilder />
        <HowItWorks />
        <EngineBand />
        <AppShowcase />
        <Results />
        <Pricing lenis={lenis} />
        <FinalCta />
      </main>
      <Footer lenis={lenis} />
      <CursorCanvas />
    </>
  );
}
