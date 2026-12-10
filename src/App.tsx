import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { Portfolio } from './components/Portfolio';
import { Process } from './components/Process';
import { Services } from './components/Services';
import { WhyChooseUs } from './components/WhyChooseUs';

export function App() {
  const [selectedService, setSelectedService] = useState<string | undefined>(undefined);
  const [selectedNote, setSelectedNote] = useState<string | undefined>(undefined);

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

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#050505] text-white">
        <Navbar />
        <main>
          <Hero />
          <About />
          <Services onSelectService={handleSelectService} />
          <Portfolio onRequestSimilar={handleRequestSimilarConcept} />
          <WhyChooseUs />
          <Process />
          <Contact preselectedService={selectedService} preselectedNote={selectedNote} />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}

export default App;
