import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export default function ErrorMessage({ children, tone = 'error' }) {
  if (!children) return null;
  const Icon = tone === 'ok' ? CheckCircle2 : tone === 'error' || tone === 'warn' ? AlertTriangle : Info;
  return (
    <div className={`alert alert-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" /><div>{children}</div>
    </div>
  );
}
