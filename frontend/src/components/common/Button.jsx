import { Link } from 'react-router-dom';

export default function Button({ to, variant = 'primary', size, loading, children, className = '', ...rest }) {
  const cls = `btn btn-${variant} ${size === 'sm' ? 'btn-sm' : ''} ${className}`.trim();
  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>;
  return <button type="button" className={cls} disabled={loading || rest.disabled} {...rest}>{loading ? 'Please wait...' : children}</button>;
}