export const FAQS = [
  ['How do I book a consultation with Dr. Seema?', 'Choose your preferred mode (Online Video Call or In-Clinic visit at F-8 Markaz, Islamabad), select an open slot from the calendar, enter your contact details, and complete payment. You can book as a registered patient or directly as a guest without creating an account.'],
  ['How does the 10-minute slot hold work?', 'When you select an open slot, our system generates an exclusive 10-minute reservation token (`HLD-...`) that locks the slot. No one else can book this time while you review your details and pay.'],
  ['How does the  WhatsApp confirmation work?', 'When booking, ensure the WhatsApp checkbox is selected. As soon as your payment is verified, your official Consultation details are dispatched to WhatsApp and email.'],
  ['What payment methods are supported?', 'We accept Credit/Debit Cards (Visa, Mastercard, PayPak) and Pakistan Mobile Wallets including JazzCash, EasyPaisa, and Raast Instant Transfer.'],
  ['What is the cancellation and late arrival policy?', 'You can reschedule or receive full credit up to 24 hours prior. Cancellations within 24 hours incur a 25% administrative fee. For clinic sessions, please arrive 10 minutes early. Late arrivals exceeding 15 minutes may result in adjusted session length.'],
  ['Are sessions confidential?', 'Yes. All consultations and records with Dr. Seema are conducted under strict clinical and psychological confidentiality.'],
];

export default function FAQ() {
  return (
    <section className="section section-white" aria-labelledby="faq-title">
      <div className="container prose">
        <h2 id="faq-title">Frequently asked questions</h2>
        <div className="faq">
          {FAQS.map(([q, a]) => (<details key={q}><summary>{q}</summary><p>{a}</p></details>))}
        </div>
      </div>
    </section>
  );
}
