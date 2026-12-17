import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function Eyebrow({ children }: { children: ReactNode }) { return <span className="eyebrow"><i />{children}</span>; }
export function SectionHeader({ eyebrow, title, body }: { eyebrow: string; title: ReactNode; body?: string }) {
  return <div className="section-header" data-reveal><Eyebrow>{eyebrow}</Eyebrow><h2>{title}</h2>{body && <p>{body}</p>}</div>;
}
export function ArrowLink({ to, children, light = false }: { to: string; children: ReactNode; light?: boolean }) {
  return <Link to={to} className={`arrow-link ${light ? 'arrow-link--light' : ''}`}><span>{children}</span><b>↗</b></Link>;
}
export function PrimaryButton({ to, children, onClick, type = 'button' }: { to?: string; children: ReactNode; onClick?: () => void; type?: 'button' | 'submit' }) {
  if (to) return <Link to={to} className="button button-primary">{children}<span>↗</span></Link>;
  return <button type={type} className="button button-primary" onClick={onClick}>{children}<span>↗</span></button>;
}
export function OutlineButton({ to, children, onClick }: { to?: string; children: ReactNode; onClick?: () => void }) {
  if (to) return <Link to={to} className="button button-outline">{children}<span>↗</span></Link>;
  return <button type="button" className="button button-outline" onClick={onClick}>{children}<span>↗</span></button>;
}
