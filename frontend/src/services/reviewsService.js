import { apiRequest, getApiUrl } from "./api.js";

export async function getProductReviews(productId) {
  const result = await apiRequest(`/reviews/products/${encodeURIComponent(productId)}`);
  return {
    ...result,
    items: (Array.isArray(result?.items) ? result.items : []).map((review) => ({
      ...review,
      photos: (Array.isArray(review.photoKeys) ? review.photoKeys : []).map((key) =>
        getApiUrl(`/reviews/photos/${encodeURIComponent(key)}`)),
    })),
  };
}

export function getEligibleReviewOrderItems(productId) {
  return apiRequest(
    `/reviews/products/${encodeURIComponent(productId)}/eligible-order-items`,
    { authenticated: true },
  );
}

export function submitProductReview(productId, review) {
  const body = new FormData();
  body.set("orderItemId", review.orderItemId);
  body.set("rating", String(review.rating));
  body.set("text", review.text);
  review.photos.forEach((photo) => body.append("photos", photo));
  return apiRequest(`/reviews/products/${encodeURIComponent(productId)}`, {
    method: "POST",
    body,
    authenticated: true,
  }).then((result) => ({
    ...result,
    photos: (Array.isArray(result?.photoKeys) ? result.photoKeys : []).map((key) =>
      getApiUrl(`/reviews/photos/${encodeURIComponent(key)}`)),
  }));
}
