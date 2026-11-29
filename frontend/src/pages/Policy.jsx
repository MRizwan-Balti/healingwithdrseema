import { useParams } from 'react-router-dom';
import FAQ from '../components/home/FAQ.jsx';

const PAGES = {
  privacy: ['Confidentiality & Privacy Policy', [
    ['Clinical Confidentiality', 'All patient records, notes, and consultation conversations with Dr. Seema are governed by strict medical and psychological confidentiality standards. Information is never disclosed to outside parties.'],
    ['What We Collect', 'Patient contact name, email, phone number, consultation mode selection, and secure payment transaction records.'],
    ['Digital Security', 'Encrypted communications with robust SSL protection across online video meetings and administrative databases.'],
  ]],
  terms: ['Terms of Psychological Consultancy', [
    ['Consultancy Nature', 'Dr. Seema Psychological Consultancy provides outpatient clinical consultations. It does not provide inpatient acute emergency psychiatric services.'],
    ['Appointment Confirmation', 'Appointments are confirmed upon verification of payment and issued with an official Consultation Appointment Ticket and Reference ID.'],
    ['Code of Conduct', 'Sessions provide a respectful, empathetic, and safe environment. Unprofessional or abusive behavior will result in immediate termination of the session.'],
  ]],
  'refund-policy': ['Punctuality, Rescheduling & Cancellation Policy', [
    ['Tiered Rescheduling & Cancellation', 'You can freely reschedule or cancel your appointment online. To respect clinic scheduling, refunds are processed based on the lead time prior to your session:\n• 24+ hours before session: Only a 10% administrative fee is deducted (90% refund).\n• 12 to 24 hours before session: A 30% administrative fee is deducted (70% refund).\n• Less than 12 hours / Late cancellation: A 50% administrative fee is deducted (50% refund).'],
    ['Punctuality & Late Arrival Policy', 'Consultations begin promptly at the scheduled time. Patients arriving more than 15 minutes late without prior notice will have their consultation conducted for the remaining duration or may be asked to reschedule, preventing scheduling delays for following patients.'],
    ['Consultant Cancellation Guarantee', 'In the rare event Dr. Seema has to reschedule due to an emergency, patients receive priority rescheduling or an immediate 100% full refund.'],
    ['10-Minute Hold & Booking Buffer', 'When selecting a slot, an exclusive 10-minute hold token is generated. Furthermore, to ensure smooth clinical operations, online and in-clinic bookings close strictly 30 minutes prior to the session start time.'],
  ]],
};

export default function Policy({ type }) {
  const params = useParams();
  const key = type || params.type;
  if (key === 'faq') return (<><div className="page-head"><div className="container"><h1>Frequently asked questions</h1></div></div><FAQ /></>);
  const [title, sections] = PAGES[key] || PAGES.privacy;
  return (
    <>
      <div className="page-head"><div className="container"><h1>{title}</h1><p>Dr. Seema Psychological Consultancy — Official Policy & Guidelines.</p></div></div>
      <div className="container page-body prose" style={{ lineHeight: '1.8' }}>
        {sections.map(([h, t]) => (
          <section key={h} style={{ marginBottom: '2rem' }}>
            <h2 style={{ color: '#1E293B', marginBottom: '0.5rem' }}>{h}</h2>
            <p style={{ whiteSpace: 'pre-line', color: '#475569' }}>{t}</p>
          </section>
        ))}
      </div>
    </>
  );
}