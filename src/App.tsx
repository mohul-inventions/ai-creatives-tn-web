import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { About } from './components/About';
import { AdminVerify } from './components/AdminVerify';
import { Contact } from './components/Contact';
import { DemoProjects } from './components/DemoProjects';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { Portfolio } from './components/Portfolio';
import { Pricing } from './components/Pricing';
import { Process } from './components/Process';
import { Services } from './components/Services';
import { WhyChooseUs } from './components/WhyChooseUs';
import type { PricingTier } from './data/pricing';

export function App() {
  const [selectedService, setSelectedService] = useState<string | undefined>(undefined);
  const [selectedNote, setSelectedNote] = useState<string | undefined>(undefined);

  const isAdminVerifyRoute =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('admin') === 'verify';

  if (isAdminVerifyRoute) {
    return <AdminVerify />;
  }

  const handleSelectService = (serviceTitle: string) => {
    setSelectedService(serviceTitle);
    setSelectedNote(`Interested in ${serviceTitle} for our brand.`);
  };

  const handleRequestSimilarConcept = (conceptTitle: string) => {
    setSelectedService('Website Design & Development');
    setSelectedNote(
      `Interested in a custom website inspired by your "${conceptTitle}" showcase.`,
    );
  };

  const handleSelectPackage = (tier: PricingTier) => {
    setSelectedService(
      tier.category === 'website'
        ? 'Website Design & Development'
        : 'Poster Design & Advertisements',
    );
    setSelectedNote(
      `Interested in the ${tier.name} package (${tier.price} • ${tier.deliveryEstimate}).`,
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#050505] text-white">
        <Navbar />
        <main>
          <Hero />
          <About />
          <Services onSelectService={handleSelectService} />
          <Portfolio onRequestSimilar={handleRequestSimilarConcept} />
          <DemoProjects />
          <WhyChooseUs />
          <Process />
          <Pricing onSelectPackage={handleSelectPackage} />
          <Contact preselectedService={selectedService} preselectedNote={selectedNote} />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}

export default App;
