import { useState } from 'react';
import { adminService } from '../services/adminService.js';
import useAsync from '../hooks/useAsync.js';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import Input from '../components/common/Input.jsx';
import Button from '../components/common/Button.jsx';

export default function AdminUsers() {
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const { data, loading, error, reload } = useAsync(() => adminService.users({ q, role }), [q, role]);
  const [err, setErr] = useState('');
  const toggle = async (u) => {
    const next = u.accountStatus === 'active' ? 'suspended' : 'active';
    if (!window.confirm(`Set ${u.email} to ${next}?`)) return;
    try { await adminService.setUserStatus(u._id, next); reload(); } catch (e) { setErr(e.message); }
  };
  return (
    <>
      <h1>Users</h1>
      <div className="grid-2" style={{ maxWidth: 560 }}>
        <Input label="Search name or email" type="search" value={q} onChange={(e) => setQ(e.target.value)} />
        <Input label="Role" as="select" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All</option><option value="patient">Patients</option><option value="therapist">Therapists</option><option value="admin">Admins</option></Input>
      </div>
      <ErrorMessage>{err}</ErrorMessage>
      {loading ? <Loader /> : error ? <ErrorMessage>{error}</ErrorMessage> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th><span className="sr-only">Action</span></th></tr></thead>
          <tbody>{data.items.map((u) => (
            <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.accountStatus}</td>
              <td>{u.role !== 'admin' && <Button size="sm" variant="ghost" onClick={() => toggle(u)}>{u.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}</Button>}</td></tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  );
}
