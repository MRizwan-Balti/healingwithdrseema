import { NavLink } from 'react-router-dom';

export default function Sidebar({ links }) {
  return (
    <aside className="sidebar">
      <nav aria-label="Dashboard">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}><Icon size={18} aria-hidden="true" />{label}</NavLink>
        ))}
      </nav>
    </aside>
  );
}
