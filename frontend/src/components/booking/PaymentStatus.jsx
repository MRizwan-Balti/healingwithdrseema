import { CheckCircle2, XCircle, Clock } from 'lucide-react';
import Button from '../common/Button.jsx';

export default function PaymentStatus({ appointment, payment }) {
  const s = appointment.bookingStatus;
  if (s === 'confirmed' || s === 'completed') {
    return (
      <div className="status-box">
        <CheckCircle2 size={48} color="#14633C" aria-hidden="true" />
        <h2>Appointment confirmed</h2>
        <p style={{ marginInline: 'auto' }}>Our server verified your payment. Your appointment details are in your dashboard.</p>
        <Button to="/dashboard/appointments">View my appointments</Button>
      </div>
    );
  }
  if (s === 'pending_payment') {
    return (
      <div className="status-box">
        <Clock size={48} color="#6E5200" aria-hidden="true" />
        <h2>Not confirmed yet</h2>
        <p style={{ marginInline: 'auto' }}>{payment?.paymentStatus === 'failed' ? 'The payment did not go through. Your slot is still held for a short time.' : 'We have not received a verified payment yet.'}</p>
        <Button to={`/checkout/${appointment._id}`}>Try payment again</Button>
      </div>
    );
  }
  return (
    <div className="status-box">
      <XCircle size={48} color="#A8231A" aria-hidden="true" />
      <h2>This booking is not active</h2>
      <p style={{ marginInline: 'auto' }}>The reservation expired or was cancelled, so the slot was released. No appointment was created.</p>
      <Button to="/therapists">Find another time</Button>
    </div>
  );
}
