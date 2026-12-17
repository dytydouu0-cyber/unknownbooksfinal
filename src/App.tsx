import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import SiteLayout from './components/SiteLayout';
import MotionProvider from './components/MotionProvider';
import SeoManager from './components/SeoManager';
import Home from './pages/Home';
import Shop from './pages/Shop';
import Product from './pages/Product';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Contact from './pages/Contact';
import Admin from './pages/Admin';
import { AccountPage, InfoPage, OrderConfirmation, TrackingPage } from './pages/InfoPages';
import './styles/global.css';

function NotFound() {
  return <div className="not-found"><span className="eyebrow">404 / PAGE NOT FOUND</span><h1>LOST IN THE<br /><em>CHAPTERS.</em></h1><a href="/" className="button button-primary">RETURN HOME <span>↗</span></a></div>;
}

export default function App() {
  return <BrowserRouter><StoreProvider><MotionProvider /><SeoManager /><Routes>
    <Route element={<SiteLayout />}>
      <Route path="/" element={<Home />} />
      <Route path="/shop" element={<Shop />} />
      <Route path="/product/beyond-money" element={<Product />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/order-confirmation" element={<OrderConfirmation />} />
      <Route path="/about" element={<InfoPage page="about" />} />
      <Route path="/philosophy" element={<InfoPage page="philosophy" />} />
      <Route path="/shipping" element={<InfoPage page="shipping" />} />
      <Route path="/returns" element={<InfoPage page="returns" />} />
      <Route path="/privacy" element={<InfoPage page="privacy" />} />
      <Route path="/terms" element={<InfoPage page="terms" />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/account" element={<AccountPage />} />
      <Route path="/track" element={<TrackingPage />} />
      <Route path="/login" element={<Navigate to="/account" replace />} />
      <Route path="/register" element={<Navigate to="/account" replace />} />
    </Route>
    <Route path="/admin" element={<Admin />} />
    <Route path="*" element={<NotFound />} />
  </Routes></StoreProvider></BrowserRouter>;
}
