import { Link } from "react-router-dom";

function GoldenStoreCartMark() {
  return <svg className="brand-golden-mark" viewBox="0 0 120 120" aria-hidden="true">
    <path d="M26 10H48.67L44.67 32A15.33 15.33 0 0 1 14 32Z" fill="#4A5A3A" />
    <path d="M48.67 10H71.33L75.33 32A15.33 15.33 0 0 1 44.67 32Z" fill="var(--brand-mrt)" />
    <path d="M71.33 10H94L106 32A15.33 15.33 0 0 1 75.33 32Z" fill="#4A5A3A" />
    <path d="M22 54H33L42 90H86" fill="none" stroke="#121212" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M37 64H100L91 84H43Z" fill="#121212" stroke="#121212" strokeWidth="4" strokeLinejoin="round" />
    <circle cx="50" cy="102" r="6" fill="#121212" />
    <circle cx="78" cy="102" r="6" fill="#121212" />
    <path d="m68 67 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#C98D67" />
  </svg>;
}

export default function Logo({ size = "default", hero = false, navbar = false, className = "", to = "/", ariaLabel }) {
  const name = "DailyMrt";
  return <Link className={`brand brand-golden ${hero ? "gb-home-hero-logo" : ""} ${navbar ? "brand-navbar" : ""} ${className}`} to={to} aria-label={ariaLabel || `${name} home`}>
    <GoldenStoreCartMark />
    <span className="brand-word"><span className="brand-name"><span className="brand-daily">Daily</span><span className="brand-mrt">Mrt</span></span></span>
  </Link>;
}
