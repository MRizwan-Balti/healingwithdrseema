import ServiceCards from '../components/home/ServiceCards.jsx';
import Button from '../components/common/Button.jsx';
export default function Services() {
  return (
    <>
      <div className="page-head"><div className="container"><h1>Clinical &amp; Psychological Services</h1><p>Comprehensive, specialized psychological care provided by Dr. Seema.</p></div></div>
      <div className="container page-body">
        <ServiceCards />
        <p style={{ marginTop: '2rem' }}><Button to="/book">Book a Consultation with Dr. Seema</Button></p>
      </div>
    </>
  );
}
