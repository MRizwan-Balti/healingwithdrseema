import { adminService } from '../services/adminService.js';
import useAsync from '../hooks/useAsync.js';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import { formatCurrency } from '../utils/formatCurrency.js';

export default function AdminDashboard() {
  const { data: s, loading, error } = useAsync(() => adminService.stats(), []);
  if (loading) return <Loader />;
  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  const n = (o, k) => o?.[k] || 0;
  return (
    <>
      <h1>Platform overview</h1>
      <div className="stat-grid">
        <div className="stat"><strong>{n(s.users, 'patient')}</strong><span>Patients</span></div>
        <div className="stat"><strong>{n(s.users, 'therapist')}</strong><span>Therapist accounts</span></div>
        <div className="stat"><strong>{n(s.therapists, 'pending')}</strong><span>Profiles awaiting review</span></div>
        <div className="stat"><strong>{n(s.therapists, 'approved')}</strong><span>Approved therapists</span></div>
        <div className="stat"><strong>{n(s.appointments, 'confirmed')}</strong><span>Confirmed appointments</span></div>
        <div className="stat"><strong>{n(s.appointments, 'pending_payment')}</strong><span>Waiting for payment</span></div>
        <div className="stat"><strong>{s.refundsPending}</strong><span>Refund requests open</span></div>
      </div>
      <h2>Payments received</h2>
      {s.revenue.length ? <div className="stat-grid">{s.revenue.map((r) => (
        <div className="stat" key={`${r.isMock}${r.currency}`}><strong>{formatCurrency(r.total, r.currency)}</strong><span>{r.count} payments {r.isMock ? '(TEST, not real money)' : '(real)'}</span></div>
      ))}</div> : <p>No successful payments yet.</p>}
    </>
  );
}
