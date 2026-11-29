import { api, qs } from './api.js';
export const adminService = {
  stats: () => api('/admin/stats'),
  users: (p) => api(`/admin/users${qs(p)}`),
  setUserStatus: (id, status) => api(`/admin/users/${id}/status`, { method: 'PATCH', body: { status } }),
  therapists: (p) => api(`/admin/therapists${qs(p)}`),
  verify: (id, status, note) => api(`/admin/therapists/${id}/verification`, { method: 'PATCH', body: { status, note } }),
  
  appointments: (p) => api(`/admin/appointments${qs(p)}`),
  
  updateAppointmentStatus: (id, bookingStatus) => api(`/admin/appointments/${id}`, { method: 'PATCH', body: { bookingStatus } }),
  updateAppointmentDetails: (id, data) => api(`/admin/appointments/${id}`, { method: 'PATCH', body: data }),
  
  payments: (p) => api(`/admin/payments${qs(p)}`),
  decidePayment: (id, decision) => api(`/admin/payments/${id}`, { method: 'PATCH', body: { decision } }),
  refunds: (p) => api(`/admin/refunds${qs(p)}`),
  decideRefund: (id, decision) => api(`/admin/refunds/${id}`, { method: 'PATCH', body: { decision } }),
  
  decideRefundWithFile: (id, formData) => api(`/admin/refunds/${id}`, { method: 'PATCH', body: formData }),

  auditLogs: (p) => api(`/admin/audit-logs${qs(p)}`),
  support: (p) => api(`/admin/support${qs(p)}`),
};