import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { BOOK } from '../data/book';
import { Eyebrow } from '../components/Ui';

type FormState = { fullName: string; email: string; phone: string; state: string; city: string; address: string; postalCode: string };
declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => { open: () => void } } }

export default function Checkout() {
  const { quantity, subtotalINR, subtotalDisplay, displayCurrency, hasLocalPricing, formatMinor, country, clearCart } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>({ fullName: '', email: '', phone: '', state: '', city: '', address: '', postalCode: '' });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const attemptKey = useRef<string | null>(null);
  useEffect(() => {
    if (window.Razorpay) return;
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
    return () => { if (script.parentNode) script.parentNode.removeChild(script); };
  }, []);
  const update = (key: keyof FormState, value: string) => setForm((current) => ({ ...current, [key]: value }));

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setNotice('');
    if (!quantity) { setError('Your bag is empty.'); return; }
    setBusy(true);
    try {
      const response = await fetch('/api/checkout/create-order', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ countryCode: country.code, idempotencyKey: attemptKey.current || (attemptKey.current = window.crypto.randomUUID()), items: [{ productId: BOOK.id, quantity }], customer: { ...form, country: country.name } }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Checkout is not configured yet.');
      if (!window.Razorpay) throw new Error('Razorpay Checkout could not be loaded. Please try again later.');
      const checkout = new window.Razorpay({
        key: data.keyId, order_id: data.razorpayOrderId, amount: data.amount, currency: data.currency,
        name: 'UNKNOWNBOOKS', description: BOOK.fullTitle,
        prefill: { name: form.fullName, email: form.email, contact: form.phone },
        theme: { color: '#c66a37' },
        handler: async (result: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          const verified = await fetch('/api/checkout/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(result) });
          const verifiedData = await verified.json();
          if (!verified.ok) { setError(verifiedData.error || 'Payment verification is pending. Contact support before retrying.'); return; }
          clearCart(); navigate(`/order-confirmation?ref=${encodeURIComponent(verifiedData.orderReference)}`);
        },
        modal: { ondismiss: () => setNotice('Payment window closed. Your order has not been confirmed.') },
      });
      checkout.open();
    } catch (err) { setError(err instanceof Error ? err.message : 'Checkout could not be started.'); }
    finally { setBusy(false); }
  }

  if (!quantity) return <div className="inner-page empty-cart"><h2>YOUR BAG IS EMPTY.</h2><Link to="/shop" className="button button-primary">RETURN TO SHOP <span>↗</span></Link></div>;
  return <div className="inner-page checkout-page"><div className="breadcrumbs"><Link to="/">HOME</Link><span>/</span><Link to="/cart">BAG</Link><span>/</span><b>CHECKOUT</b></div><section className="page-hero compact-page-hero"><Eyebrow>SECURE CHECKOUT</Eyebrow><h1>ALMOST <em>YOURS.</em></h1><p>Review your details before continuing to payment.</p></section>
    <form className="checkout-layout section-pad" onSubmit={placeOrder}><div className="checkout-form"><div className="form-section-heading"><span>01</span><div><h2>YOUR DETAILS</h2><p>Where should we send your publication?</p></div></div><div className="field-grid"><label>FULL NAME<input required autoComplete="name" value={form.fullName} onChange={(e) => update('fullName', e.target.value)} /></label><label>EMAIL ADDRESS<input required type="email" autoComplete="email" value={form.email} onChange={(e) => update('email', e.target.value)} /></label><label>PHONE NUMBER<input required type="tel" autoComplete="tel" value={form.phone} onChange={(e) => update('phone', e.target.value)} /></label><label>COUNTRY<input value={country.name} readOnly /></label><label>STATE / REGION<input required autoComplete="address-level1" value={form.state} onChange={(e) => update('state', e.target.value)} /></label><label>CITY<input required autoComplete="address-level2" value={form.city} onChange={(e) => update('city', e.target.value)} /></label><label className="field-full">ADDRESS<input required autoComplete="street-address" value={form.address} onChange={(e) => update('address', e.target.value)} /></label><label>POSTAL CODE<input required autoComplete="postal-code" value={form.postalCode} onChange={(e) => update('postalCode', e.target.value)} /></label></div><div className="payment-note"><span>02</span><div><h2>PAYMENT</h2><p>Razorpay is the only payment provider planned for this store. Payment starts only when the server confirms that pricing, shipping and credentials are configured.</p><b>PAYMENT STATUS: NOT STARTED</b></div></div>{error && <div className="form-error" role="alert">{error}</div>}{notice && <div className="form-notice">{notice}</div>}<button className="button button-primary button-block" type="submit" disabled={busy}>{busy ? 'PREPARING SECURE CHECKOUT…' : 'CONTINUE TO RAZORPAY'} <span>↗</span></button><p className="checkout-fineprint">By continuing, you confirm that the details above are accurate. The order is not confirmed until payment verification succeeds.</p></div>
      <aside className="checkout-summary"><Eyebrow>ORDER SUMMARY</Eyebrow><h2>THE DETAILS.</h2><div className="summary-product"><img src={BOOK.frontCover} alt="Beyond Money cover" /><div><b>{BOOK.title}</b><small>{BOOK.format} · {BOOK.pages} pages</small><small>Qty: {quantity}</small></div></div><div className="summary-line"><span>{hasLocalPricing ? `Display price · ${displayCurrency}` : 'India list price'}</span><b>{hasLocalPricing ? formatMinor(subtotalDisplay, displayCurrency) : `₹${subtotalINR.toLocaleString('en-IN')}`}</b></div><div className="summary-line"><span>Shipping</span><b>To be configured</b></div><div className="summary-line summary-total"><span>Current subtotal</span><strong>{hasLocalPricing ? formatMinor(subtotalDisplay, displayCurrency) : `₹${subtotalINR.toLocaleString('en-IN')}`}</strong></div><p>{hasLocalPricing ? 'Displayed local pricing is separate from the actual payment currency. Shipping is still required before checkout can proceed.' : 'The India list price is shown as a reference. Destination display pricing, payment currency and shipping must be configured before checkout.'}</p></aside></form>
  </div>;
}
