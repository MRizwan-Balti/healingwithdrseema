import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authService } from '../services/authService.js';
import Input from '../components/common/Input.jsx';
import Button from '../components/common/Button.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

export default function ResetPassword() {
  const [sp] = useSearchParams();
  const [password, setPassword] = useState('');
  const [state, setState] = useState({ loading: false, error: '', ok: '' });
  const submit = async (e) => {
    e.preventDefault();
    setState({ loading: true, error: '', ok: '' });
    try { const r = await authService.resetPassword({ token: sp.get('token') || '', password }); setState({ loading: false, error: '', ok: r.message }); }
    catch (err) { setState({ loading: false, error: err.message, ok: '' }); }
  };
  return (
    <form className="form-card form-narrow" onSubmit={submit}>
      <h1 style={{ fontSize: '2rem' }}>Choose a new password</h1>
      <ErrorMessage>{state.error}</ErrorMessage>
      <ErrorMessage tone="ok">{state.ok && <>{state.ok} <Link to="/login">Log in</Link></>}</ErrorMessage>
      <Input label="New password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" hint="At least 8 characters with a letter and a number." />
      <Button type="submit" loading={state.loading}>Save password</Button>
    </form>
  );
}
