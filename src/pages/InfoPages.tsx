import { useSearchParams, Link } from 'react-router-dom';
import { useState, type FormEvent } from 'react';
import { Eyebrow } from '../components/Ui';

const content: Record<string, { eyebrow: string; title: string; lead: string; paragraphs: string[] }> = {
  about: {
    eyebrow: 'ABOUT THE IMPRINT', title: 'A HOUSE FOR<br /><em>BETTER QUESTIONS.</em>', lead: 'UNKNOWNBOOKS is an independent publishing brand exploring wealth, psychology, entrepreneurship, business and ideas that change how we think.',
    paragraphs: ['We believe knowledge should widen perspective, not narrow it. Our publications are built around practical ideas, clear thinking and the questions that stay relevant long after a page is turned.', 'Our first publication, Beyond Money: A Different View of Wealth, looks past appearances to explore the decisions, trade-offs and values that shape a meaningful life.', 'We publish with intention: fewer distractions, better questions and ideas worth returning to.'],
  },
  philosophy: {
    eyebrow: 'OUR PHILOSOPHY', title: 'THINK BEYOND<br /><em>THE OBVIOUS.</em>', lead: 'Money is a tool. A meaningful life is the destination.',
    paragraphs: ['We often measure success by what can be seen — the car, the house, the watch or the freedom to travel. But true wealth reaches beyond appearances.', 'A richer life can include financial security, but it also asks us to consider time, health, relationships, curiosity, freedom and purpose. These are not interchangeable, and they cannot all be measured in a bank balance.', 'UNKNOWNBOOKS exists to explore that wider picture through books and ideas that help readers think more deliberately about what they value and why.'],
  },
  shipping: {
    eyebrow: 'STORE INFORMATION', title: 'SHIPPING &<br /><em>DELIVERY.</em>', lead: 'Delivery options depend on the destination, production status and the fulfilment service available for the order.',
    paragraphs: ['Paperback printing is planned through a print-on-demand workflow. Orders will enter the fulfilment queue only after payment has been verified.', 'Shipping charges, available services and delivery estimates must be confirmed for the destination before payment. Pothi’s published international country list is used as a configuration starting point; actual service availability should be reconfirmed at the time of fulfilment.', 'International orders may have different tracking and delivery terms from domestic orders. Any applicable duties or import charges are the responsibility of the recipient where required by local law.'],
  },
  returns: {
    eyebrow: 'STORE INFORMATION', title: 'RETURNS &<br /><em>REFUNDS.</em>', lead: 'Customer support should be clear, fair and based on the condition of the item delivered.',
    paragraphs: ['The final returns and refunds policy must be reviewed and approved before the store accepts live orders. This page is a launch draft, not a substitute for legal review.', 'For a damaged, defective or incorrect copy, contact UNKNOWNBOOKS with the order reference and relevant photographs so the issue can be reviewed.', 'Refunds, where approved, will be processed through the original payment method and remain subject to the payment provider’s processing timelines.'],
  },
  privacy: {
    eyebrow: 'LEGAL', title: 'PRIVACY<br /><em>POLICY.</em>', lead: 'We collect only the information needed to operate the store, respond to enquiries and fulfil orders.',
    paragraphs: ['Information may include contact details, shipping addresses, order data, payment references and technical logs. Full card details are handled by the payment provider and should never be stored by this website.', 'Customer information must be used only for legitimate store operations, support, security and communications the customer has agreed to receive. Access should be restricted to authorised staff.', 'Before launch, replace this draft with a reviewed privacy notice that identifies the data controller, retention periods, legal bases, processors, customer rights and a working privacy contact.'],
  },
  terms: {
    eyebrow: 'LEGAL', title: 'TERMS &<br /><em>CONDITIONS.</em>', lead: 'These draft terms describe the intended store experience and require review before public launch.',
    paragraphs: ['Product details, prices and availability are subject to configuration and confirmation at checkout. An order is not accepted as paid until the server verifies payment status.', 'Delivery dates are estimates unless explicitly confirmed. Fulfilment status and tracking information will be shared when available.', 'The final terms should cover business identity, pricing and taxes, order acceptance, delivery, returns, intellectual property, acceptable use, liability, governing law and dispute resolution.'],
  },
};

export function InfoPage({ page }: { page: keyof typeof content }) {
  const item = content[page];
  return <div className="inner-page info-page"><section className="page-hero"><Eyebrow>{item.eyebrow}</Eyebrow><h1 dangerouslySetInnerHTML={{ __html: item.title }} /><p>{item.lead}</p></section><section className="info-body section-pad"><div className="info-index">UNKNOWNBOOKS<br />/ {page.toUpperCase()}</div><div className="info-copy">{item.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}<Link className="text-link" to="/contact">QUESTIONS? CONTACT US ↗</Link></div></section></div>;
}

export function OrderConfirmation() {
  const [params] = useSearchParams();
  const reference = params.get('ref') || 'PENDING';
  return <div className="inner-page confirmation-page"><div className="confirmation-mark">✓</div><Eyebrow>ORDER STATUS</Eyebrow><h1>THANK YOU.<br /><em>ONE MORE CHAPTER.</em></h1><p>Keep this order reference for your records. Payment confirmation is handled by the server; use the tracking page with this reference and the checkout email to check the latest status.</p><div className="confirmation-ref"><small>ORDER REFERENCE</small><b>{reference}</b></div><Link to="/" className="button button-primary">RETURN HOME <span>↗</span></Link></div>;
}

export function AccountPage() {
  return <div className="inner-page account-page"><section className="page-hero"><Eyebrow>YOUR UNKNOWNBOOKS ACCOUNT</Eyebrow><h1>YOUR READING<br /><em>JOURNEY.</em></h1><p>Customer accounts and order history will be enabled after the authentication service is configured.</p></section><div className="account-note section-pad"><h2>GUEST CHECKOUT IS AVAILABLE.</h2><p>Keep your order reference and the email address used at checkout for support.</p><Link to="/shop" className="button button-primary">EXPLORE THE SHOP <span>↗</span></Link></div></div>;
}

export function TrackingPage() {
  const [reference, setReference] = useSearchParams();
  const [orderReference, setOrderReference] = useState(reference.get('ref') || '');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<{ paymentStatus: string; fulfilmentStatus: string; trackingNumber?: string | null; trackingUrl?: string | null; pothiReference?: string | null } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setStatus(null); setBusy(true);
    try {
      const response = await fetch('/api/track-order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderReference, email }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Could not look up this order.');
      setStatus(data.order); setReference(orderReference ? { ref: orderReference } : {});
    } catch (err) { setError(err instanceof Error ? err.message : 'Order lookup failed.'); }
    finally { setBusy(false); }
  }
  return <div className="inner-page tracking-page"><section className="page-hero"><Eyebrow>ORDER SUPPORT</Eyebrow><h1>FOLLOW THE<br /><em>JOURNEY.</em></h1><p>Use the reference from your order confirmation and the email address used at checkout.</p></section><form className="tracking-form section-pad" onSubmit={lookup}><label>ORDER REFERENCE<input value={orderReference} onChange={(e) => setOrderReference(e.target.value)} required /></label><label>EMAIL ADDRESS<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label><button className="button button-primary" disabled={busy}>{busy ? 'LOOKING UP…' : 'LOOK UP ORDER'} <span>↗</span></button>{error && <div className="form-error">{error}</div>}{status && <div className="tracking-result"><span className="eyebrow">ORDER FOUND</span><h2>{status.fulfilmentStatus.replaceAll('_', ' ').toUpperCase()}</h2><p>PAYMENT: {status.paymentStatus.toUpperCase()}</p>{status.pothiReference && <p>POTHI REFERENCE: {status.pothiReference}</p>}{status.trackingNumber && <p>TRACKING NUMBER: {status.trackingNumber}</p>}{status.trackingUrl && <a href={status.trackingUrl} target="_blank" rel="noreferrer">OPEN TRACKING ↗</a>}</div>}</form></div>;
}
