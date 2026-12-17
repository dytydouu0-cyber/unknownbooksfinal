import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { BOOK } from '../data/book';

const pageMeta: Record<string, { title: string; description: string }> = {
  '/': { title: 'UNKNOWNBOOKS — Think Beyond the Obvious', description: 'An independent publishing house exploring wealth, psychology, business and ideas beyond the ordinary.' },
  '/shop': { title: 'Shop — UNKNOWNBOOKS', description: 'Explore publications from UNKNOWNBOOKS. Discover Beyond Money: A Different View of Wealth.' },
  '/product/beyond-money': { title: 'Beyond Money: A Different View of Wealth — UNKNOWNBOOKS', description: 'Explore Beyond Money by Unknown, a 150-page paperback about wealth, mindset, decisions and a meaningful life.' },
  '/about': { title: 'About UNKNOWNBOOKS — Independent Publishing', description: 'Learn about UNKNOWNBOOKS, an independent publishing brand for better questions and lasting ideas.' },
  '/philosophy': { title: 'Our Philosophy — UNKNOWNBOOKS', description: 'Money is a tool. A meaningful life is the destination. Explore the UNKNOWNBOOKS philosophy.' },
  '/contact': { title: 'Contact UNKNOWNBOOKS', description: 'Contact UNKNOWNBOOKS for customer support, publishing questions and business enquiries.' },
  '/shipping': { title: 'Shipping & Delivery — UNKNOWNBOOKS', description: 'Read about delivery options, shipping configuration and print-on-demand fulfilment.' },
  '/returns': { title: 'Returns & Refunds — UNKNOWNBOOKS', description: 'Review the UNKNOWNBOOKS returns and refunds information.' },
  '/privacy': { title: 'Privacy Policy — UNKNOWNBOOKS', description: 'Read how UNKNOWNBOOKS plans to handle customer and order information.' },
  '/terms': { title: 'Terms & Conditions — UNKNOWNBOOKS', description: 'Read the draft terms and conditions for the UNKNOWNBOOKS store.' },
  '/cart': { title: 'Your Bag — UNKNOWNBOOKS', description: 'Review the publications in your UNKNOWNBOOKS shopping bag.' },
  '/checkout': { title: 'Secure Checkout — UNKNOWNBOOKS', description: 'Review delivery details and continue to secure Razorpay checkout.' },
  '/track': { title: 'Track an Order — UNKNOWNBOOKS', description: 'Check an UNKNOWNBOOKS order using its reference and checkout email.' },
  '/account': { title: 'Customer Account — UNKNOWNBOOKS', description: 'Customer account information for UNKNOWNBOOKS.' },
  '/order-confirmation': { title: 'Order Status — UNKNOWNBOOKS', description: 'Your UNKNOWNBOOKS order reference and payment status information.' },
  '/admin': { title: 'Admin Workspace — UNKNOWNBOOKS', description: 'Private UNKNOWNBOOKS administration workspace.' },
};

function setMeta(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
}

export default function SeoManager() {
  const location = useLocation();
  useEffect(() => {
    const config = pageMeta[location.pathname] || { title: 'Page Not Found — UNKNOWNBOOKS', description: 'The requested page could not be found.' };
    document.title = config.title;
    setMeta('meta[name="description"]', 'name', 'description', config.description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', config.title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', config.description);
    setMeta('meta[property="og:image"]', 'property', 'og:image', `${window.location.origin}${BOOK.frontCover}`);
    const robots = ['/admin', '/cart', '/checkout', '/order-confirmation', '/account', '/track'].includes(location.pathname) ? 'noindex,nofollow' : 'index,follow';
    setMeta('meta[name="robots"]', 'name', 'robots', robots);
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = `${window.location.origin}${location.pathname}`;

    const previousSchema = document.getElementById('unknownbooks-product-schema');
    previousSchema?.remove();
    if (location.pathname === '/product/beyond-money') {
      const schema = document.createElement('script');
      schema.id = 'unknownbooks-product-schema';
      schema.type = 'application/ld+json';
      schema.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Book',
        name: BOOK.fullTitle,
        author: { '@type': 'Person', name: BOOK.author },
        bookFormat: 'https://schema.org/Paperback',
        numberOfPages: BOOK.pages,
        inLanguage: 'en',
        offers: { '@type': 'Offer', price: BOOK.priceINR, priceCurrency: 'INR', url: `${window.location.origin}/product/beyond-money` },
      });
      document.head.appendChild(schema);
    }
  }, [location.pathname]);
  return null;
}
