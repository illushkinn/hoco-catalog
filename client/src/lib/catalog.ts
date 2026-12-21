/**
 * Tipos y carga del catálogo público generado por
 * scripts/build-catalog-public.ts.
 *
 * Los JSON se piden por red (no se importan) para no inflar el bundle:
 * el catálogo completo pesa ~2.3 MB y solo se carga lo que se navega.
 */

export type VariantStatus = "available" | "out_of_stock";

export interface CatalogVariant {
  sku: string;
  model: string;
  color: string | null;
  label: string | null;
  price: number;
  status: VariantStatus;
}

export interface CatalogProduct {
  id: string;
  slug: string;
  name: string;
  displayName: string;
  productLine: string | null;
  brand: string | null;
  priceFrom: number;
  priceTo: number;
  priceNote: string | null;
  status: VariantStatus;
  image: string | null;
  images: string[];
  /** Foto de la categoría cuando el producto no tiene foto propia. */
  fallbackImage?: string | null;
  imageIsFallback?: boolean;
  variants: CatalogVariant[];
}

export interface CatalogCategorySummary {
  slug: string;
  name: string;
  sourceName: string;
  familyCount: number;
  variantCount: number;
  imageCount: number;
  image: string | null;
  priceNotes: string[];
}

export interface CatalogGroup {
  slug: string;
  name: string;
  familyCount: number;
  variantCount: number;
  categories: CatalogCategorySummary[];
}

export interface CatalogIndex {
  currency: "USD";
  generatedAt: string | null;
  familyCount: number;
  variantCount: number;
  groups: CatalogGroup[];
}

export interface CatalogCategory {
  slug: string;
  name: string;
  group: string;
  groupName: string;
  priceNotes: string[];
  products: CatalogProduct[];
}

export interface SearchProduct extends CatalogProduct {
  categorySlug: string;
  categoryName: string;
  groupSlug: string;
  groupName: string;
  searchText: string;
}

type RawSearchVariant = [
  sku: string,
  model: string,
  color: string | null,
  label: string | null,
  price: number,
  status: VariantStatus,
];

interface RawSearchProduct {
  i: string;
  n: string;
  l: string | null;
  b: string | null;
  c: string;
  cn: string;
  g: string;
  gn: string;
  p: number;
  q: number;
  t: VariantStatus;
  im: string | null;
  fb: string | null;
  pn: string | null;
  v: RawSearchVariant[];
}

const cache = new Map<string, Promise<unknown>>();

async function fetchJson<T>(url: string): Promise<T> {
  const cached = cache.get(url) as Promise<T> | undefined;
  if (cached) return cached;

  const request = fetch(url).then(async (response) => {
    if (!response.ok) {
      throw new Error(`No se pudo cargar ${url} (${response.status})`);
    }
    return (await response.json()) as T;
  });

  cache.set(url, request);
  request.catch(() => cache.delete(url));
  return request;
}

export const loadCatalogIndex = () =>
  fetchJson<CatalogIndex>("/catalog/index.json");

export const loadCatalogCategory = (slug: string) =>
  fetchJson<CatalogCategory>(`/catalog/categories/${slug}.json`);

/**
 * Quita acentos, pasa a minúsculas y reemplaza separadores por espacios.
 * "iPhone 16 Pro" → "iphone 16 pro"; "USB-C" → "usb c".
 */
export const normalizeText = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function decodeSearchProduct(raw: RawSearchProduct): SearchProduct {
  const variants: CatalogVariant[] = raw.v.map(
    ([sku, model, color, label, price, status]) => ({
      sku,
      model,
      color,
      label,
      price,
      status,
    }),
  );

  const product: SearchProduct = {
    id: raw.i,
    slug: raw.i,
    name: raw.n,
    displayName: raw.n,
    productLine: raw.l,
    brand: raw.b,
    priceFrom: raw.p,
    priceTo: raw.q,
    priceNote: raw.pn,
    status: raw.t,
    image: raw.im,
    images: raw.im ? [raw.im] : [],
    fallbackImage: raw.fb ?? null,
    imageIsFallback: !raw.im && !!raw.fb,
    variants,
    categorySlug: raw.c,
    categoryName: raw.cn,
    groupSlug: raw.g,
    groupName: raw.gn,
    searchText: "",
  };

  const models = [...new Set(variants.map((variant) => variant.model))];
  const skus = variants.map((variant) => variant.sku);
  product.searchText = normalizeText(
    [
      product.name,
      product.productLine,
      product.brand,
      product.categoryName,
      product.groupName,
      ...models,
      ...skus,
    ]
      .filter(Boolean)
      .join(" "),
  );

  return product;
}

export async function loadSearchIndex(): Promise<SearchProduct[]> {
  const raw = await fetchJson<{ products: RawSearchProduct[] }>(
    "/catalog/search-index.json",
  );
  return raw.products.map(decodeSearchProduct);
}

export const hasAvailableVariant = (product: CatalogProduct): boolean =>
  product.variants.some((variant) => variant.status === "available");

const GROUP_TYPE_LABELS: Record<string, string> = {
  fundas: "Funda",
  vidrios: "Vidrio templado",
  tablets: "Tablet",
  cargadores: "Cargador",
  mallas: "Malla",
  magsafe: "MagSafe",
};

/** Etiqueta singular del tipo de producto a partir del slug del grupo. */
export const productTypeLabel = (groupSlug?: string | null): string | null =>
  groupSlug ? (GROUP_TYPE_LABELS[groupSlug] ?? null) : null;

export const defaultVariant = (product: CatalogProduct): CatalogVariant | null =>
  product.variants.find((variant) => variant.status === "available") ??
  product.variants[0] ??
  null;
