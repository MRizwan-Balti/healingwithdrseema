import { Link } from 'react-router-dom';
import { BadgeCheck, Languages, Video, MapPin, FlaskConical } from 'lucide-react';
import ImageWithFallback from '../common/ImageWithFallback.jsx';
import { formatCurrency } from '../../utils/formatCurrency.js';

export const initials = (n = '') => n.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export function VerifiedBadge({ therapist }) {
  if (therapist.isDemo) return <span className="badge badge-demo"><FlaskConical size={14} aria-hidden="true" />Demo profile</span>;
  return <span className="badge badge-ok"><BadgeCheck size={14} aria-hidden="true" />Verified by healingwithseema</span>;
}

export default function TherapistCard({ therapist: t }) {
  return (
    <article className="t-card">
      <div className="t-top">
        <div className="avatar"><ImageWithFallback src={t.profileImage} alt="" fallback={<span aria-hidden="true">{initials(t.professionalName)}</span>} /></div>
        <div><h3>{t.professionalName}</h3><VerifiedBadge therapist={t} /></div>
      </div>
      <div className="tags">{t.specializations?.slice(0, 3).map((s) => <span className="badge" key={s}>{s}</span>)}</div>
      <div className="t-meta">
        <span><Languages size={16} aria-hidden="true" />{t.languages?.join(', ') || 'Languages not listed'}</span>
        {t.onlineFee > 0 && <span><Video size={16} aria-hidden="true" />Online {formatCurrency(t.onlineFee)}</span>}
        {t.clinicFee > 0 && <span><MapPin size={16} aria-hidden="true" />Clinic {formatCurrency(t.clinicFee)}</span>}
      </div>
      <Link className="btn btn-secondary btn-sm" to={`/therapists/${t._id}`}>View profile</Link>
    </article>
  );
}
