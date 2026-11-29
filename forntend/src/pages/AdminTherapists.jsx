import { useState } from 'react';
import { adminService } from '../services/adminService.js';
import useAsync from '../hooks/useAsync.js';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Button from '../components/common/Button.jsx';
import Input from '../components/common/Input.jsx';

export default function AdminTherapists() {
  const [status, setStatus] = useState('pending');
  const { data, loading, error, reload } = useAsync(() => adminService.therapists({ status }), [status]);
  const [msg, setMsg] = useState({ error: '', ok: '' });

  const decide = async (t, next) => {
    if (!window.confirm(`Set ${t.professionalName} to "${next}"? This is recorded in the audit log.`)) return;
    try { await adminService.verify(t._id, next); setMsg({ error: '', ok: `${t.professionalName} is now ${next}.` }); reload(); }
    catch (err) { setMsg({ error: err.message, ok: '' }); }
  };

  return (
    <>
      <h1>Therapist verification</h1>
      <p>Check each therapist's credentials with the issuing body before approving. Self-reported qualifications are not proof.</p>
      <div style={{ maxWidth: 240 }}><Input label="Show" as="select" value={status} onChange={(e) => setStatus(e.target.value)}>
        {['pending', 'approved', 'rejected', 'suspended'].map((s) => <option key={s}>{s}</option>)}
      </Input></div>
      <ErrorMessage>{msg.error}</ErrorMessage><ErrorMessage tone="ok">{msg.ok}</ErrorMessage>
      {loading ? <Loader /> : error ? <ErrorMessage>{error}</ErrorMessage> : !data.items.length ? <EmptyState title={`No ${status} therapists`} /> : (
        <div className="list">{data.items.map((t) => (
          <div className="item" key={t._id} style={{ alignItems: 'flex-start' }}>
            <div>
              <h3>{t.professionalName} {t.isDemo && <span className="badge badge-demo">Demo</span>}</h3>
              <p>{t.userId?.email}</p>
              <p>{t.experienceYears} yrs - {t.specializations?.join(', ') || 'No specializations'}</p>
              <ul style={{ margin: '.4rem 0 0' }}>{t.qualifications?.length ? t.qualifications.map((q, i) => <li key={i}>{q.title}{q.institution ? `, ${q.institution}` : ''}{q.year ? ` (${q.year})` : ''}</li>) : <li>No qualifications provided</li>}</ul>
            </div>
            <div className="btn-row">
              {t.verificationStatus !== 'approved' && <Button size="sm" onClick={() => decide(t, 'approved')}>Approve</Button>}
              {t.verificationStatus !== 'rejected' && <Button size="sm" variant="secondary" onClick={() => decide(t, 'rejected')}>Reject</Button>}
              {t.verificationStatus === 'approved' && <Button size="sm" variant="ghost" onClick={() => decide(t, 'suspended')}>Suspend</Button>}
            </div>
          </div>
        ))}</div>
      )}
    </>
  );
}
