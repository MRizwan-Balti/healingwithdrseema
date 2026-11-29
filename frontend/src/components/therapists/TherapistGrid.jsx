import { Search } from 'lucide-react';
import TherapistCard from './TherapistCard.jsx';
import Loader from '../common/Loader.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import EmptyState from '../common/EmptyState.jsx';

export default function TherapistGrid({ items, loading, error }) {
  if (loading) return <Loader label="Loading therapists..." />;
  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (!items?.length) return <EmptyState icon={Search} title="No therapists found" text="Try clearing a filter. New therapists appear here after an administrator approves their profile." />;
  return <div className="t-grid">{items.map((t) => <TherapistCard key={t._id} therapist={t} />)}</div>;
}
