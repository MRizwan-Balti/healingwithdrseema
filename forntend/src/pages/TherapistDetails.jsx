import { useParams } from 'react-router-dom';
import { Video, MapPin, Languages, GraduationCap } from 'lucide-react';
import { therapistService } from '../services/therapistService.js';
import useAsync from '../hooks/useAsync.js';
import useAuth from '../hooks/useAuth.js';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import Button from '../components/common/Button.jsx';
import ImageWithFallback from '../components/common/ImageWithFallback.jsx';
import { VerifiedBadge, initials } from '../components/therapists/TherapistCard.jsx';
import { formatCurrency } from '../utils/formatCurrency.js';
import { formatDateTime } from '../utils/formatDate.js';

export default function TherapistDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error } = useAsync(() => Promise.all([therapistService.get(id), therapistService.availability(id)]), [id]);

  if (loading) return <div className="container"><Loader /></div>;
  if (error) return <div className="container page-body"><ErrorMessage>{error}</ErrorMessage><Button to="/therapists" variant="secondary">Back to therapists</Button></div>;
  const [{ therapist: t }, { slots }] = data;
  const canBook = !user || user.role === 'patient';

  return (
    <>
      <div className="page-head">
        <div className="container t-top">
          <div className="avatar" style={{ width: 96, height: 96, fontSize: '1.8rem' }}><ImageWithFallback src={t.profileImage} alt={`Photo of ${t.professionalName}`} fallback={<span aria-hidden="true">{initials(t.professionalName)}</span>} /></div>
          <div><h1 style={{ fontSize: '2.2rem', marginBottom: '.4rem' }}>{t.professionalName}</h1><VerifiedBadge therapist={t} /></div>
        </div>
      </div>
      <div className="container page-body">
        <div className="profile-grid">
          <div>
            {t.isDemo && <ErrorMessage tone="info">This is a demo profile with sample data for testing. It is not a real professional.</ErrorMessage>}
            <h2>About</h2>
            <p>{t.bio || 'This therapist has not added a description yet.'}</p>
            <h2>Qualifications</h2>
            {t.qualifications?.length ? (
              <ul>{t.qualifications.map((q, i) => <li key={i}><GraduationCap size={16} aria-hidden="true" /> {q.title}{q.institution ? `, ${q.institution}` : ''}{q.year ? ` (${q.year})` : ''}</li>)}</ul>
            ) : <p>No qualifications listed.</p>}
            <p className="hint">{t.isDemo ? 'Sample data, not verified.' : 'Credentials are reviewed by an administrator before a profile is approved and made public.'}</p>
            <h2>Details</h2>
            <p>{t.experienceYears} years of experience</p>
            <p><Languages size={16} aria-hidden="true" /> {t.languages?.join(', ') || 'Not listed'}</p>
            <div className="tags" style={{ marginBottom: '1rem' }}>{t.specializations?.map((s) => <span key={s} className="badge">{s}</span>)}</div>
            {t.onlineFee > 0 && <p><Video size={16} aria-hidden="true" /> Online session: <strong>{formatCurrency(t.onlineFee)}</strong></p>}
            {t.clinicFee > 0 && <p><MapPin size={16} aria-hidden="true" /> Clinic session: <strong>{formatCurrency(t.clinicFee)}</strong>{t.clinicAddress ? ` at ${t.clinicAddress}` : ''}</p>}
          </div>
          <aside className="summary">
            <h3>Next available times</h3>
            {slots.length ? <ul>{slots.slice(0, 5).map((s) => <li key={s._id}>{formatDateTime(s.startTime)}</li>)}</ul> : <p>No open times right now.</p>}
            {canBook
              ? <Button to={`/book/${t._id}`} disabled={!slots.length}>Book appointment</Button>
              : <p className="hint">Log in with a patient account to book.</p>}
          </aside>
        </div>
      </div>
    </>
  );
}
