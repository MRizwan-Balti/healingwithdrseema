import { Link } from 'react-router-dom';
import Button from '../components/common/Button.jsx';
import { Award, ShieldCheck, HeartHandshake, CheckCircle } from 'lucide-react';

export default function About() {
  return (
    <>
      <div className="page-head">
        <div className="container">
          <h1>About Dr. Seema</h1>
          <p>Consultant Clinical Psychologist | Trauma & Wellbeing Specialist</p>
        </div>
      </div>
      <div className="container page-body prose">
        <p style={{ fontSize: '1.15rem', lineHeight: 1.7 }}>
          Dr. Seema is a dedicated, certified clinical psychologist with over a decade of clinical experience in hospitals, university counseling centers, and private practice. She holds an M.Phil in Clinical Psychology as a Gold Medalist and is registered with the Pakistan Association of Clinical Psychologists (PACP).
        </p>

        <h2>Brand Philosophy & Approach</h2>
        <p>
          Integrating psychological care, mind–body wellbeing, and complementary spiritual practices. Her mission is to support people to understand their experiences, restore emotional wellbeing, and develop a more compassionate relationship with themselves.
        </p>

        <h2>Our Distinctive 3-Pillar Healing Model</h2>
        <p>
          Dr. Seema structures her practice under three interconnected pillars to provide comprehensive care:
        </p>
        <ul>
          <li><strong>Pillar 1: Clinical Trauma Recovery</strong> – Childhood and complex trauma, trauma-informed psychotherapy, anxiety regulation, grief, and psychological wellbeing.</li>
          <li><strong>Pillar 2: Mind–Body Wellbeing</strong> – Bridging clinical work with emotional regulation through mindfulness, guided meditation, grounding practices, and stress-management workshops.</li>
          <li><strong>Pillar 3: Spiritual & Energy Wellbeing</strong> – Complementary wellbeing services including Reiki sessions, chakra-inspired meditation, and personal reflection rituals.</li>
        </ul>

        <h2>Professional Credentials & Education</h2>
        <ul>
          <li><strong>M.Phil in Clinical Psychology (Gold Medalist)</strong> – National Institute of Psychology</li>
          <li><strong>Licensed Consultant Clinical Psychologist</strong> – PACP Registered</li>
          <li><strong>Certification in Cognitive Behavioral Therapy (CBT)</strong> – BABCP Standards</li>
          <li><strong>BS (Honors) in Psychology</strong> – Quaid-i-Azam University</li>
        </ul>

        <h2>Confidentiality & Safe Space</h2>
        <p>
          Every session—whether conducted via encrypted video call or in our private clinic in F-8 Markaz, Islamabad—is held in strict, absolute confidentiality. Your personal information, discussion points, and health records are never disclosed to third parties.
        </p>

        <h2>Consultation Modes</h2>
        <div className="about-stats">
          <div style={{ background: 'var(--aqua)', padding: '1.25rem', borderRadius: 'var(--r-md)' }}>
            <h3 style={{ margin: '0 0 0.5rem' }}>Online Consultations</h3>
            <p style={{ margin: 0, fontSize: '0.95rem' }}>Confidential Google Meet sessions accessible from anywhere in Pakistan and overseas.</p>
          </div>
          <div style={{ background: 'var(--mint)', padding: '1.25rem', borderRadius: 'var(--r-md)' }}>
            <h3 style={{ margin: '0 0 0.5rem' }}>In-Clinic Consultations</h3>
            <p style={{ margin: 0, fontSize: '0.95rem' }}>Comfortable, quiet clinical office located at Executive Healthcare Plaza, F-8 Markaz, Islamabad.</p>
          </div>
        </div>

        <p style={{ marginTop: '2rem' }}>
          <Button to="/book">Book a Consultation with Dr. Seema</Button>
        </p>
      </div>
    </>
  );
}