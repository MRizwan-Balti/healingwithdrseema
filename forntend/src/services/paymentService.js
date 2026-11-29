import { api } from './api.js';

export const paymentService = {
  // Manual bank / wallet transfer: upload the payment screenshot (multipart form).
  // The browser sets the multipart header itself.
  uploadManualReceipt: (formData) => api('/payments/upload-receipt', { method: 'POST', body: formData }),
  mine: () => api('/payments/mine'),
};
