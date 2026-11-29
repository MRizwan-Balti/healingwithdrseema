const TZ = 'Asia/Karachi';

export const formatDateTime = (iso) =>
  iso ? new Intl.DateTimeFormat('en-PK', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)) : '';

export const formatDay = (iso) =>
  new Intl.DateTimeFormat('en-PK', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso));

export const formatTime = (iso) =>
  new Intl.DateTimeFormat('en-PK', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

// Key used to group slots by calendar day in Pakistan time
export const dayKey = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(iso));
