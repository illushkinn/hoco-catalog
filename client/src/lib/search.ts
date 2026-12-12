import { normalizeText, type SearchProduct } from "./catalog";

export interface SearchResult {
  results: SearchProduct[];
  total: number;
}

/**
 * Búsqueda por modelo, nombre, categoría o SKU.
 * Todos los términos deben aparecer. Se prioriza lo que coincide en el
 * nombre del producto y luego en los modelos de sus variantes.
 */
export function searchProducts(
  products: SearchProduct[],
  query: string,
  limit = 60,
): SearchResult {
  const tokens = normalizeText(query).split(" ").filter(Boolean);
  if (tokens.length === 0) return { results: [], total: 0 };

  const scored: Array<{ product: SearchProduct; score: number }> = [];

  for (const product of products) {
    const haystack = product.searchText;
    const name = normalizeText(product.name);
    const models = normalizeText(
      product.variants.map((variant) => variant.model).join(" "),
    );

    let score = 0;
    let matches = true;

    for (const token of tokens) {
      if (!haystack.includes(token)) {
        matches = false;
        break;
      }
      if (name.includes(token)) score += 4;
      if (models.includes(token)) score += 3;
    }

    if (matches) scored.push({ product, score });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score || a.product.name.localeCompare(b.product.name),
  );

  return {
    results: scored.slice(0, limit).map((entry) => entry.product),
    total: scored.length,
  };
}
