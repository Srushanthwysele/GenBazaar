import { Star, StarHalf } from "lucide-react";

export default function RatingStars({ rating, size = 12, className = "" }) {
  const score = Math.max(0, Math.min(5, Number(rating) || 0));
  return (
    <span className={className} aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => {
        const fill = score - index;
        if (fill >= 0.75) return <Star key={index} size={size} fill="currentColor" />;
        if (fill >= 0.25) return <StarHalf key={index} size={size} fill="currentColor" />;
        return <Star key={index} size={size} fill="none" />;
      })}
    </span>
  );
}
