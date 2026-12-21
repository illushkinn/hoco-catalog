import {
  hasAvailableVariant,
  normalizeText,
  type CatalogProduct,
} from "./catalog";

export type SortMode = "default" | "name" | "price-asc" | "price-desc";

export interface CatalogFilterOptions {
  availableOnly?: boolean;
  /** Texto libre: matchea contra el modelo de cualquier variante. */
  modelQuery?: string;
  sortBy?: SortMode;
}

/** Filtra por disponibilidad y por modelo (normalizado, contains). */
export function filterCatalogProducts(
  products: CatalogProduct[],
  { availableOnly = false, modelQuery = "" }: CatalogFilterOptions = {},
): CatalogProduct[] {
  const query = normalizeText(modelQuery.trim());
  let list = availableOnly
    ? products.filter(hasAvailableVariant)
    : products;

  if (query) {
    list = list.filter((product) =>
      product.variants.some((variant) =>
        normalizeText(variant.model ?? "").includes(query),
      ),
    );
  }

  return list;
}

/** Ordena una copia; "default" respeta el orden del catálogo. */
export function sortCatalogProducts(
  products: CatalogProduct[],
  sortBy: SortMode = "default",
): CatalogProduct[] {
  if (sortBy === "default") return products;
  const sorted = [...products];
  if (sortBy === "name") {
    sorted.sort((a, b) => a.name.localeCompare(b.name, "es"));
  } else if (sortBy === "price-asc") {
    sorted.sort((a, b) => a.priceFrom - b.priceFrom);
  } else if (sortBy === "price-desc") {
    sorted.sort((a, b) => b.priceFrom - a.priceFrom);
  }
  return sorted;
}

/** Filtro + orden en un paso, como lo consume el catálogo. */
export function applyCatalogFilters(
  products: CatalogProduct[],
  options: CatalogFilterOptions = {},
): CatalogProduct[] {
  return sortCatalogProducts(
    filterCatalogProducts(products, options),
    options.sortBy,
  );
}
