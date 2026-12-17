import { Link } from 'react-router-dom';
import { BOOK } from '../data/book';
import { useStore } from '../context/StoreContext';
import { Eyebrow } from '../components/Ui';
import { useState } from 'react';

export default function Shop() {
  const { addToCart, country, hasLocalPricing, pricing, formatMinor } = useStore();
  const [added, setAdded] = useState(false);
  return <div className="inner-page shop-page">
    <section className="page-hero"><Eyebrow>THE COLLECTION</Eyebrow><h1>BOOKS THAT<br /><em>STAY WITH YOU.</em></h1><p>Independent perspectives for curious minds. One publication at a time.</p><div className="page-hero-meta"><span>COLLECTION 001 — 001</span><span>1 PUBLICATION</span></div></section>
    <section className="shop-grid section-pad"><div className="shop-filter"><span>ALL PUBLICATIONS <b>01</b></span><span>ORDERED BY RELEASE</span></div><article className="shop-card"><Link to="/product/beyond-money" className="shop-card-art"><div className="shop-card-index">001 / FIRST EDITION</div><img src={BOOK.frontCover} alt="Beyond Money paperback front cover" /><span className="shop-card-tag">FLAGSHIP PUBLICATION</span></Link><div className="shop-card-info"><div><span className="eyebrow">PAPERBACK · {BOOK.pages} PAGES · {country.name.toUpperCase()}</span><h2>{BOOK.title}</h2><p>{BOOK.subtitle}</p></div><div className="shop-card-price"><strong>{hasLocalPricing && pricing ? formatMinor(pricing.displayAmountMinor!, pricing.displayCurrency) : `₹${BOOK.priceINR}`}</strong><button onClick={() => { addToCart(); setAdded(true); window.setTimeout(() => setAdded(false), 1600); }}>{added ? 'ADDED ✓' : 'ADD TO BAG ↗'}</button></div></div></article></section>
    <section className="shop-note"><span>MORE IDEAS ARE IN THE WORKS.</span><span>THE NEXT CHAPTER IS BEING WRITTEN.</span></section>
  </div>;
}
