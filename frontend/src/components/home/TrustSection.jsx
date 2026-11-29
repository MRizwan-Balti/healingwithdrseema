import { ShieldCheck, Lock, BadgeCheck } from 'lucide-react';

export default function TrustSection() {
  return (
    <section className="section section-aqua" aria-labelledby="trust-title">
      <div className="container">
        <div className="section-head"><h2 id="trust-title">Clinical Standards & Ethical Care</h2></div>
        <div className="cards">
          <article className="card">
            <div className="icon"><BadgeCheck aria-hidden="true" /></div>
            <h3>Certified Practitioner</h3>
            <p>Dr. Seema is a licensed Senior Clinical Psychologist (PACP Certified) and 
              M.Phil Gold Medalist with 10+ years of experience.</p>
          </article>
          <article className="card">
            <div className="icon"><Lock aria-hidden="true" /></div>
            <h3>100% Confidential</h3>
            <p>Every session and note is held in strict clinical confidentiality. 
              Encrypted video calls and private clinical records.</p>
          </article>
          <article className="card">
            <div className="icon"><ShieldCheck aria-hidden="true" /></div>
            <h3>Transparent Pricing</h3>
            <p>Clear, fixed consultancy fees with no hidden charges. 
              Instant digital appointment confirmations and WhatsApp booking details.</p>
          </article>
        </div>
        <p style={{ marginTop: '1.5rem', fontSize: '0.9rem', color: 'var(--muted)' }}>
          Dr. Seema Psychological Consultancy operates as a planned outpatient mental health practice.
           In acute crises, please reach out to emergency services.
        </p>
      </div>
    </section>
  );
}
