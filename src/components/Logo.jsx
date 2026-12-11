import { Link } from "react-router-dom";

function AnimatedMark({ className = "brand-mark" }) {
  return <svg className={className} viewBox="0 0 120 120" aria-hidden="true"><g className="mark-awning"><path className="awning-left" d="M26 10H48.67L44.67 32A15.33 15.33 0 0 1 14 32Z"/><path className="awning-middle" d="M48.67 10H71.33L75.33 32A15.33 15.33 0 0 1 44.67 32Z"/><path className="awning-right" d="M71.33 10H94L106 32A15.33 15.33 0 0 1 75.33 32Z"/></g><g className="mark-cart"><path d="M22 54H33L42 90H86"/><path d="M37 64H100L91 84H43Z"/><circle cx="50" cy="102" r="6"/><circle cx="78" cy="102" r="6"/></g><g className="cart-smoke"><circle cx="39" cy="98" r="2.5"/><circle cx="35" cy="94" r="1.8"/><circle cx="41" cy="90" r="1.3"/></g><path className="mark-spark" d="m68 67 2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></svg>;
}

export default function Logo({ reversed = false, splash = false, size = "default", hero = false }) {
  const first = "Gen";
  const name = "GenBazaar";
  return <Link className={`brand ${reversed ? "brand-reversed" : ""} ${splash ? "brand-splash" : ""} ${hero ? "gb-home-hero-logo" : ""} brand-size-${size}`} to="/" aria-label={`${name} home`}>
    <AnimatedMark />
    <span className="brand-word"><b>{first}</b><span>Bazaar</span></span>
  </Link>;
}
