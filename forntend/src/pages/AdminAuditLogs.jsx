import { adminService } from '../services/adminService.js';
import useAsync from '../hooks/useAsync.js';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import { formatDateTime } from '../utils/formatDate.js';

export default function AdminAuditLogs() {
  const logs = useAsync(() => adminService.auditLogs({}), []);
  const support = useAsync(() => adminService.support({}), []);
  return (
    <>
      <h1>Audit log</h1>
      {logs.loading ? <Loader /> : logs.error ? <ErrorMessage>{logs.error}</ErrorMessage> : !logs.data.items.length ? <p>No admin actions recorded yet.</p> : (
        <div className="table-wrap"><table>
          <thead><tr><th>When</th><th>Admin</th><th>Action</th><th>Target</th></tr></thead>
          <tbody>{logs.data.items.map((l) => <tr key={l._id}><td>{formatDateTime(l.createdAt)}</td><td>{l.actorId?.email}</td><td>{l.action}</td><td>{l.targetType} {l.targetId}</td></tr>)}</tbody>
        </table></div>
      )}
      <h2 style={{ marginTop: '2rem' }}>Support messages</h2>
      {support.loading ? <Loader /> : support.error ? <ErrorMessage>{support.error}</ErrorMessage> : !support.data.items.length ? <p>No messages yet.</p> : (
        <div className="list">{support.data.items.map((m) => <div className="item" key={m._id} style={{ alignItems: 'flex-start' }}><div><h3>{m.subject}</h3><p>{m.name} ({m.email}) - {formatDateTime(m.createdAt)}</p><p style={{ color: 'inherit' }}>{m.message}</p></div></div>)}</div>
      )}
    </>
  );
}
