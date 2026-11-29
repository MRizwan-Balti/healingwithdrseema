import { Outlet } from 'react-router-dom';
import { LayoutDashboard, CalendarDays, UserRound, Clock, Stethoscope, CreditCard, Users, ScrollText } from 'lucide-react';
import Navbar from './Navbar.jsx';
import Sidebar from './Sidebar.jsx';
import useAuth from '../../hooks/useAuth.js';

const LINKS = {
  patient: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/appointments', label: 'Appointments', icon: CalendarDays },
    { to: '/dashboard/profile', label: 'Profile', icon: UserRound },
  ],
  therapist: [
    { to: '/therapist', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/therapist/appointments', label: 'Appointments', icon: CalendarDays },
    { to: '/therapist/availability', label: 'Availability', icon: Clock },
    { to: '/therapist/profile', label: 'Profile', icon: Stethoscope },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/therapists', label: 'Therapists', icon: Stethoscope },
    { to: '/admin/appointments', label: 'Appointments', icon: CalendarDays },
    { to: '/admin/payments', label: 'Payments and refunds', icon: CreditCard },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/audit', label: 'Audit and support', icon: ScrollText },
  ],
};

export default function DashboardLayout() {
  const { user } = useAuth();
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <Navbar />
      <div className="dash">
        <Sidebar links={LINKS[user.role]} />
        <main id="main" className="dash-main"><Outlet /></main>
      </div>
    </>
  );
}
