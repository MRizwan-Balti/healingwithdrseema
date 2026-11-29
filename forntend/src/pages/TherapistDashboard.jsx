import { Link } from 'react-router-dom';
import { therapistService } from '../services/therapistService.js';
import { appointmentService } from '../services/appointmentService.js';
import useAsync from '../hooks/useAsync.js';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import { formatDateTime } from '../utils/formatDate.js';

const STATUS = { pending: ['badge-warn', 'Awaiting admin review'], approved: ['badge-ok', 'Approved and public'], rejected: ['badge-danger', 'Rejected'], suspended: ['badge-danger', 'Suspended'] };

export default function TherapistDashboard() {
  const { data, loading, error } = useAsync(() => Promise.all([therapistService.myProfile(), appointmentService.forTherapist(), therapistService.myAvailability()]), []);
  if (loading) return <Loader />;
  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  const [{ therapist: t }, { items }, { slots }] = data;
  const upcoming = items.filter((a) => a.bookingStatus === 'confirmed' && new Date(a.endTime) > new Date()).reverse();
  const [tone, label] = STATUS[t.verificationStatus];

  return (
    <>
      <h1>Welcome, {t.professionalName}</h1>
      <p>Profile status: <span className={`badge ${tone}`}>{label}</span></p>
      {t.verificationStatus !== 'approved' && <ErrorMessage tone="warn">Your profile is not visible to patients until an administrator approves it. Complete your <Link to="/therapist/profile">profile</Link> and add your credentials.</ErrorMessage>}
      <div className="stat-grid">
        <div className="stat"><strong>{upcoming.length}</strong><span>Upcoming appointments</span></div>
        <div className="stat"><strong>{slots.filter((s) => s.availabilityStatus === 'available').length}</strong><span>Open slots</span></div>
        <div className="stat"><strong>{items.filter((a) => a.bookingStatus === 'completed').length}</strong><span>Completed sessions</span></div>
      </div>
      <h2>Next appointments</h2>
      {upcoming.length ? <div className="list">{upcoming.slice(0, 5).map((a) => (
        <div className="item" key={a._id}><div><h3>{a.patient?.name || 'Patient'}</h3><p>{formatDateTime(a.startTime)} - {a.sessionType === 'online' ? 'Online' : 'In clinic'}</p></div><Link to="/therapist/appointments">Manage</Link></div>
      ))}</div> : <p>No upcoming appointments.</p>}
    </>
  );
}
