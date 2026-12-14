import { Link } from "react-router-dom";

export default function CategoryBreadcrumb({ title }) {
  return (
    <nav className="category-landing-breadcrumb" aria-label="Breadcrumb">
      <Link to="/">Home</Link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{title}</span>
    </nav>
  );
}
