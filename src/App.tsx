import { useCallback, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { CalculatorSection } from './components/sections/CalculatorSection';
import { CorridorsSection } from './components/sections/CorridorsSection';
import { DirectionsSection } from './components/sections/DirectionsSection';
import { HeroSection } from './components/sections/HeroSection';
import { WorkflowSection } from './components/sections/WorkflowSection';
import { LanguageProvider } from './i18n/LanguageContext';
import type { CalculatorPreset } from './types/domain';

export default function App() {
  const [presetState, setPresetState] = useState<{
    preset?: CalculatorPreset;
    version: number;
  }>({ version: 0 });

  const handleSelectCalculatorPreset = useCallback((preset: CalculatorPreset) => {
    setPresetState((prev) => ({
      preset,
      version: prev.version + 1,
    }));
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <div className="min-h-screen bg-[#0A1633] text-[#F8FAFC] antialiased">
          <Header />
          <main id="main-content" tabIndex={-1}>
            <HeroSection />
            <DirectionsSection
              onSelectCalculatorPreset={handleSelectCalculatorPreset}
            />
            <CorridorsSection
              onSelectCalculatorPreset={handleSelectCalculatorPreset}
            />
            <WorkflowSection />
            <CalculatorSection
              preset={presetState.preset}
              presetVersion={presetState.version}
            />
          </main>
          <Footer />
        </div>
      </LanguageProvider>
    </MotionConfig>
  );
}
