import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BookScene from '../components/BookScene';
import { Eyebrow, PrimaryButton } from '../components/Ui';
import { BOOK } from '../data/book';
import { useStore } from '../context/StoreContext';

export default function Product() {
  const { addToCart, country, hasLocalPricing, pricing, formatMinor } = useStore();
  const navigate = useNavigate();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [image, setImage] = useState<'front' | 'back'>('front');
  const buy = () => { addToCart(quantity); setAdded(true); window.setTimeout(() => setAdded(false), 1600); };
  const buyNow = () => { addToCart(quantity); navigate('/checkout'); };
  return <div className="inner-page product-page">
    <div className="breadcrumbs"><Link to="/">HOME</Link><span>/</span><Link to="/shop">SHOP</Link><span>/</span><b>BEYOND MONEY</b></div>
    <section className="product-main section-pad">
      <div className="product-visual-column"><div className="product-viewer"><BookScene compact /></div><div className="cover-switch"><button className={image === 'front' ? 'active' : ''} onClick={() => setImage('front')}>FRONT COVER</button><button className={image === 'back' ? 'active' : ''} onClick={() => setImage('back')}>BACK COVER</button></div><div className="cover-still"><img src={image === 'front' ? BOOK.frontCover : BOOK.backCover} alt={`${BOOK.title} ${image} cover`} /></div></div>
      <div className="product-detail"><Eyebrow>UNKNOWNBOOKS · PUBLICATION 001</Eyebrow><h1>{BOOK.title}<br /><em>{BOOK.subtitle}</em></h1><p className="product-author">BY {BOOK.author.toUpperCase()}</p><div className="product-price"><strong>{hasLocalPricing && pricing ? formatMinor(pricing.displayAmountMinor!, pricing.displayCurrency) : `₹${BOOK.priceINR}`}</strong><span>{hasLocalPricing ? `LOCAL DISPLAY · ${pricing?.displayCurrency}` : 'INDIA LIST PRICE · INR'}</span></div><p className="product-description">{BOOK.description}</p><div className="product-specs"><div><small>FORMAT</small><b>{BOOK.format}</b></div><div><small>PAGE COUNT</small><b>{BOOK.pages} pages</b></div><div><small>LANGUAGE</small><b>English</b></div><div><small>DELIVERY COUNTRY</small><b>{country.name}</b></div></div><div className="purchase-row"><div className="quantity-control"><button aria-label="Decrease quantity" onClick={() => setQuantity((q) => Math.max(1, q - 1))}>−</button><span>{quantity}</span><button aria-label="Increase quantity" onClick={() => setQuantity((q) => Math.min(10, q + 1))}>+</button></div><button className="button button-primary" onClick={buy}>{added ? 'ADDED TO BAG' : 'ADD TO BAG'} <span>↗</span></button><button className="button button-outline" onClick={buyNow}>BUY NOW <span>↗</span></button></div><div className="product-notice"><span>◎</span><p>{country.code === 'IN' ? 'Shipping charges are shown at checkout once configured.' : hasLocalPricing ? 'Local display pricing is configured. The actual payment currency and shipping total are confirmed before payment.' : 'Showing the India list price. Local destination pricing and shipping are not configured yet; no converted price is being implied.'}</p></div><div className="product-accordions"><details open><summary>ABOUT THE BOOK <span>＋</span></summary><p>{BOOK.description} The book is intended as a reflective guide to money, choices and the wider meaning of wealth.</p></details><details><summary>SHIPPING & FULFILMENT <span>＋</span></summary><p>Paperback fulfilment is planned through print-on-demand. Delivery availability, shipping cost and lead times depend on the destination and the configured fulfilment service. No delivery date is guaranteed here.</p></details><details><summary>RETURNS & SUPPORT <span>＋</span></summary><p>For order questions or support, use the contact page. The published returns policy will apply once the store is live.</p></details></div><div className="product-highlights"><span className="eyebrow">INSIDE THE BOOK</span>{BOOK.highlights.map((highlight) => <p key={highlight}><i>—</i>{highlight}</p>)}</div><div className="product-review-note"><span className="eyebrow">READER REVIEWS</span><p>No reviews have been published yet. We will display verified reader feedback here when available.</p></div><PrimaryButton to="/cart">VIEW BAG & CHECKOUT</PrimaryButton></div>
    </section>
    <section className="product-statement"><span>ONE BOOK. A WIDER VIEW.</span><h2>WEALTH IS WHAT<br /><em>REMAINS IMPORTANT.</em></h2><Link to="/philosophy">READ OUR PHILOSOPHY ↗</Link></section>
  </div>;
}
