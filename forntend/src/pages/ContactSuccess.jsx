import { useLocation, Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, MessageSquare, ArrowLeft, Calendar, ShieldCheck, Mail, Clock } from 'lucide-react';
import Button from '../components/common/Button.jsx';

/**
 * Don Norman's HCI Principles applied:
 * 1. Visibility of System Status: Clear visual confirmation that user's message/feedback has been received.
 * 2. Feedback & Closure: Complete receipt with unique Reference ID and submission details.
 * 3. Match Between System and the Real World: Healthcare desk inquiry acknowledgment.
 * 4. User Control & Freedom: Clear navigation routes back to Home or Booking.
 */
export default function ContactSuccess() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state || {};
  const { name, email, subject, message, referenceId, createdAt } = state;

  return (
    <div className="container page-body" style={{ maxWidth: '680px', margin: '2rem auto' }}>
      <div className="form-card" style={{ textAlign: 'center', padding: '3rem 2rem' }}>
        <div style={{
          width: '76px',
          height: '76px',
          borderRadius: '50%',
          background: 'var(--ok-bg)',
          color: 'var(--ok)',
          display: 'grid',
          placeItems: 'center',
          margin: '0 auto 1.5rem',
        }}>
          <CheckCircle2 size={44} strokeWidth={2.2} />
        </div>

        <span className="badge badge-ok" style={{ marginBottom: '0.75rem', fontSize: '0.9rem', padding: '0.35rem 0.9rem' }}>
          Feedback & Inquiry Delivered
        </span>

        <h1 style={{ fontSize: '2.1rem', color: 'var(--teal-dark)', marginBottom: '0.75rem' }}>
          Thank You, {name || 'Valued Patient'}!
        </h1>

        <p style={{ color: 'var(--muted)', fontSize: '1.05rem', lineHeight: 1.6, maxWidth: '520px', margin: '0 auto 1.75rem' }}>
          Your message has been securely submitted to Dr. Seema's clinical consultation desk. We value your feedback and treat every inquiry with utmost confidentiality.
        </p>

        {referenceId && (
          <div style={{
            background: 'var(--cream)',
            border: '1.5px dashed var(--sage)',
            borderRadius: 'var(--r-md)',
            padding: '1.25rem',
            marginBottom: '2rem',
            textAlign: 'left',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--line)', paddingBottom: '0.5rem', marginBottom: '0.75rem' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase' }}>Inquiry Reference ID</span>
              <strong style={{ fontFamily: 'monospace', fontSize: '1.1rem', color: 'var(--teal-dark)' }}>{referenceId}</strong>
            </div>

            <dl className="kv-grid">
              <dt style={{ color: 'var(--muted)' }}>Submitted By:</dt>
              <dd style={{ margin: 0, fontWeight: 600 }}>{name || 'Anonymous'}</dd>

              <dt style={{ color: 'var(--muted)' }}>Contact Email:</dt>
              <dd style={{ margin: 0, fontWeight: 600 }}>{email || 'Provided'}</dd>

              {subject && (
                <>
                  <dt style={{ color: 'var(--muted)' }}>Subject:</dt>
                  <dd style={{ margin: 0, fontWeight: 600 }}>{subject}</dd>
                </>
              )}

              <dt style={{ color: 'var(--muted)' }}>Submission Date:</dt>
              <dd style={{ margin: 0, fontWeight: 600 }}>{new Date(createdAt || Date.now()).toLocaleString()}</dd>
            </dl>
          </div>
        )}

        <div style={{
          background: 'var(--aqua)',
          borderRadius: 'var(--r-sm)',
          padding: '1rem',
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          textAlign: 'left',
          fontSize: '0.92rem',
          color: 'var(--teal-dark)',
        }}>
          <Clock size={24} style={{ flexShrink: 0, color: 'var(--teal-strong)' }} />
          <div>
            <strong>What happens next?</strong>
            <p style={{ margin: '0.2rem 0 0', color: 'var(--muted)' }}>
              Dr. Seema's administrative team reviews inquiries daily. You will receive a personal response via email within 12–24 business hours.
            </p>
          </div>
        </div>

        <div className="btn-row" style={{ justifyContent: 'center' }}>
          <Button to="/book">
            <Calendar size={18} /> Book a Consultation
          </Button>
          <Button to="/" variant="secondary">
            Return to Home
          </Button>
          <Button to="/contact" variant="ghost">
            Send Another Message
          </Button>
        </div>
      </div>
    </div>
  );
}
