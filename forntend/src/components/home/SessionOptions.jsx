import { Video, MapPin } from 'lucide-react';
import Button from '../common/Button.jsx';

export default function SessionOptions() {
  return (
    <section className="section section-white" aria-labelledby="options-title">
      <div className="container">
        <div className="section-head">
          <h2 id="options-title">Two Convenient Consultation Modes</h2>
          <p>Choose the format that works best for your 
            schedule and comfort. Both options connect directly with Dr. Seema.</p>
        </div>
        <div className="cards">
          <article className="card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="icon"><Video aria-hidden="true" /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.25rem' }}>
              <h3 style={{ margin: 0 }}>Online Video Consultation</h3>
              <span style={{ fontWeight: 700, color: 'var(--teal-strong)' }}>PKR 3,500</span>
            </div>
            <p style={{ flex: 1, color: 'var(--muted)', fontSize: '0.95rem' }}>
              Meet Dr. Seema from the privacy of your home anywhere 
              in Pakistan or abroad. Receive a dedicated Google Meet
              video link on your confirmed appointment slip and via WhatsApp.
            </p>
            <Button to="/book?mode=online" variant="primary" size="sm" style={{ marginTop: '1rem' }}>Book Online Consultation</Button>
          </article>

          <article className="card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="icon"><MapPin aria-hidden="true" /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.25rem' }}>
              <h3 style={{ margin: 0 }}>In-Clinic Consultation</h3>
              <span style={{ fontWeight: 700, color: 'var(--teal-strong)' }}>PKR 4,500</span>
            </div>
            <p style={{ flex: 1, color: 'var(--muted)', fontSize: '0.95rem' }}>
              Visit Dr. Seema in person at our peaceful clinic located in F-8 Markaz, Islamabad. 
              Receive an official appointment slip with GPS directions, parking, and arrival instructions.
            </p>
            <Button to="/book?mode=clinic" variant="secondary" size="sm" style={{ marginTop: '1rem' }}>Book In-Clinic Visit</Button>
          </article>
        </div>
      </div>
    </section>
  );
}
