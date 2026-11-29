import Hero from '../components/home/Hero.jsx';
import SessionOptions from '../components/home/SessionOptions.jsx';
import ServiceCards from '../components/home/ServiceCards.jsx';
import FeaturedTherapists from '../components/home/FeaturedTherapists.jsx';
import HowItWorks from '../components/home/HowItWorks.jsx';
import TrustSection from '../components/home/TrustSection.jsx';
import FAQ from '../components/home/FAQ.jsx';
import Button from '../components/common/Button.jsx';

export default function Home() {
  return (
    <>
      <Hero />
      <SessionOptions />
      <section className="section" aria-labelledby="services-title">
        <div className="container">
          <div className="section-head"><h2 id="services-title">What we can help with</h2></div>
          <ServiceCards limit={6} />
          <p style={{ marginTop: '1.5rem' }}><Button to="/services" variant="secondary">All services</Button></p>
        </div>
      </section>
      <FeaturedTherapists />
      <HowItWorks />
      <TrustSection />
      <FAQ />
    </>
  );
}
