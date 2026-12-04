import { apiRequest } from './api.js';

const STORE_ID = encodeURIComponent(import.meta.env.VITE_STORE_ID || '1');
const STORE_PRODUCTS_PATH = `/stores/${STORE_ID}/products`;
const BACKEND_ORIGIN = new URL(import.meta.env.VITE_API_URL || 'http://localhost:8000').origin;

function normalizeProduct(product) {
  if (!product?.variants) return product;
  return {
    ...product,
    variants: product.variants.map((variant) => ({
      ...variant,
      images: (variant.images || []).map((image) => ({
        ...image,
        url: image.url ? new URL(image.url, `${BACKEND_ORIGIN}/`).toString() : image.url,
      })),
    })),
  };
}

/** Laravel Resource collections are wrapped in `data`; index is also paginated. */
export async function getProducts() {
  const firstPage = await apiRequest(STORE_PRODUCTS_PATH);
  const products = Array.isArray(firstPage?.data) ? firstPage.data.map(normalizeProduct) : [];
  const lastPage = Number(firstPage?.meta?.last_page || 1);

  for (let page = 2; page <= lastPage; page += 1) {
    const result = await apiRequest(`${STORE_PRODUCTS_PATH}?page=${page}`);
    if (Array.isArray(result?.data)) products.push(...result.data.map(normalizeProduct));
  }

  return products;
}

/** Laravel single Resources use the same `data` envelope. */
export async function getProduct(productId) {
  const result = await apiRequest(`${STORE_PRODUCTS_PATH}/${encodeURIComponent(productId)}`);
  return normalizeProduct(result?.data ?? result);
}
