import { useState } from 'react';
import { adminService } from '../services/adminService.js';
import useAsync from '../hooks/useAsync.js';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import Input from '../components/common/Input.jsx';
import Button from '../components/common/Button.jsx';
import { formatDateTime } from '../utils/formatDate.js';
import { formatCurrency } from '../utils/formatCurrency.js';
import { statusLabel } from '../utils/roles.js';

const statusTone = (status) => {
  switch (status) {
    case 'confirmed': return 'badge-success';
    case 'pending_review':
    case 'pending_payment': return 'badge-warning';
    case 'completed': return 'badge-info';
    case 'cancelled_by_patient':
    case 'cancelled_by_therapist':
    case 'no_show': return 'badge-danger';
    default: return 'badge-secondary';
  }
};

export default function AdminAppointments() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [actionLoading, setActionLoading] = useState(null);
  
  // Har appointment ke liye meeting link input state track karne ke liye
  const [meetingLinks, setMeetingLinks] = useState({});

  const { data, loading, error, refetch } = useAsync(() => adminService.appointments({ status, page }), [status, page]);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  const backendBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');

  // Accept/Confirm appointment along with optional meeting link
  const handleAcceptWithLink = async (a) => {
    try {
      setActionLoading(a._id);
      const customLink = meetingLinks[a._id] || a.sessionDetails?.meetingLink || '';
      
      const payload = {
        bookingStatus: 'confirmed',
        ...(a.sessionType === 'online' && customLink ? { sessionDetails: { meetingLink: customLink } } : {})
      };

      await adminService.updateAppointmentDetails(a._id, payload);
      alert('Appointment confirmed & meeting link saved successfully!');
      if (refetch) refetch();
      else window.location.reload();
    } catch (err) {
      alert(err.message || 'Failed to update appointment.');
    } finally {
      setActionLoading(null);
    }
  };

  // Reject appointment
  const handleReject = async (id) => {
    try {
      setActionLoading(id);
      await adminService.updateAppointmentStatus(id, 'cancelled_by_therapist');
      if (refetch) refetch();
      else window.location.reload();
    } catch (err) {
      alert(err.message || 'Failed to reject appointment.');
    } finally {
      setActionLoading(null);
    }
  };

  // Save/Update Meeting Link for already confirmed appointments
  const handleSaveLink = async (a) => {
    try {
      setActionLoading(a._id);
      const link = meetingLinks[a._id];
      if (!link) {
        alert('Please enter a valid meeting link.');
        return;
      }
      await adminService.updateAppointmentDetails(a._id, {
        sessionDetails: { meetingLink: link }
      });
      alert('Meeting link updated successfully!');
      if (refetch) refetch();
      else window.location.reload();
    } catch (err) {
      alert(err.message || 'Failed to save link.');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <>
      <h1>Appointments</h1>
      <div style={{ maxWidth: 260, marginBottom: '1.5rem' }}>
        <Input label="Status" as="select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All</option>
          {['pending_payment', 'pending_review', 'confirmed', 'completed', 'no_show', 'cancelled_by_patient', 'cancelled_by_therapist', 'expired'].map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </Input>
      </div>

      {loading ? <Loader /> : error ? <ErrorMessage>{error}</ErrorMessage> : !data?.items?.length ? <EmptyState title="No appointments" /> : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Patient</th>
                  <th>Therapist</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th>Actions & Meeting Link</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((a) => {
                  const isOnline = a.sessionType === 'online';
                  const currentLink = meetingLinks[a._id] !== undefined ? meetingLinks[a._id] : (a.sessionDetails?.meetingLink || '');

                  return (
                    <tr key={a._id}>
                      <td>{formatDateTime(a.startTime)}</td>
                      <td>
                        {a.patientId?.name || a.guestInfo?.name || 'Guest Patient'}
                        <br />
                        <small>{a.patientId?.email || a.guestInfo?.email || a.guestInfo?.phone || ''}</small>
                      </td>
                      <td>{a.therapistId?.professionalName}</td>
                      <td>
                        <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{a.sessionType}</span>
                      </td>
                      <td>{formatCurrency(a.amount, a.currency)}</td>
                      <td>
                        <span className={`badge ${statusTone(a.bookingStatus)}`}>
                          {statusLabel(a.bookingStatus)}
                        </span>
                      </td>
                      <td>
                        <span style={{
                          fontWeight: 700,
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          fontSize: '0.8rem',
                          textTransform: 'uppercase',
                          background: a.paymentStatus === 'paid' ? '#DEF7EC' : a.paymentStatus === 'failed' ? '#FDE8E8' : '#FEF08A',
                          color: a.paymentStatus === 'paid' ? '#03543F' : a.paymentStatus === 'failed' ? '#9B1C1C' : '#723B13',
                        }}>
                          {a.paymentStatus === 'paid' ? 'PAID' : a.paymentStatus === 'failed' ? 'FAILED / REJECTED' : 'PENDING'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {/* Payment Receipt / Slip View Link */}
                          {a.paymentReceiptUrl && (
                            <div>
                              <a 
                                href={a.paymentReceiptUrl.startsWith('http') ? a.paymentReceiptUrl : `${backendBase}${a.paymentReceiptUrl}`} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                style={{
                                  background: '#E0F2FE',
                                  color: '#0369A1',
                                  fontWeight: 600,
                                  padding: '4px 8px',
                                  borderRadius: '4px',
                                  textDecoration: 'none',
                                  fontSize: '0.8rem',
                                  display: 'inline-block'
                                }}
                              >
                                📄 View Payment Slip
                              </a>
                            </div>
                          )}

                          {/* Online Meeting Link Input (Agar session online hai) */}
                          {isOnline && (
                            <div style={{ background: '#F8FAFC', padding: '6px', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
                              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '2px' }}>
                                🔗 Online Meeting URL:
                              </label>
                              <div style={{ display: 'flex', gap: '4px' }}>
                                <input
                                  type="url"
                                  placeholder="Paste Google Meet link here..."
                                  value={currentLink}
                                  onChange={(e) => setMeetingLinks({ ...meetingLinks, [a._id]: e.target.value })}
                                  style={{ width: '100%', padding: '4px 6px', fontSize: '0.8rem', borderRadius: '4px', border: '1px solid #CBD5E1' }}
                                />
                                {a.bookingStatus === 'confirmed' && (
                                  <button
                                    disabled={actionLoading === a._id}
                                    onClick={() => handleSaveLink(a)}
                                    style={{ background: '#0284C7', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap' }}
                                  >
                                    Save
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Actions: Accept / Reject / Status badges */}
                          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                            {(a.bookingStatus === 'pending_review' || a.bookingStatus === 'pending_payment') ? (
                              <>
                                <button
                                  disabled={actionLoading === a._id}
                                  onClick={() => handleAcceptWithLink(a)}
                                  style={{ background: '#28a745', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600 }}
                                >
                                  {actionLoading === a._id ? 'Processing...' : '✓ Accept & Save URL'}
                                </button>
                                <button
                                  disabled={actionLoading === a._id}
                                  onClick={() => handleReject(a._id)}
                                  style={{ background: '#dc3545', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600 }}
                                >
                                  ✗ Reject
                                </button>
                              </>
                            ) : a.bookingStatus === 'confirmed' ? (
                              <span style={{ color: '#28a745', fontWeight: 700, fontSize: '0.85rem' }}>✓ Confirmed</span>
                            ) : a.bookingStatus === 'cancelled_by_therapist' ? (
                              <span style={{ color: '#dc3545', fontWeight: 700, fontSize: '0.85rem' }}>✗ Rejected</span>
                            ) : null}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <span>Page {page} of {pages}</span>
            <Button size="sm" variant="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </>
      )}
    </>
  );
}