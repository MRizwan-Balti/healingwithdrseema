import { useState } from 'react';
import { authService } from '../services/authService.js';
import useAuth from '../hooks/useAuth.js';
import Input from '../components/common/Input.jsx';
import Button from '../components/common/Button.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import { User, Mail, Phone, ShieldCheck } from 'lucide-react';

export default function PatientProfile() {
  const { user, setUser } = useAuth();
  const [f, setF] = useState({ name: user.name, phone: user.phone || '' });
  const [state, setState] = useState({ loading: false, error: '', ok: '' });

  const submit = async (e) => {
    e.preventDefault();
    setState({ loading: true, error: '', ok: '' });
    try {
      const r = await authService.updateProfile(f);
      setUser(r.user);
      setState({ loading: false, error: '', ok: 'Your profile has been updated successfully.' });
    } catch (err) {
      setState({ loading: false, error: err.message, ok: '' });
    }
  };

  // Get initials for avatar
  const initials = user.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'P';

  return (
    <>
      {/* Page Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', margin: '0 0 0.4rem', color: 'var(--teal-dark)' }}>My Profile</h1>
        <p style={{ color: 'var(--muted)', margin: 0 }}>Manage your personal information and contact details.</p>
      </div>

      {/* Profile Avatar Card */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '1.25rem',
        padding: '1.25rem 1.5rem',
        background: '#fff',
        border: '1px solid var(--line)',
        borderRadius: 'var(--r-md)',
        marginBottom: '1.5rem',
        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
      }}>
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--teal-strong), var(--teal-dark))',
          color: '#fff',
          display: 'grid',
          placeItems: 'center',
          fontSize: '1.4rem',
          fontWeight: 800,
          flexShrink: 0,
          letterSpacing: '-0.02em',
        }}>
          {initials}
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '1.15rem', color: 'var(--teal-dark)' }}>{user.name}</div>
          <div style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>{user.email}</div>
          <span className="badge badge-ok" style={{ marginTop: '0.35rem', fontSize: '0.78rem' }}>
            <ShieldCheck size={12} /> Verified Patient Account
          </span>
        </div>
      </div>

      {/* Edit Form */}
      <div style={{
        background: '#fff',
        border: '1px solid var(--line)',
        borderRadius: 'var(--r-md)',
        overflow: 'hidden',
        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
        maxWidth: 520,
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          padding: '1rem 1.5rem',
          borderBottom: '1px solid var(--line)',
          background: 'var(--cream)',
        }}>
          <User size={18} color="var(--teal-strong)" />
          <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--teal-dark)' }}>Personal Information</h2>
        </div>

        <form onSubmit={submit} style={{ padding: '1.5rem' }}>
          <ErrorMessage>{state.error}</ErrorMessage>
          <ErrorMessage tone="ok">{state.ok}</ErrorMessage>

          <Input
            label="Full Name"
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            required
            minLength={2}
            autoComplete="name"
            placeholder="Your full name"
          />

          <Input
            label="Phone Number"
            type="tel"
            value={f.phone}
            onChange={(e) => setF({ ...f, phone: e.target.value })}
            autoComplete="tel"
            placeholder="e.g. 0300 1234567"
            hint="Used for WhatsApp booking confirmations and reminders."
          />

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1rem',
            background: 'var(--cream)',
            borderRadius: 'var(--r-sm)',
            marginBottom: '1.25rem',
            fontSize: '0.9rem',
            color: 'var(--muted)',
          }}>
            <Mail size={16} color="var(--teal-strong)" />
            <span><strong style={{ color: 'var(--ink)' }}>Email:</strong> {user.email} &nbsp;—&nbsp; Email address cannot be changed here.</span>
          </div>

          <Button type="submit" loading={state.loading}>
            Save Changes
          </Button>
        </form>
      </div>
    </>
  );
}
