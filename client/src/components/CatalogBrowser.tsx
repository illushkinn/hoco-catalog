import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import ProductCard from "@/components/ProductCard";
import {
  hasAvailableVariant,
  loadCatalogCategory,
  loadCatalogIndex,
  loadSearchIndex,
  type CatalogCategory,
  type CatalogIndex,
} from "@/lib/catalog";
import { searchProducts, type SearchResult } from "@/lib/search";
import { track } from "@/lib/telemetry";

const PAGE_SIZE = 48;
const SEARCH_DEBOUNCE_MS = 250;

interface CatalogBrowserProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}

export default function CatalogBrowser({
  searchTerm,
  setSearchTerm,
}: CatalogBrowserProps) {
  const [index, setIndex] = useState<CatalogIndex | null>(null);
  const [indexError, setIndexError] = useState<string | null>(null);
  const [groupSlug, setGroupSlug] = useState<string | null>(null);
  const [categorySlug, setCategorySlug] = useState<string | null>(null);
  const [category, setCategory] = useState<CatalogCategory | null>(null);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [availableOnly, setAvailableOnly] = useState(false);

  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadCatalogIndex()
      .then((data) => {
        if (!cancelled) setIndex(data);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setIndexError(
            error instanceof Error ? error.message : "Error al cargar el catálogo",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedGroup = useMemo(
    () => index?.groups.find((group) => group.slug === groupSlug) ?? null,
    [index, groupSlug],
  );

  // Al cargar el índice o cambiar de grupo, elegir la categoría con más productos.
  // Grupo inicial: el primero del índice (Fundas) para que el catálogo
  // cargue sin interacción previa.
  useEffect(() => {
    if (index && !groupSlug) {
      setGroupSlug(index.groups[0]?.slug ?? null);
    }
  }, [index, groupSlug]);

  useEffect(() => {
    if (!index || !groupSlug) return;
    const group = index.groups.find((item) => item.slug === groupSlug);
    if (!group) return;
    const defaultCategory = [...group.categories].sort(
      (a, b) => b.familyCount - a.familyCount,
    )[0];
    setCategorySlug(defaultCategory?.slug ?? null);
  }, [index, groupSlug]);

  useEffect(() => {
    if (!categorySlug) {
      setCategory(null);
      return;
    }

    let cancelled = false;
    setCategoryLoading(true);
    setCategory(null);

    loadCatalogCategory(categorySlug)
      .then((data) => {
        if (cancelled) return;
        setCategory(data);
        setVisibleCount(PAGE_SIZE);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setIndexError(
            error instanceof Error ? error.message : "Error al cargar la categoría",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setCategoryLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [categorySlug]);

  useEffect(() => {
    if (!category) return;
    track("catalog_view", {
      group: category.group,
      category: category.slug,
      name: category.name,
      count: category.products.length,
    });
  }, [category]);

  useEffect(() => {
    const query = searchTerm.trim();
    if (query.length < 2) {
      setSearchResult(null);
      setSearchLoading(false);
      setSearchError(null);
      return;
    }

    let cancelled = false;
    setSearchLoading(true);
    setSearchError(null);

    const timer = window.setTimeout(async () => {
      try {
        const products = await loadSearchIndex();
        if (!cancelled) {
          const result = searchProducts(products, query);
          setSearchResult(result);
          if (result.total === 0) {
            track("search_zero", { query, results: 0 });
          } else {
            track("search", { query, results: result.total });
          }
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setSearchError(
            error instanceof Error
              ? error.message
              : "No se pudo cargar la búsqueda",
          );
        }
      } finally {
        if (!cancelled) setSearchLoading(false);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchTerm]);

  const filteredProducts = useMemo(() => {
    if (!category) return [];
    return availableOnly
      ? category.products.filter(hasAvailableVariant)
      : category.products;
  }, [category, availableOnly]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const isSearching = searchTerm.trim().length >= 2;

  return (
    <section id="catalogo" className="mb-8 sm:mb-12">
      <div className="mb-5 sm:mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-2xl sm:text-3xl font-semibold text-black dark:text-white">
            Catálogo mayorista
          </h2>
          {index && (
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              {index.familyCount.toLocaleString("es-AR")} productos · precios en USD
            </p>
          )}
        </div>

        <div className="w-full sm:max-w-md">
          <label htmlFor="catalog-search" className="sr-only">
            Buscar productos por modelo, nombre o SKU
          </label>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400 w-5 h-5" />
            <Input
              id="catalog-search"
              type="search"
              placeholder="Buscá por modelo, ej. iPhone 16"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="pl-12 pr-12 py-5 bg-gray-50 dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 focus:bg-white dark:focus:bg-black focus:ring-0 focus:border-neutral-900 dark:focus:border-white transition-all text-base font-medium text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-2 top-1/2 flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full text-neutral-500 hover:text-black dark:hover:text-white focus-visible:ring-2 focus-visible:ring-offset-2"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {indexError && (
        <div className="rounded-[0.77em] border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          <p>{indexError}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => window.location.reload()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {isSearching ? (
        <div>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-neutral-600 dark:text-neutral-300" aria-live="polite">
              {searchLoading
                ? "Buscando…"
                : searchResult
                  ? `${searchResult.total.toLocaleString("es-AR")} resultados para “${searchTerm.trim()}”`
                  : "Escribe al menos dos letras para buscar"}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSearchTerm("")}
            >
              <X className="mr-1 w-4 h-4" />
              Limpiar búsqueda
            </Button>
          </div>

          {searchError && (
            <p className="mb-4 text-sm text-red-600 dark:text-red-400">
              {searchError}
            </p>
          )}

          {searchLoading ? (
            <ProductSkeleton />
          ) : searchResult && searchResult.results.length > 0 ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {searchResult.results.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    eyebrow={`${product.groupName} · ${product.categoryName}`}
                  />
                ))}
              </div>
              {searchResult.total > searchResult.results.length && (
                <p className="mt-4 text-center text-sm text-neutral-500 dark:text-neutral-400">
                  Mostrando {searchResult.results.length} de{" "}
                  {searchResult.total.toLocaleString("es-AR")}. Afinate la
                  búsqueda para ver más.
                </p>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-lg text-neutral-600 dark:text-neutral-300">
                No encontramos productos para “{searchTerm.trim()}”.
              </p>
              <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
                Probá con el modelo del teléfono, por ejemplo “iPhone 16” o
                “S24”.
              </p>
            </div>
          )}
        </div>
      ) : index && selectedGroup ? (
        <div>
          <div
            className="mb-3 flex gap-2 overflow-x-auto pb-2 [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label="Grupos de productos"
          >
            {index.groups.map((group) => {
              const isSelected = group.slug === selectedGroup.slug;
              return (
                <button
                  key={group.slug}
                  type="button"
                  onClick={() => setGroupSlug(group.slug)}
                  aria-pressed={isSelected}
                  className={`min-h-[44px] shrink-0 rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 ${
                    isSelected
                      ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black"
                      : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
                  }`}
                >
                  {group.name}
                  <span className="ml-2 text-xs font-normal opacity-70">
                    {group.familyCount}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            className="mb-5 flex gap-2 overflow-x-auto pb-2 [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label={`Categorías de ${selectedGroup.name}`}
          >
            {selectedGroup.categories.map((item) => {
              const isSelected = item.slug === categorySlug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => setCategorySlug(item.slug)}
                  aria-pressed={isSelected}
                  className={`min-h-[40px] shrink-0 rounded-full border px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 ${
                    isSelected
                      ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black"
                      : "border-neutral-300 bg-white text-neutral-600 hover:border-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
                  }`}
                >
                  {item.name}
                  <span className="ml-1.5 text-[11px] opacity-60">
                    {item.familyCount}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h3 className="text-xl sm:text-2xl font-semibold text-black dark:text-white">
                {category?.name ?? selectedGroup.categories.find((item) => item.slug === categorySlug)?.name}
              </h3>
              {category && (
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {filteredProducts.length.toLocaleString("es-AR")} productos
                  {category.priceNotes.length > 0 && (
                    <>
                      {" · "}
                      {category.priceNotes.join(" · ")}
                    </>
                  )}
                </p>
              )}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(event) => setAvailableOnly(event.target.checked)}
                className="h-4 w-4 accent-neutral-900"
              />
              Solo disponibles
            </label>
          </div>

          {categoryLoading ? (
            <ProductSkeleton />
          ) : category && filteredProducts.length > 0 ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {visibleProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    eyebrow={product.productLine ?? category.name}
                    imageLoading={index < 4 ? "eager" : "lazy"}
                  />
                ))}
              </div>

              <div className="mt-6 flex flex-col items-center gap-3">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Mostrando {visibleProducts.length.toLocaleString("es-AR")} de{" "}
                  {filteredProducts.length.toLocaleString("es-AR")}
                </p>
                {visibleCount < filteredProducts.length && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                    className="min-h-[48px] border-black text-black dark:border-white dark:text-white"
                  >
                    Cargar más
                  </Button>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-lg text-neutral-600 dark:text-neutral-300">
                No hay productos disponibles en esta categoría.
              </p>
              {availableOnly && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => setAvailableOnly(false)}
                >
                  Ver productos sin stock
                </Button>
              )}
            </div>
          )}
        </div>
      ) : (
        <ProductSkeleton />
      )}
    </section>
  );
}

function ProductSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <div key={index} className="flex flex-col gap-2">
          <div className="aspect-[3/4] animate-pulse rounded-[0.77em] bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        </div>
      ))}
    </div>
  );
}
