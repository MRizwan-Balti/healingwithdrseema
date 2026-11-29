export const homeFor = (role) => (role === 'admin' ? '/admin' : role === 'therapist' ? '/therapist' : '/dashboard');
export const statusLabel = (s) => ({
  pending_payment: 'Waiting for Payment',
  pending_review: 'Slip Submitted (Review Pending)',
  confirmed: 'Confirmed & Accepted',
  completed: 'Completed',
  no_show: 'No Show',
  cancelled_by_patient: 'Cancelled by Patient',
  cancelled_by_therapist: 'Rejected by Admin',
  expired: 'Expired',
}[s] || s);
export const statusTone = (s) => (['confirmed', 'completed'].includes(s) ? 'badge-ok' : ['pending_payment', 'pending_review'].includes(s) ? 'badge-warn' : 'badge-danger');
