import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { isDatabaseProductId } from "../../../services/catalogueMapper";
import { hasApiSession } from "../../../services/api";
import {
  getEligibleReviewOrderItems,
  getProductReviews,
  submitProductReview,
} from "../../../services/reviewsService";
import RatingStars from "./RatingStars";
import "./ProductReviews.css";

const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function ReviewStars({ rating }) {
  return (
    <span className="product-review-stars" aria-label={`${rating} out of 5 stars`}>
      <RatingStars rating={rating} size={15} />
    </span>
  );
}

function formatReviewDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(date);
}

export default function ProductReviews({ product, user }) {
  const productId = String(product.id);
  const isDatabaseProduct = isDatabaseProductId(productId);
  const [reviewResult, setReviewResult] = useState(null);
  const [reviewLoadError, setReviewLoadError] = useState(false);
  const [eligibleItems, setEligibleItems] = useState([]);
  const [eligibilityChecked, setEligibilityChecked] = useState(false);
  const [eligibilityError, setEligibilityError] = useState(false);
  const [orderItemId, setOrderItemId] = useState("");
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState([]);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setReviewResult(isDatabaseProduct ? null : { averageRating: 0, ratingCount: 0, items: [] });
    setReviewLoadError(false);
    if (!isDatabaseProduct) return undefined;
    getProductReviews(productId)
      .then((result) => {
        if (active) setReviewResult(result);
      })
      .catch(() => {
        if (active) setReviewLoadError(true);
      });
    return () => { active = false; };
  }, [isDatabaseProduct, productId]);

  useEffect(() => {
    let active = true;
    setEligibleItems([]);
    setOrderItemId("");
    setEligibilityError(false);
    setEligibilityChecked(false);
    if (!isDatabaseProduct || user?.role !== "customer" || !hasApiSession()) {
      return undefined;
    }
    getEligibleReviewOrderItems(productId)
      .then((items) => {
        if (!active) return;
        const eligible = Array.isArray(items) ? items : [];
        setEligibleItems(eligible);
        setOrderItemId(eligible[0]?.id || "");
        setEligibilityChecked(true);
      })
      .catch(() => {
        if (active) {
          setEligibilityError(true);
          setEligibilityChecked(true);
        }
      });
    return () => { active = false; };
  }, [isDatabaseProduct, productId, user?.role]);

  async function submitReview(event) {
    event.preventDefault();
    if (submitting || !orderItemId || !rating || !text.trim()) return;
    setSubmitting(true);
    setSubmitError("");
    setSubmitSuccess("");
    try {
      const submitted = await submitProductReview(productId, {
        orderItemId,
        rating,
        text: text.trim(),
        photos,
      });
      setReviewResult((current) => ({
        averageRating: current?.ratingCount
          ? ((current.averageRating * current.ratingCount) + submitted.rating) / (current.ratingCount + 1)
          : submitted.rating,
        ratingCount: (current?.ratingCount || 0) + 1,
        items: [submitted, ...(current?.items || [])],
      }));
      setEligibleItems((items) => items.filter((item) => item.id !== orderItemId));
      setOrderItemId("");
      setRating(0);
      setText("");
      setPhotos([]);
      setSubmitSuccess("Your verified-purchase review has been submitted.");
    } catch (error) {
      setSubmitError(error?.status === 403
        ? "A delivered purchase of this product is required to submit a review."
        : "Your review could not be submitted. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function choosePhotos(event) {
    const selected = Array.from(event.target.files || []);
    const invalid = selected.find((photo) => !PHOTO_TYPES.has(photo.type) || photo.size > MAX_PHOTO_BYTES);
    if (selected.length > MAX_PHOTOS || invalid) {
      setSubmitError(`Choose up to ${MAX_PHOTOS} JPG, PNG or WebP photos, each under 5 MB.`);
      setPhotos([]);
      event.target.value = "";
      return;
    }
    setSubmitError("");
    setPhotos(selected);
  }

  const reviews = reviewResult?.items || [];
  return (
    <section className="product-reviews" aria-labelledby={`product-reviews-${productId}`}>
      <div className="product-reviews-heading">
        <div>
          <span className="eyebrow">Customer feedback</span>
          <h2 id={`product-reviews-${productId}`}>Ratings &amp; Reviews</h2>
        </div>
        {reviewResult?.ratingCount > 0 && (
          <div className="product-reviews-summary">
            <ReviewStars rating={reviewResult.averageRating} />
            <strong>{reviewResult.averageRating.toFixed(1)} / 5</strong>
            <span>{new Intl.NumberFormat("en-IN").format(reviewResult.ratingCount)} reviews</span>
          </div>
        )}
      </div>

      {reviewLoadError
        ? <p className="product-reviews-message" role="alert">Reviews are temporarily unavailable.</p>
        : !reviewResult
          ? <p className="product-reviews-message" role="status">Loading reviews…</p>
          : reviews.length
            ? <div className="product-review-list">
              {reviews.map((review) => (
                <article className="product-review" key={review.id}>
                  <div className="product-review-meta">
                    <ReviewStars rating={review.rating} />
                    <strong>{review.rating} / 5</strong>
                    <span className="product-review-verified">Verified buyer</span>
                    {formatReviewDate(review.createdAt) && <time dateTime={review.createdAt}>{formatReviewDate(review.createdAt)}</time>}
                  </div>
                  <p>{review.text}</p>
                  {review.photos?.length > 0 && (
                    <div className="product-review-photos">
                      {review.photos.map((photo) => <a href={photo} key={photo} target="_blank" rel="noreferrer"><img src={photo} alt="Customer-submitted product photo" loading="lazy" /></a>)}
                    </div>
                  )}
                </article>
              ))}
            </div>
            : <p className="product-reviews-message">No reviews yet.</p>}

      {reviewResult && isDatabaseProduct && (
        <div className="product-review-form-area">
          {!user
            ? <p>Have you bought this product? <Link to="/login/customer">Sign in</Link> to check your review eligibility.</p>
            : user.role !== "customer"
              ? <p>Only customers can submit product reviews.</p>
              : !hasApiSession()
                ? <p>Sign in with your customer account to check completed purchases eligible for review.</p>
                : eligibilityError
                  ? <p role="alert">We could not check review eligibility right now.</p>
                  : !eligibilityChecked
                    ? <p role="status">Checking eligible purchases…</p>
                    : eligibleItems.length
                      ? <form className="product-review-form" onSubmit={submitReview}>
                        <h3>Review a purchase</h3>
                        {eligibleItems.length > 1 && <label>
                          Purchased item
                          <select value={orderItemId} onChange={(event) => setOrderItemId(event.target.value)} required>
                            {eligibleItems.map((item) => <option value={item.id} key={item.id}>{item.productName}{item.variantName ? ` — ${item.variantName}` : ""}</option>)}
                          </select>
                        </label>}
                        <fieldset className="product-review-rating-input">
                          <legend>Your rating</legend>
                          {Array.from({ length: 5 }, (_, index) => {
                            const value = index + 1;
                            return <button type="button" key={value} aria-label={`${value} star${value === 1 ? "" : "s"}`} aria-pressed={rating === value} onClick={() => setRating(value)}><Star size={24} fill={value <= rating ? "currentColor" : "none"} /></button>;
                          })}
                        </fieldset>
                        <label>
                          Your review
                          <textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={2000} required rows={4} />
                        </label>
                        <label>
                          Product photos (optional)
                          <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={choosePhotos} />
                        </label>
                        {photos.length > 0 && <p className="product-review-photo-count">{photos.length} photo{photos.length === 1 ? "" : "s"} selected</p>}
                        {submitError && <p className="product-review-error" role="alert">{submitError}</p>}
                        {submitSuccess && <p className="product-review-success" role="status">{submitSuccess}</p>}
                        <button className="button primary" type="submit" disabled={submitting || !rating || !text.trim() || !orderItemId}>
                          {submitting ? "Submitting…" : "Submit review"}
                        </button>
                      </form>
                      : <p>Reviews are available to customers with a delivered, paid purchase of this product.</p>}
        </div>
      )}
    </section>
  );
}
