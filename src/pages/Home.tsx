import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import BookScene from '../components/BookScene';
import { ArrowLink, Eyebrow, PrimaryButton, SectionHeader } from '../components/Ui';
import { useStore } from '../context/StoreContext';
import { BOOK } from '../data/book';

export default function Home() {
  const { addToCart } = useStore();
  const [added, setAdded] = useState(false);
  const [introVisible, setIntroVisible] = useState(false);
  const introTimer = useRef<number | null>(null);
  useEffect(() => {
    if (sessionStorage.getItem('unknownbooks_intro_seen')) return;
    setIntroVisible(true);
    introTimer.current = window.setTimeout(() => { sessionStorage.setItem('unknownbooks_intro_seen', '1'); setIntroVisible(false); }, 2600);
    return () => { if (introTimer.current !== null) window.clearTimeout(introTimer.current); };
  }, []);
  const skipIntro = () => {
    if (introTimer.current !== null) window.clearTimeout(introTimer.current);
    sessionStorage.setItem('unknownbooks_intro_seen', '1');
    setIntroVisible(false);
  };
  const replayIntro = () => {
    if (introTimer.current !== null) window.clearTimeout(introTimer.current);
    setIntroVisible(true);
    introTimer.current = window.setTimeout(() => { sessionStorage.setItem('unknownbooks_intro_seen', '1'); setIntroVisible(false); }, 2600);
  };
  const add = () => { addToCart(1); setAdded(true); window.setTimeout(() => setAdded(false), 1800); };
  return <div className="home-page">
    {introVisible && <div className="intro-overlay" role="presentation"><span className="intro-kicker">UNKNOWNBOOKS / VOLUME 001</span><div className="intro-wordmark">BEYOND<br /><em>THE OBVIOUS.</em></div><div className="intro-progress"><i /></div><button onClick={skipIntro}>SKIP INTRO ↗</button></div>}
    <section className="hero-section">
      <div className="hero-grid-lines" aria-hidden="true" />
      <div className="hero-copy">
        <Eyebrow>AN INDEPENDENT PUBLISHING HOUSE</Eyebrow>
        <h1>WEALTH IS<br />MORE THAN <em>MONEY.</em></h1>
        <p className="hero-description">An independent publishing house exploring wealth, psychology, business and ideas beyond the ordinary.</p>
        <div className="hero-actions"><PrimaryButton to="/product/beyond-money">EXPLORE THE BOOK</PrimaryButton><Link to="/philosophy" className="text-link">DISCOVER OUR PHILOSOPHY <span>↗</span></Link></div>
        <div className="hero-footnote"><span>01 / 01</span><span>READ WITH INTENTION.</span></div>
      </div>
      <div className="hero-visual"><button className="replay-intro" type="button" onClick={replayIntro}>REPLAY INTRO ↻</button><div className="hero-orbit hero-orbit-one" /><div className="hero-orbit hero-orbit-two" /><div className="hero-glow" /><BookScene /><div className="hero-visual-label"><span>THE FIRST PUBLICATION</span><b>VOL. 001</b></div><div className="vertical-note">TURN THE PAGE. CHANGE THE PERSPECTIVE.</div></div>
      <div className="hero-scroll"><span /> SCROLL TO EXPLORE</div>
    </section>

    <section className="manifesto-section section-pad">
      <div className="manifesto-aside"><Eyebrow>OUR POINT OF VIEW</Eyebrow><span className="manifesto-index">01 — 03</span></div>
      <div className="manifesto-main" data-reveal><h2>THE MOST IMPORTANT<br />THINGS IN LIFE <em>DON’T</em><br />COME WITH A PRICE TAG.</h2><p>Money matters. But it is not the whole story. We publish ideas that invite a wider view of success — one shaped by clarity, freedom, curiosity and purpose.</p><ArrowLink to="/philosophy">THE UNKNOWNBOOKS PHILOSOPHY</ArrowLink></div>
    </section>

    <section className="featured-section section-pad">
      <div className="featured-top"><SectionHeader eyebrow="THE FIRST EDITION · 001" title={<>A DIFFERENT VIEW<br /><em>OF WEALTH.</em></>} body="A thoughtful guide to the choices, beliefs and trade-offs that shape the way we live." /><div className="featured-counter">01 <span>/</span> 01</div></div>
      <div className="featured-product" data-reveal>
        <div className="featured-image-wrap"><div className="featured-image-halo" /><img src={BOOK.frontCover} alt="Beyond Money paperback front cover" /><span className="image-caption">UNKNOWNBOOKS / PUBLICATION 001</span></div>
        <div className="featured-info"><Eyebrow>NOW AVAILABLE · PAPERBACK</Eyebrow><h3>{BOOK.title}<br /><i>{BOOK.subtitle}</i></h3><p>{BOOK.description}</p><div className="spec-grid"><div><small>AUTHOR</small><strong>{BOOK.author}</strong></div><div><small>FORMAT</small><strong>{BOOK.format}</strong></div><div><small>LENGTH</small><strong>{BOOK.pages} pages</strong></div></div><div className="featured-buy"><div><small>INDIA PRICE</small><strong>₹{BOOK.priceINR}</strong></div><button className="button button-primary" onClick={add}>{added ? 'ADDED TO BAG' : 'ADD TO BAG'} <span>↗</span></button></div><ArrowLink to="/product/beyond-money">DISCOVER THE BOOK</ArrowLink></div>
      </div>
    </section>

    <section className="thought-section section-pad">
      <div className="thought-statement" data-reveal><Eyebrow>THE IDEA BEHIND THE IMPRINT</Eyebrow><h2>THINK BEYOND<br />THE <em>OBVIOUS.</em></h2><p>We believe better questions lead to better decisions. Our work sits at the intersection of money, mindset, ambition and the things that make a life meaningful.</p><ArrowLink to="/about">MEET UNKNOWNBOOKS</ArrowLink></div>
      <div className="thought-aside"><div className="thought-quote">“<br /><span>What does a richer life really look like?</span><br />”</div><div className="thought-index">A QUESTION WORTH KEEPING<br />UB — 001</div></div>
    </section>

    <section className="editorial-section">
      <div className="editorial-image"><img src={BOOK.backCover} alt="Beyond Money back cover artwork" /><span>THE THOUGHT BEHIND THE COVER</span></div>
      <div className="editorial-copy" data-reveal><Eyebrow>NOT JUST WHAT YOU EARN</Eyebrow><h2>LOOK CLOSER.<br /><em>THINK DEEPER.</em></h2><p>True wealth reaches beyond appearances. It lives in the choices we make, the time we protect, the people we value and the purpose behind our ambitions.</p><Link to="/product/beyond-money" className="editorial-link">EXPLORE BEYOND MONEY <span>↗</span></Link></div>
    </section>

    <section className="preview-section section-pad">
      <div className="preview-heading"><SectionHeader eyebrow="A LOOK INSIDE" title={<>A FEW PAGES.<br /><em>MORE PERSPECTIVE.</em></>} body="A visual preview of the publication. The complete book remains a printed edition." /></div>
      <div className="preview-spread" data-reveal><div className="preview-page preview-page-left"><span className="page-running">BEYOND MONEY · 001</span><span className="page-chapter">01 / UNDERSTANDING WEALTH</span><h3>Money is a tool.<br /><em>A meaningful life<br />is the destination.</em></h3><div className="page-rule" /><small>SELECTED PREVIEW</small><span className="page-number">01</span></div><div className="preview-page preview-page-right"><span className="page-running">A DIFFERENT VIEW OF WEALTH</span><div className="page-diagram"><div className="diagram-ring" /><span>WEALTH</span><small>BEYOND THE VISIBLE</small></div><p>What we measure is not always what matters. The value of a life cannot be reduced to the things we own.</p><span className="page-number">02</span></div></div>
      <div className="preview-bottom"><span>THE BOOK IS DESIGNED TO BE READ, RETURNED TO, AND THOUGHT ABOUT.</span><ArrowLink to="/product/beyond-money">VIEW THE PUBLICATION</ArrowLink></div>
    </section>

    <section className="closing-section"><div className="closing-mark">U.</div><div className="closing-content"><Eyebrow>THE UNKNOWNBOOKS JOURNAL</Eyebrow><h2>KEEP YOUR<br /><em>MIND OPEN.</em></h2><p>Notes on books, business and ideas worth thinking about. No noise. Just the occasional perspective.</p><Link to="/contact" className="button button-primary">GET IN TOUCH <span>↗</span></Link></div><div className="closing-side">INDEPENDENTLY PUBLISHED<br />THOUGHTFULLY CONSIDERED</div></section>
  </div>;
}
