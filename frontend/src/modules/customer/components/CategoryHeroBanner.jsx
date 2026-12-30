import { Link } from "react-router-dom";

export default function CategoryHeroBanner({ hero }) {
  return (
    <section className="category-hero-banner" aria-labelledby="category-hero-title">
      <div className="category-hero-copy">
        <span className="eyebrow">{hero.eyebrow}</span>
        <h1 id="category-hero-title">{hero.title}</h1>
        <h2>{hero.subtitle}</h2>
        <p>{hero.description}</p>
        <Link className="button primary category-hero-action" to={hero.actionHref}>{hero.actionLabel}</Link>
      </div>
      <div className="category-hero-gallery" aria-label={`${hero.title} collection`}>
        {hero.images.map((image, index) => (
          <div className={`category-hero-image ${image.className}`} key={`${image.src}-${index}`}>
            <img src={image.src} alt={image.alt} fetchPriority={image.className === "is-primary" ? "high" : "auto"} />
          </div>
        ))}
      </div>
    </section>
  );
}
