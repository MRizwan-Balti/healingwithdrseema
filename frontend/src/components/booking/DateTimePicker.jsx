import { useMemo, useState } from 'react';
import { dayKey, formatDay, formatTime } from '../../utils/formatDate.js';
import EmptyState from '../common/EmptyState.jsx';
import { CalendarDays } from 'lucide-react';

export default function DateTimePicker({ slots, sessionType, value, onChange }) {
  // Current time se kam ya 30 minute ke andar wale past/close slots ko filter out kar diya hai
  const usable = useMemo(() => {
    const nowWithBuffer = new Date(Date.now() + 30 * 60 * 1000); // Current time + 30 minutes buffer
    return slots.filter((s) => {
      const matchesType = (s.sessionType === 'both' || s.sessionType === sessionType);
      const isFutureSlot = new Date(s.startTime) > nowWithBuffer;
      return matchesType && isFutureSlot;
    });
  }, [slots, sessionType]);

  const days = useMemo(() => {
    const map = new Map();
    usable.forEach((s) => { const k = dayKey(s.startTime); if (!map.has(k)) map.set(k, []); map.get(k).push(s); });
    return [...map.entries()];
  }, [usable]);

  const [picked, setPicked] = useState('');
  const activeDay = picked && map(days, picked) ? picked : days[0]?.[0];

  if (!sessionType) return <p className="hint">Choose a session type to see open times.</p>;
  if (!days.length) return <EmptyState icon={CalendarDays} title="No open times" text="This therapist has no available slots meeting the 30-minute advance booking policy right now." />;

  const times = days.find(([k]) => k === activeDay)?.[1] || [];
  return (
    <div>
      <h3>2. Pick a date and time</h3>
      <p className="hint">Times are shown in Pakistan time (Slots within 30 minutes are closed).</p>
      <div className="day-chips" role="group" aria-label="Dates">
        {days.map(([k, list]) => (
          <button key={k} type="button" className="chip" aria-pressed={k === activeDay} onClick={() => setPicked(k)}>{formatDay(list[0].startTime)}</button>
        ))}
      </div>
      <div className="time-grid" role="group" aria-label="Times">
        {times.map((s) => (
          <button key={s._id} type="button" className="chip" aria-pressed={value === s._id} onClick={() => onChange(s._id)}>{formatTime(s.startTime)}</button>
        ))}
      </div>
    </div>
  );
}

function map(days, k) { return days.some(([d]) => d === k); }