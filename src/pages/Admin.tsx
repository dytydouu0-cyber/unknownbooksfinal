import { useEffect, useState, type FormEvent } from 'react';
import { Eyebrow } from '../components/Ui';

type Overview = { revenue: number; totalOrders: number; pendingOrders: number; paidOrders: number; fulfilmentQueue: number; revenueCurrency?: string };
type Address = { city?: string; state?: string; postalCode?: string; postal_code?: string };
type AdminOrder = { id: string; order_reference: string; status: string; payment_status: string; amount_minor: number; currency: string; customer_name: string; email: string; country_code: string; created_at: string; shipping_address?: Address; pothi_order_reference?: string; tracking_number?: string; tracking_url?: string };
type AdminCountry = { code: string; name: string; local_currency: string; currency_symbol: string; display_currency: string; display_amount_minor: number | string | null; payment_currency: string; payment_amount_minor: number | string | null; shipping_minor: number | string | null; enabled: boolean };
type FulfilmentDraft = { pothiOrderReference: string; trackingNumber: string; trackingUrl: string };

export default function Admin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [countries, setCountries] = useState<AdminCountry[]>([]);
  const [selectedCountry, setSelectedCountry] = useState('IN');
  const [displayCurrency, setDisplayCurrency] = useState('INR');
  const [displayAmountMinor, setDisplayAmountMinor] = useState('54900');
  const [paymentCurrency, setPaymentCurrency] = useState('INR');
  const [paymentAmountMinor, setPaymentAmountMinor] = useState('54900');
  const [shippingMinor, setShippingMinor] = useState('');
  const [pricingEnabled, setPricingEnabled] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, FulfilmentDraft>>({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  async function apiJson(url: string, init?: RequestInit) {
    const response = await fetch(url, init);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
    return data;
  }
  async function load() {
    setLoading(true); setError('');
    try {
      const [summaryData, orderData, countryData] = await Promise.all([
        apiJson('/api/admin/overview'), apiJson('/api/admin/orders'), apiJson('/api/admin/country-pricing'),
      ]);
      setOverview(summaryData); setOrders(orderData.orders || []); setCountries(countryData.countries || []); setAuthenticated(true);
      setDrafts((previous) => {
        const next = { ...previous };
        for (const order of (orderData.orders || []) as AdminOrder[]) {
          next[order.id] = next[order.id] || { pothiOrderReference: order.pothi_order_reference || '', trackingNumber: order.tracking_number || '', trackingUrl: order.tracking_url || '' };
        }
        return next;
      });
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not load the dashboard.'); }
    finally { setLoading(false); }
  }
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError('');
    try {
      await apiJson('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Sign in failed.'); setLoading(false); }
  }
  async function logout() { await fetch('/api/admin/logout', { method: 'POST' }); setAuthenticated(false); setOverview(null); setOrders([]); setCountries([]); }
  async function updateFulfilment(orderId: string, status: string) {
    setError(''); setSuccess('');
    const draft = drafts[orderId] || { pothiOrderReference: '', trackingNumber: '', trackingUrl: '' };
    try {
      await apiJson('/api/admin/update-fulfilment', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId, status, ...draft }) });
      setSuccess('Fulfilment record updated.'); await load();
    } catch (err) { setError(err instanceof Error ? err.message : 'Update failed.'); }
  }
  function selectCountry(code: string) {
    setSelectedCountry(code);
    const row = countries.find((item) => item.code === code);
    if (!row) return;
    setDisplayCurrency(row.display_currency || row.local_currency);
    setDisplayAmountMinor(row.display_amount_minor == null ? '' : String(row.display_amount_minor));
    setPaymentCurrency(row.payment_currency || 'INR');
    setPaymentAmountMinor(row.payment_amount_minor == null ? '' : String(row.payment_amount_minor));
    setShippingMinor(row.shipping_minor == null ? '' : String(row.shipping_minor));
    setPricingEnabled(Boolean(row.enabled));
  }
  async function savePricing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setSuccess('');
    try {
      await apiJson('/api/admin/configure-pricing', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ countryCode: selectedCountry, displayCurrency, displayAmountMinor: Number(displayAmountMinor), paymentCurrency, paymentAmountMinor: Number(paymentAmountMinor), shippingMinor: Number(shippingMinor), enabled: pricingEnabled }) });
      setSuccess(`Pricing updated for ${selectedCountry}.`); await load(); selectCountry(selectedCountry);
    } catch (err) { setError(err instanceof Error ? err.message : 'Pricing update failed.'); }
  }
  useEffect(() => { void load(); }, []);

  return <div className="admin-page">
    {!authenticated ? <div className="admin-login"><span className="admin-seal">U.</span><Eyebrow>PRIVATE WORKSPACE</Eyebrow><h1>ADMIN<br /><em>ACCESS.</em></h1><form onSubmit={login}><label>ADMIN EMAIL<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label><label>PASSWORD<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>{error && <p className="form-error">{error}</p>}<button className="button button-primary" disabled={loading}>{loading ? 'CHECKING…' : 'SIGN IN'} <span>↗</span></button></form><small>Secure server-side authentication is required. No frontend-only admin bypass.</small></div> :
    <div className="admin-dashboard"><header><div><Eyebrow>UNKNOWNBOOKS / CONTROL ROOM</Eyebrow><h1>GOOD EVENING.<br /><em>ADMIN.</em></h1></div><button className="button button-outline" onClick={logout}>SIGN OUT</button></header>{error && <p className="form-error">{error}</p>}{success && <p className="form-notice">{success}</p>}<div className="admin-stat-grid">{[{ label: 'REVENUE · INR ONLY', value: overview ? `₹${(overview.revenue / 100).toLocaleString('en-IN')}` : '—' }, { label: 'TOTAL ORDERS', value: overview?.totalOrders ?? '—' }, { label: 'PENDING ORDERS', value: overview?.pendingOrders ?? '—' }, { label: 'PAID ORDERS', value: overview?.paidOrders ?? '—' }].map((stat) => <div className="admin-stat" key={stat.label}><small>{stat.label}</small><strong>{stat.value}</strong></div>)}</div>
      <section className="admin-orders"><div className="admin-section-title"><div><Eyebrow>FULFILMENT / MANUAL QUEUE</Eyebrow><h2>RECENT ORDERS.</h2></div><button className="text-link" onClick={load}>REFRESH ↻</button></div>{orders.length === 0 ? <div className="admin-empty">No orders found. New verified orders will appear here.</div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ORDER</th><th>CUSTOMER / DESTINATION</th><th>PAYMENT</th><th>AMOUNT</th><th>STATUS</th><th>POTHI / TRACKING DETAILS</th><th>SAVE</th></tr></thead><tbody>{orders.map((order) => { const draft = drafts[order.id] || { pothiOrderReference: order.pothi_order_reference || '', trackingNumber: order.tracking_number || '', trackingUrl: order.tracking_url || '' }; return <tr key={order.id}><td>{order.order_reference || order.id.slice(0, 8)}<small>{new Date(order.created_at).toLocaleDateString()}</small></td><td>{order.customer_name}<small>{order.email}</small><small>{order.country_code} · {order.shipping_address?.city || ''} {order.shipping_address?.postalCode || order.shipping_address?.postal_code || ''}</small></td><td>{order.payment_status}</td><td>{order.currency} {(order.amount_minor / (['JPY','KRW'].includes(order.currency) ? 1 : 100)).toLocaleString(undefined, { maximumFractionDigits: 2 })}</td><td><select value={order.status} onChange={(e) => updateFulfilment(order.id, e.target.value)}><option value="awaiting_payment" disabled>Awaiting payment</option><option value="paid">Paid</option><option value="ready_for_fulfilment">Ready</option><option value="submitted_to_pothi">Submitted to Pothi</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></td><td><input className="admin-inline-input" placeholder="Pothi order reference" value={draft.pothiOrderReference} onChange={(e) => setDrafts((v) => ({ ...v, [order.id]: { ...draft, pothiOrderReference: e.target.value } }))} /><input className="admin-inline-input" placeholder="Tracking number" value={draft.trackingNumber} onChange={(e) => setDrafts((v) => ({ ...v, [order.id]: { ...draft, trackingNumber: e.target.value } }))} /><input className="admin-inline-input" placeholder="HTTPS tracking URL (optional)" value={draft.trackingUrl} onChange={(e) => setDrafts((v) => ({ ...v, [order.id]: { ...draft, trackingUrl: e.target.value } }))} /></td><td><button className="admin-save" onClick={() => updateFulfilment(order.id, order.status)}>SAVE</button></td></tr>; })}</tbody></table></div>}</section>
      <section className="admin-pricing"><div className="admin-section-title"><div><Eyebrow>INTERNATIONAL / COUNTRY SETTINGS</Eyebrow><h2>COUNTRY PRICING.</h2></div></div><p className="admin-section-description">Set a customer-facing display price separately from the actual Razorpay payment currency and amount. Amounts below are in the currency’s smallest unit: ₹549 = 54900 paise. Leave a destination disabled until its delivery and payment setup has been verified.</p><form onSubmit={savePricing} className="admin-pricing-form"><label>DESTINATION<select value={selectedCountry} onChange={(e) => selectCountry(e.target.value)}>{countries.map((country) => <option key={country.code} value={country.code}>{country.name} ({country.code})</option>)}</select></label><label>DISPLAY CURRENCY<input value={displayCurrency} onChange={(e) => setDisplayCurrency(e.target.value.toUpperCase())} maxLength={3} required /></label><label>DISPLAY PRICE · MINOR<input type="number" min="1" step="1" value={displayAmountMinor} onChange={(e) => setDisplayAmountMinor(e.target.value)} required /></label><label>PAYMENT CURRENCY<input value={paymentCurrency} onChange={(e) => setPaymentCurrency(e.target.value.toUpperCase())} maxLength={3} required /></label><label>PAYMENT AMOUNT · MINOR<input type="number" min="1" step="1" value={paymentAmountMinor} onChange={(e) => setPaymentAmountMinor(e.target.value)} required /></label><label>SHIPPING · MINOR<input type="number" min="0" step="1" value={shippingMinor} onChange={(e) => setShippingMinor(e.target.value)} required /></label><label className="admin-enable-toggle"><input type="checkbox" checked={pricingEnabled} onChange={(e) => setPricingEnabled(e.target.checked)} /> ENABLE THIS DESTINATION</label><button className="button button-primary" type="submit">SAVE COUNTRY PRICING <span>↗</span></button></form><p className="admin-warning">Razorpay currency support and international payments must be activated for the merchant account before enabling a foreign-currency payment configuration.</p></section>
      <div className="admin-note"><b>MANUAL POTHI FULFILMENT</b><p>Use this dashboard to record the Pothi order reference and tracking details. No undocumented Pothi API is assumed. Mark an order as ready, submitted, shipped or delivered only after the corresponding real-world step has occurred.</p></div>
    </div>}
  </div>;
}
