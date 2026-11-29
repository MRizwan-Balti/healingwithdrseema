import Input from '../common/Input.jsx';
import Button from '../common/Button.jsx';

export default function TherapistFilters({ values, onChange, options, onReset }) {
  const set = (k) => (e) => onChange({ ...values, [k]: e.target.value, page: 1 });
  return (
    <form className="filters" role="search" aria-label="Filter therapists" onSubmit={(e) => e.preventDefault()}>
      <Input label="Search by name" type="search" value={values.search} onChange={set('search')} placeholder="Therapist name" />
      <Input label="Specialization" as="select" value={values.specialization} onChange={set('specialization')}>
        <option value="">All</option>
        {options.specializations.map((s) => <option key={s}>{s}</option>)}
      </Input>
      <Input label="Language" as="select" value={values.language} onChange={set('language')}>
        <option value="">All</option>
        {options.languages.map((s) => <option key={s}>{s}</option>)}
      </Input>
      <Input label="Session type" as="select" value={values.sessionType} onChange={set('sessionType')}>
        <option value="">Online or clinic</option>
        <option value="online">Online</option>
        <option value="clinic">In clinic</option>
      </Input>
      <div className="grid-2">
        <Input label="Min fee (PKR)" type="number" min="0" value={values.minFee} onChange={set('minFee')} />
        <Input label="Max fee (PKR)" type="number" min="0" value={values.maxFee} onChange={set('maxFee')} />
      </div>
      <Button variant="ghost" onClick={onReset}>Clear filters</Button>
    </form>
  );
}
