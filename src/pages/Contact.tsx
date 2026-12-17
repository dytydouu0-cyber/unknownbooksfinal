import { useState, type FormEvent } from 'react';
import { Eyebrow } from '../components/Ui';

type ContactForm = { name: string; email: string; subject: string; message: string; website: string };
export default function Contact() {
  const [form, setForm] = useState<ContactForm>({ name: '', email: '', subject: 'General enquiry', message: '', website: '' });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (key: keyof ContactForm, value: string) => setForm((v) => ({ ...v, [key]: value }));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setStatus(''); setBusy(true);
    try {
      const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Your message could not be sent.');
      setStatus('Your message has been recorded. We will respond once support email is configured.');
      setForm({ name: '', email: '', subject: 'General enquiry', message: '', website: '' });
    } catch (err) { setError(err instanceof Error ? err.message : 'Please try again.'); }
    finally { setBusy(false); }
  }
  return <div className="inner-page contact-page"><section className="page-hero"><Eyebrow>START A CONVERSATION</Eyebrow><h1>LET’S TALK<br /><em>IDEAS.</em></h1><p>For reader questions, publishing enquiries or thoughtful collaborations.</p></section><section className="contact-layout section-pad"><div className="contact-side"><span className="eyebrow">CONTACT / 001</span><h2>Good questions<br />are always welcome.</h2><p>Send a note using the form. A support email address will be added before the store launches publicly.</p><div className="contact-meta"><small>BRAND</small><b>UNKNOWNBOOKS</b><small>INSTAGRAM</small><span>ADD VERIFIED SOCIAL LINK BEFORE LAUNCH</span></div></div><form className="contact-form" onSubmit={submit}><input className="honeypot" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={(e) => update('website', e.target.value)} /><label>YOUR NAME<input required value={form.name} onChange={(e) => update('name', e.target.value)} /></label><label>EMAIL ADDRESS<input required type="email" value={form.email} onChange={(e) => update('email', e.target.value)} /></label><label>SUBJECT<select value={form.subject} onChange={(e) => update('subject', e.target.value)}><option>General enquiry</option><option>Order support</option><option>Business enquiry</option><option>Publishing collaboration</option></select></label><label>YOUR MESSAGE<textarea required rows={6} value={form.message} onChange={(e) => update('message', e.target.value)} /></label>{error && <div className="form-error">{error}</div>}{status && <div className="form-notice">{status}</div>}<button className="button button-primary" type="submit" disabled={busy}>{busy ? 'SENDING…' : 'SEND MESSAGE'} <span>↗</span></button></form></section></div>;
}
