import { useEffect, useState } from 'react';
import { Plus, Trash2, User, Briefcase, GraduationCap, DollarSign, MapPin, Image, CheckCircle, AlertCircle } from 'lucide-react';
import { therapistService } from '../services/therapistService.js';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import Button from '../components/common/Button.jsx';
import Input from '../components/common/Input.jsx';

const csv = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

const SectionCard = ({ icon: Icon, title, children }) => (
  <div style={{
    background: '#fff',
    border: '1px solid var(--line)',
    borderRadius: 'var(--r-md)',
    marginBottom: '1.5rem',
    overflow: 'hidden',
    boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
  }}>
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '0.6rem',
      padding: '1rem 1.5rem',
      borderBottom: '1px solid var(--line)',
      background: 'var(--cream)',
    }}>
      <Icon size={18} color="var(--teal-strong)" />
      <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--teal-dark)' }}>{title}</h2>
    </div>
    <div style={{ padding: '1.5rem' }}>
      {children}
    </div>
  </div>
);

const statusConfig = {
  approved: { className: 'badge-ok', icon: CheckCircle, label: 'Approved — Profile is Public' },
  pending: { className: 'badge-warn', icon: AlertCircle, label: 'Pending Admin Review' },
  rejected: { className: 'badge-danger', icon: AlertCircle, label: 'Rejected' },
  suspended: { className: 'badge-danger', icon: AlertCircle, label: 'Suspended' },
};

export default function TherapistProfile() {
  const [f, setF] = useState(null);
  const [status, setStatus] = useState('');
  const [state, setState] = useState({ loading: false, error: '', ok: '' });

  useEffect(() => {
    therapistService.myProfile().then(({ therapist: t }) => {
      setStatus(t.verificationStatus);
      setF({
        professionalName: t.professionalName || '', bio: t.bio || '', experienceYears: t.experienceYears || 0,
        specializations: (t.specializations || []).join(', '), languages: (t.languages || []).join(', '),
        onlineFee: t.onlineFee || 0, clinicFee: t.clinicFee || 0, clinicAddress: t.clinicAddress || '',
        profileImage: t.profileImage || '', qualifications: t.qualifications?.length ? t.qualifications.map((q) => ({ title: q.title, institution: q.institution || '', year: q.year || '' })) : [],
      });
    }).catch((e) => setState({ loading: false, error: e.message, ok: '' }));
  }, []);

  if (!f) return state.error ? <ErrorMessage>{state.error}</ErrorMessage> : <Loader />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setQ = (i, k, v) => setF({ ...f, qualifications: f.qualifications.map((q, j) => (j === i ? { ...q, [k]: v } : q)) });
  const removeQ = (i) => setF({ ...f, qualifications: f.qualifications.filter((_, j) => j !== i) });

  const submit = async (e) => {
    e.preventDefault();
    setState({ loading: true, error: '', ok: '' });
    try {
      const body = {
        professionalName: f.professionalName, bio: f.bio, experienceYears: Number(f.experienceYears),
        specializations: csv(f.specializations), languages: csv(f.languages),
        onlineFee: Number(f.onlineFee), clinicFee: Number(f.clinicFee), clinicAddress: f.clinicAddress, profileImage: f.profileImage,
        qualifications: f.qualifications.filter((q) => q.title.trim()).map((q) => ({ title: q.title, institution: q.institution || undefined, year: q.year ? Number(q.year) : undefined })),
      };
      const { therapist } = await therapistService.updateMyProfile(body);
      setStatus(therapist.verificationStatus);
      setState({ loading: false, error: '', ok: therapist.verificationStatus === 'pending' ? 'Profile saved. Your profile will be reviewed by an administrator before it goes live.' : 'Profile saved successfully.' });
    } catch (err) { setState({ loading: false, error: err.message, ok: '' }); }
  };

  const cfg = statusConfig[status] || statusConfig.pending;
  const StatusIcon = cfg.icon;

  return (
    <>
      {/* Page Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', margin: '0 0 0.4rem', color: 'var(--teal-dark)' }}>Professional Profile Settings</h1>
        <p style={{ color: 'var(--muted)', margin: 0 }}>Manage your public profile details, qualifications, and consultation fees.</p>
      </div>

      {/* Status Banner */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '1rem 1.25rem',
        borderRadius: 'var(--r-md)',
        marginBottom: '1.75rem',
        background: status === 'approved' ? 'var(--ok-bg)' : status === 'pending' ? 'var(--warn-bg)' : 'var(--danger-bg)',
        border: `1.5px solid ${status === 'approved' ? 'var(--ok)' : status === 'pending' ? 'var(--warn)' : 'var(--danger)'}`,
        color: status === 'approved' ? 'var(--ok)' : status === 'pending' ? 'var(--warn)' : 'var(--danger)',
      }}>
        <StatusIcon size={20} style={{ flexShrink: 0 }} />
        <div>
          <strong>Profile Status: {cfg.label}</strong>
          <p style={{ margin: '0.1rem 0 0', fontSize: '0.88rem', opacity: 0.85 }}>
            {status === 'approved'
              ? 'Your profile is live and visible to patients.'
              : status === 'pending'
              ? 'Your profile is under review. Editing qualifications after approval will send it back for review.'
              : 'Please update your profile and resubmit for review.'}
          </p>
        </div>
      </div>

      <form onSubmit={submit} style={{ maxWidth: 780 }}>
        <ErrorMessage>{state.error}</ErrorMessage>
        <ErrorMessage tone="ok">{state.ok}</ErrorMessage>

        {/* Basic Info */}
        <SectionCard icon={User} title="Basic Information">
          <Input label="Professional Name" value={f.professionalName} onChange={set('professionalName')} required placeholder="e.g. Dr. Seema" />
          <Input label="Professional Bio" as="textarea" value={f.bio} onChange={set('bio')} placeholder="A brief description of your expertise, approach, and specialties..." />
          <div className="grid-2">
            <Input label="Years of Experience" type="number" min="0" value={f.experienceYears} onChange={set('experienceYears')} />
            <Input label="Languages Spoken" value={f.languages} onChange={set('languages')} hint="Separate with commas — e.g. Urdu, English" />
          </div>
          <Input label="Specializations" value={f.specializations} onChange={set('specializations')} hint="Separate with commas — e.g. Anxiety, Depression, CBT" />
        </SectionCard>

        {/* Media */}
        <SectionCard icon={Image} title="Profile Photo">
          <Input label="Profile Image URL" type="url" value={f.profileImage} onChange={set('profileImage')} placeholder="https://example.com/photo.jpg" hint="Paste a direct link to your professional photo." />
        </SectionCard>

        {/* Consultation Fees */}
        <SectionCard icon={DollarSign} title="Consultation Fees (PKR)">
          <div className="grid-2">
            <Input label="Online Session Fee (PKR)" type="number" min="0" value={f.onlineFee} onChange={set('onlineFee')} hint="Set to 0 if you do not offer online sessions." />
            <Input label="Clinic Session Fee (PKR)" type="number" min="0" value={f.clinicFee} onChange={set('clinicFee')} hint="Set to 0 if you do not offer in-clinic sessions." />
          </div>
        </SectionCard>

        {/* Clinic Address */}
        <SectionCard icon={MapPin} title="Clinic Address">
          <Input label="Clinic Address" value={f.clinicAddress} onChange={set('clinicAddress')} placeholder="e.g. Suite 402, Executive Healthcare Plaza, F-8 Markaz, Islamabad" hint="Required if you offer in-clinic sessions." />
        </SectionCard>

        {/* Qualifications */}
        <SectionCard icon={GraduationCap} title="Academic Qualifications & Certifications">
          {f.qualifications.length === 0 && (
            <p style={{ color: 'var(--muted)', fontSize: '0.92rem', margin: '0 0 1rem' }}>No qualifications added yet. Click below to add your degrees and certifications.</p>
          )}
          {f.qualifications.map((q, i) => (
            <div key={i} style={{
              background: 'var(--cream)',
              border: '1px solid var(--line)',
              borderRadius: 'var(--r-sm)',
              padding: '1rem 1.25rem',
              marginBottom: '0.75rem',
              position: 'relative',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Qualification #{i + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeQ(i)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)', padding: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.85rem', fontWeight: 600 }}
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
              <Input label="Degree or Certificate Title" value={q.title} onChange={(e) => setQ(i, 'title', e.target.value)} placeholder="e.g. M.Phil in Clinical Psychology" />
              <div className="grid-2">
                <Input label="Institution" value={q.institution} onChange={(e) => setQ(i, 'institution', e.target.value)} placeholder="e.g. National Institute of Psychology" />
                <Input label="Year of Graduation" type="number" value={q.year} onChange={(e) => setQ(i, 'year', e.target.value)} placeholder="e.g. 2015" />
              </div>
            </div>
          ))}
          <Button
            variant="secondary"
            size="sm"
            type="button"
            onClick={() => setF({ ...f, qualifications: [...f.qualifications, { title: '', institution: '', year: '' }] })}
          >
            <Plus size={16} aria-hidden="true" /> Add Qualification
          </Button>
        </SectionCard>

        {/* Submit */}
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', paddingTop: '0.5rem' }}>
          <Button type="submit" loading={state.loading}>
            <Briefcase size={16} /> Save Profile
          </Button>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--muted)' }}>
            Changes to qualifications will send your profile back for admin review.
          </p>
        </div>
      </form>
    </>
  );
}
