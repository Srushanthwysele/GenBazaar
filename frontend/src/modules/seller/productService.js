import { apiRequest, resolveApiAssetUrl } from "../../services/api.js";
import { getProductCategories } from "../../services/productService.js";

export function getSellerProducts() {
  return apiRequest("/seller/products", { authenticated: true });
}

export function getSellerProductCategories() {
  return getProductCategories();
}

export function createSellerProduct(input) {
  return apiRequest("/seller/products", {
    method: "POST",
    body: input,
    authenticated: true,
  });
}

export function updateSellerProduct(productId, input) {
  return apiRequest(`/seller/products/${encodeURIComponent(productId)}`, {
    method: "PATCH",
    body: input,
    authenticated: true,
  });
}

export function setSellerProductStatus(productId, status) {
  return apiRequest(`/seller/products/${encodeURIComponent(productId)}/status`, {
    method: "PATCH",
    body: { status },
    authenticated: true,
  });
}

export function archiveSellerProduct(productId) {
  return apiRequest(`/seller/products/${encodeURIComponent(productId)}/archive`, {
    method: "PATCH",
    authenticated: true,
  });
}

export async function uploadSellerProductImages(files, onUploadProgress) {
  const body = new FormData();
  files.forEach((file) => body.append("files", file));
  const uploaded = await apiRequest("/media/products", {
    method: "POST",
    body,
    authenticated: true,
    onUploadProgress,
  });
  return uploaded.map((image) => ({
    url: image.url,
    src: resolveApiAssetUrl(image.url),
  }));
}

export function mapSellerProduct(product) {
  const images = Array.isArray(product.images) ? product.images : [];
  const photos = images.map((image) => ({
    id: image.id,
    name: image.altText || product.name,
    url: image.url,
    src: resolveApiAssetUrl(image.url),
  }));
  const quantity = product.inventory?.quantity ?? 0;
  const availableQuantity =
    product.inventory?.availableQuantity ??
    Math.max(0, quantity - (product.inventory?.reserved ?? 0));
  return {
    id: product.id,
    sellerId: product.sellerId,
    sellerName: product.sellerName || "",
    name: product.name,
    description: product.description || "",
    categoryId: product.categoryId,
    subcategory: product.subcategory || "",
    brand: product.brand || "",
    photos,
    primaryPhotoId: photos[0]?.id || "",
    mrp: product.mrp ?? "",
    sellingPrice: product.price,
    quantity,
    availableQuantity,
    productCode: product.productCode || "",
    lowStockAlert: product.lowStockAlert ?? "",
    productAttributes: product.productAttributes || "",
    fashionAttributes: product.fashionAttributes || {},
    reviewReason: product.reviewReason || "",
    status: String(product.status || "").toLowerCase(),
  };
}

export function mapSellerProductCategories(categories) {
  const childrenByParent = new Map();
  for (const category of categories) {
    if (!category.parentId) continue;
    const children = childrenByParent.get(category.parentId) || [];
    children.push(category);
    childrenByParent.set(category.parentId, children);
  }
  return categories
    .filter((category) => !category.parentId)
    .map((category) => {
      const children = childrenByParent.get(category.id) || [];
      return {
        ...category,
        subcategories: children.map((child) => child.name),
        childCategories: children,
      };
    });
}

export function getSellerProductCategoryId(category, subcategory) {
  const child = category?.childCategories?.find((item) => item.name === subcategory);
  return child?.id || category?.id;
}

export function getSellerParentCategoryId(category, subcategory) {
  const child = category?.childCategories?.find((item) => item.name === subcategory);
  return child ? category.id : null;
}

export function isSellerFashionCategory(category) {
  const slug = category?.slug || "";
  return /^fashion-/i.test(slug) || slug === "kids-baby";
}
