import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { appointmentService } from '../services/appointmentService.js';
import { authService } from '../services/authService.js';
import useAsync from '../hooks/useAsync.js';
import useAuth from '../hooks/useAuth.js';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Button from '../components/common/Button.jsx';
import { formatDateTime } from '../utils/formatDate.js';

export default function PatientDashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useAsync(() => Promise.all([appointmentService.mine(), authService.notifications()]), []);
  if (loading) return <Loader />;
  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  const [{ items }, { items: notes }] = data;
  const upcoming = items.filter((a) => a.bookingStatus === 'confirmed' && new Date(a.startTime) > new Date()).reverse();
  const pending = items.filter((a) => a.bookingStatus === 'pending_payment');

  return (
    <>
      <h1>Welcome, {user.name.split(' ')[0]}</h1>
      <div className="stat-grid">
        <div className="stat"><strong>{upcoming.length}</strong><span>Upcoming appointments</span></div>
        <div className="stat"><strong>{pending.length}</strong><span>Waiting for payment</span></div>
        <div className="stat"><strong>{items.filter((a) => a.bookingStatus === 'completed').length}</strong><span>Completed sessions</span></div>
      </div>

      {pending.length > 0 && (
        <section aria-labelledby="pend"><h2 id="pend">Pending payments</h2>
          <div className="list">{pending.map((a) => (
            <div className="item" key={a._id}><div><h3>{a.therapist?.professionalName}</h3><p>{formatDateTime(a.startTime)}</p></div><Button to={`/checkout/${a._id}`} size="sm">Complete payment</Button></div>
          ))}</div>
        </section>
      )}

      <section aria-labelledby="up" style={{ marginTop: '2rem' }}><h2 id="up">Upcoming appointments</h2>
        {upcoming.length ? <div className="list">{upcoming.map((a) => (
          <div className="item" key={a._id}><div><h3>{a.therapist?.professionalName}</h3><p>{formatDateTime(a.startTime)} - {a.sessionType === 'online' ? 'Online' : 'In clinic'}</p></div><Link to="/dashboard/appointments">Details</Link></div>
        ))}</div> : <EmptyState icon={CalendarDays} title="No upcoming appointments" text="Find a therapist and book your first session." action={<Button to="/therapists">Find a therapist</Button>} />}
      </section>

      <section aria-labelledby="nt" style={{ marginTop: '2rem' }}><h2 id="nt">Recent notifications</h2>
        {notes.length ? <div className="list">{notes.slice(0, 5).map((n) => <div className="item" key={n._id}><p>{n.message}</p><p>{formatDateTime(n.createdAt)}</p></div>)}</div> : <p>No notifications yet.</p>}
      </section>
    </>
  );
}
