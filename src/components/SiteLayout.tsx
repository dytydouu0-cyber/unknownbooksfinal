import { useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { COUNTRIES } from '../data/countries';

function BrandMark() {
  return <Link to="/" className="brand-mark" aria-label="UNKNOWNBOOKS home"><span className="brand-glyph">U.</span><span className="brand-word">UNKNOWN<span>BOOKS</span></span></Link>;
}

export default function SiteLayout() {
  const { countryCode, setCountryCode, quantity } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <>
      <div className="announcement"><span className="announcement-mark" /> INDEPENDENT IDEAS. LASTING PERSPECTIVES. <span className="announcement-right">EST. 2026</span></div>
      <header className="site-header">
        <BrandMark />
        <button className="mobile-menu-toggle" aria-label="Toggle menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}><span /><span /></button>
        <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`}>
          <NavLink to="/shop" onClick={() => setMenuOpen(false)}>SHOP</NavLink>
          <NavLink to="/about" onClick={() => setMenuOpen(false)}>ABOUT</NavLink>
          <NavLink to="/philosophy" onClick={() => setMenuOpen(false)}>PHILOSOPHY</NavLink>
          <NavLink to="/contact" onClick={() => setMenuOpen(false)}>CONTACT</NavLink>
        </nav>
        <div className="header-actions">
          <label className="country-picker" aria-label="Select delivery country">
            <span className="country-globe">◎</span>
            <select value={countryCode} onChange={(event) => setCountryCode(event.target.value)}>
              {COUNTRIES.map((country) => <option key={country.code} value={country.code}>{country.name}</option>)}
            </select>
          </label>
          <Link to="/cart" className="cart-link" aria-label={`Shopping bag, ${quantity} items`}>
            <span>BAG</span><span className="cart-count">{String(quantity).padStart(2, '0')}</span>
          </Link>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="site-footer">
        <div className="footer-top">
          <div className="footer-brand-block"><BrandMark /><p>Ideas worth keeping.<br />Perspectives worth questioning.</p></div>
          <div className="footer-column"><span className="footer-label">EXPLORE</span><Link to="/shop">Shop</Link><Link to="/about">About</Link><Link to="/philosophy">Our philosophy</Link><Link to="/contact">Contact</Link></div>
          <div className="footer-column"><span className="footer-label">INFORMATION</span><Link to="/shipping">Shipping</Link><Link to="/returns">Returns & refunds</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></div>
          <div className="footer-newsletter"><span className="footer-label">THE READING LIST</span><p>Occasional notes on ideas, publishing and a life well considered.</p><NewsletterMini /></div>
        </div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} UNKNOWNBOOKS. ALL RIGHTS RESERVED.</span><span>MADE FOR THE CURIOUS.</span><Link to="/contact">SOCIAL / CONTACT ↗</Link></div>
      </footer>
    </>
  );
}

function NewsletterMini() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [website, setWebsite] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('');
    try {
      const response = await fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, website }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Subscription could not be saved.');
      setStatus('You are on the list.'); setEmail('');
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Please try again.'); }
  }
  return <form className="newsletter-form" onSubmit={submit}><input className="honeypot" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(event) => setWebsite(event.target.value)} /><input type="email" placeholder="Your email address" required value={email} onChange={(event) => setEmail(event.target.value)} /><button type="submit" aria-label="Subscribe">↗</button>{status && <small>{status}</small>}</form>;
}
