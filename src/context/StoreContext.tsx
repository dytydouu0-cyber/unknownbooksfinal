import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BOOK } from '../data/book';
import { getCountry } from '../data/countries';

type CartLine = { productId: string; quantity: number };
type CountryPricing = { countryCode: string; displayCurrency: string; displayAmountMinor: number | null; paymentCurrency: string; paymentAmountMinor: number | null; shippingMinor: number | null; enabled: boolean };
type StoreContextValue = {
  countryCode: string; setCountryCode: (code: string) => void;
  items: CartLine[]; quantity: number; addToCart: (quantity?: number) => void; updateQuantity: (quantity: number) => void; removeFromCart: () => void; clearCart: () => void;
  subtotalINR: number; subtotalDisplay: number; displayCurrency: string; hasLocalPricing: boolean; pricing: CountryPricing | null; pricingLoading: boolean;
  country: ReturnType<typeof getCountry>; formatMinor: (amountMinor: number, currency: string) => string;
};
const StoreContext = createContext<StoreContextValue | null>(null);
const CART_KEY = 'unknownbooks_cart_v1';
const COUNTRY_KEY = 'unknownbooks_country_v1';
const exponent = (currency: string) => ['JPY','KRW'].includes(currency.toUpperCase()) ? 0 : 2;
export function formatMinorAmount(amountMinor: number, currency: string) {
  const amount = amountMinor / (10 ** exponent(currency));
  try { return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: exponent(currency) }).format(amount); }
  catch { return `${currency} ${amount.toFixed(exponent(currency))}`; }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartLine[]>(() => {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]') as CartLine[]; }
    catch { localStorage.removeItem(CART_KEY); return []; }
  });
  const [countryCode, setCountryCodeState] = useState(() => localStorage.getItem(COUNTRY_KEY) || 'IN');
  const [pricing, setPricing] = useState<CountryPricing | null>(null);
  const [pricingLoading, setPricingLoading] = useState(false);
  useEffect(() => localStorage.setItem(CART_KEY, JSON.stringify(items)), [items]);
  useEffect(() => localStorage.setItem(COUNTRY_KEY, countryCode), [countryCode]);
  useEffect(() => {
    let active = true;
    setPricingLoading(true);
    fetch(`/api/store/pricing?country=${encodeURIComponent(countryCode)}`)
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (active) setPricing(data?.pricing || null); })
      .catch(() => { if (active) setPricing(null); })
      .finally(() => { if (active) setPricingLoading(false); });
    return () => { active = false; };
  }, [countryCode]);

  const setCountryCode = (code: string) => setCountryCodeState(getCountry(code).code);
  const quantity = items.reduce((total, line) => total + line.quantity, 0);
  const addToCart = (amount = 1) => setItems([{ productId: BOOK.id, quantity: Math.min(10, (items[0]?.quantity ?? 0) + amount) }]);
  const updateQuantity = (amount: number) => setItems(amount > 0 ? [{ productId: BOOK.id, quantity: Math.min(10, amount) }] : []);
  const removeFromCart = () => setItems([]);
  const hasLocalPricing = Boolean(pricing?.enabled && pricing.displayAmountMinor != null);
  const displayCurrency = hasLocalPricing && pricing ? pricing.displayCurrency : 'INR';
  const subtotalINR = quantity * BOOK.priceINR;
  const subtotalDisplay = quantity * (hasLocalPricing && pricing ? pricing.displayAmountMinor! : BOOK.priceINR * 100);
  const value = useMemo(() => ({ countryCode, setCountryCode, items, quantity, addToCart, updateQuantity, removeFromCart, clearCart: removeFromCart, subtotalINR, subtotalDisplay, displayCurrency, hasLocalPricing, pricing, pricingLoading, country: getCountry(countryCode), formatMinor: formatMinorAmount }), [countryCode, items, quantity, subtotalINR, subtotalDisplay, displayCurrency, hasLocalPricing, pricing, pricingLoading]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used inside StoreProvider');
  return context;
}
