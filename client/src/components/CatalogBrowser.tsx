import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X, ChevronLeft, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import ProductCard from "@/components/ProductCard";
import {
  loadCatalogCategory,
  loadCatalogIndex,
  loadSearchIndex,
  productTypeLabel,
  type CatalogCategory,
  type CatalogIndex,
  type SearchProduct,
} from "@/lib/catalog";
import { searchProducts, type SearchResult } from "@/lib/search";
import { applyCatalogFilters, type SortMode } from "@/lib/catalogFilters";
import { track } from "@/lib/telemetry";

const PAGE_SIZE = 16;
const SEARCH_PAGE_SIZE = 16;
const SEARCH_DEBOUNCE_MS = 250;
/** Chip "Todo": vistas mezcladas de todos los grupos sobre el search-index. */
const ALL_GROUP = "__all__";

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
  const [currentPage, setCurrentPage] = useState(1);
  const [, setVisibleCount] = useState(PAGE_SIZE);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortMode>("default");
  const [searchVisible, setSearchVisible] = useState(SEARCH_PAGE_SIZE);
  const [modelFilter, setModelFilter] = useState("");
  const [allProducts, setAllProducts] = useState<SearchProduct[] | null>(null);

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
    if (groupSlug === ALL_GROUP) {
      setCategorySlug(null);
      return;
    }
    const group = index.groups.find((item) => item.slug === groupSlug);
    if (!group) return;
    const defaultCategory = [...group.categories].sort(
      (a, b) => b.familyCount - a.familyCount,
    )[0];
    setCategorySlug(defaultCategory?.slug ?? null);
  }, [index, groupSlug]);

  // Vista "Todo": el search-index ya trae los 2.324 productos de todos
  // los grupos (0,94 MB) y sirve para filtrar/ordenar/paginar igual.
  useEffect(() => {
    if (groupSlug !== ALL_GROUP || allProducts) return;
    let cancelled = false;
    setCategoryLoading(true);
    loadSearchIndex()
      .then((data) => {
        if (cancelled) return;
        setAllProducts(data);
        setVisibleCount(PAGE_SIZE);
        setCurrentPage(1);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setIndexError(
            error instanceof Error
              ? error.message
              : "Error al cargar todo el catálogo",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setCategoryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [groupSlug, allProducts]);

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
        setCurrentPage(1);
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
    setSearchVisible(SEARCH_PAGE_SIZE);
    setCurrentPage(1);

    const timer = window.setTimeout(async () => {
      try {
        const products = await loadSearchIndex();
        if (!cancelled) {
          const result = searchProducts(products, query);
          setSearchResult(result);
        setCurrentPage(1);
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

  // Fuente activa: una categoría o, en la vista "Todo", el search-index completo.
  const catalogSource = useMemo(
    () => (groupSlug === ALL_GROUP ? allProducts : category?.products ?? null),
    [groupSlug, allProducts, category],
  );

  // Modelos distintos de la fuente actual para el datalist del filtro.
  const modelOptions = useMemo(() => {
    if (!catalogSource) return [];
    const models = new Set<string>();
    for (const product of catalogSource) {
      for (const variant of product.variants) {
        if (variant.model) models.add(variant.model.trim());
      }
    }
    return [...models].sort(
      new Intl.Collator("es", { numeric: true, sensitivity: "base" }).compare,
    );
  }, [catalogSource]);

  const filteredProducts = useMemo(
    () =>
      catalogSource
        ? applyCatalogFilters(catalogSource, {
            availableOnly,
            modelQuery: modelFilter,
            sortBy,
          })
        : [],
    [catalogSource, availableOnly, modelFilter, sortBy],
  );

  const start = (currentPage - 1) * PAGE_SIZE;
  const visibleProducts = filteredProducts.slice(start, start + PAGE_SIZE);
  const totalPages = Math.ceil(filteredProducts.length / PAGE_SIZE);
  const isSearching = searchTerm.trim().length >= 2;

  return (
    <section id="catalogo" className="mb-8 sm:mb-12">
      <div className="mb-5 sm:mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 className="pt-1 pb-2 text-2xl sm:text-3xl font-semibold text-black dark:text-white">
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
              className="h-12 rounded-[0.77em] border-0 bg-white/85 pr-12 pl-11 text-base font-medium text-neutral-900 shadow-none ring-1 ring-black/10 placeholder:text-neutral-400 focus:bg-white focus-visible:ring-2 focus-visible:ring-neutral-900 dark:bg-neutral-950/60 dark:text-white dark:ring-white/15 dark:placeholder:text-white/40 dark:focus:bg-neutral-950 dark:focus-visible:ring-white"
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
                {searchResult.results
                  .slice(0, searchVisible)
                  .map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      eyebrow={`${productTypeLabel(product.groupSlug) ?? product.groupName} · ${product.categoryName}`}
                    />
                  ))}
              </div>
              {searchResult.total > searchVisible && (
                <div className="mt-4 flex flex-col items-center gap-2">
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Mostrando {searchVisible.toLocaleString("es-AR")} de{" "}
                    {searchResult.total.toLocaleString("es-AR")}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setSearchVisible((count) => count + SEARCH_PAGE_SIZE)
                    }
                    className="min-h-[48px] rounded-[0.77em] bg-white/85 px-4 font-semibold text-neutral-900 ring-1 ring-black/10 transition hover:bg-black/5 dark:bg-neutral-950/60 dark:text-white dark:ring-white/15 dark:hover:bg-white/10"
                  >
                    Ver más resultados
                  </Button>
                </div>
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
      ) : index && (selectedGroup || groupSlug === ALL_GROUP) ? (
        <div>
          <div
            className="mb-3 flex gap-2 overflow-x-auto pb-2 [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label="Grupos de productos"
          >
            <button
              type="button"
              onClick={() => setGroupSlug(ALL_GROUP)}
              aria-pressed={groupSlug === ALL_GROUP}
              className={`min-h-[44px] shrink-0 rounded-[0.5em] px-4 py-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 ${
                groupSlug === ALL_GROUP
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-black"
                  : "bg-white text-neutral-700 hover:bg-black/5 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-white/10"
              }`}
            >
              Todo
              <span className="ml-2 text-xs font-normal opacity-70">
                {index.familyCount.toLocaleString("es-AR")}
              </span>
            </button>
            {index.groups.map((group) => {
              const isSelected = group.slug === selectedGroup?.slug;
              return (
                <button
                  key={group.slug}
                  type="button"
                  onClick={() => setGroupSlug(group.slug)}
                  aria-pressed={isSelected}
                  className={`min-h-[44px] shrink-0 rounded-[0.5em] px-4 py-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 ${
                    isSelected
                      ? "bg-neutral-900 text-white dark:bg-white dark:text-black"
                      : "bg-white text-neutral-700 hover:bg-black/5 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-white/10"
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

          {selectedGroup && (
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
                    className={`min-h-[40px] shrink-0 rounded-[0.5em] px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 ${
                      isSelected
                        ? "bg-neutral-900 text-white dark:bg-white dark:text-black"
                        : "bg-white text-neutral-600 hover:bg-black/5 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-white/10"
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
          )}

          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h3 className="pt-1 pb-2 text-xl sm:text-2xl font-semibold text-black dark:text-white">
                {groupSlug === ALL_GROUP
                  ? "Todo el catálogo"
                  : category?.name ??
                    selectedGroup?.categories.find(
                      (item) => item.slug === categorySlug,
                    )?.name}
              </h3>
              {(category || groupSlug === ALL_GROUP) && (
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {filteredProducts.length.toLocaleString("es-AR")} productos
                  {category && category.priceNotes.length > 0 && (
                    <>
                      {" · "}
                      {category.priceNotes.join(" · ")}
                    </>
                  )}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center">
                <span className="sr-only">Ordenar productos</span>
                <select
                  value={sortBy}
                  onChange={(event) => {
                    setSortBy(event.target.value as SortMode);
                    setVisibleCount(PAGE_SIZE);
                    setCurrentPage(1);
                  }}
                  className="min-h-[44px] rounded-[0.77em] bg-white/85 px-3 text-sm font-medium text-neutral-900 ring-1 ring-black/10 dark:bg-neutral-950/60 dark:text-white dark:ring-white/15"
                >
                  <option value="default">Destacados</option>
                  <option value="name">Nombre A-Z</option>
                  <option value="price-asc">Precio: menor a mayor</option>
                  <option value="price-desc">Precio: mayor a menor</option>
                </select>
              </label>

              <div
                role="group"
                aria-label="Solo disponibles"
                className="grid grid-cols-2 gap-1 rounded-[0.77em] bg-neutral-900 p-1 dark:bg-white"
              >
                <button
                  type="button"
                  aria-pressed={availableOnly}
                  onClick={() => setAvailableOnly(true)}
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-[0.5em] px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    availableOnly
                      ? "bg-white text-black shadow dark:bg-black dark:text-white"
                      : "text-white/70 hover:text-white dark:text-black/60 dark:hover:text-black"
                  }`}
                >
                  Solo disponibles
                </button>
                <button
                  type="button"
                  aria-pressed={!availableOnly}
                  onClick={() => setAvailableOnly(false)}
                  className={`inline-flex min-h-[44px] items-center justify-center rounded-[0.5em] px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    !availableOnly
                      ? "bg-white text-black shadow dark:bg-black dark:text-white"
                      : "text-white/70 hover:text-white dark:text-black/60 dark:hover:text-black"
                  }`}
                >
                  Todos
                </button>
              </div>
            </div>
          </div>

          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative w-full sm:max-w-xs">
              <span className="sr-only">Filtrar por modelo</span>
              <input
                type="search"
                list="model-options"
                value={modelFilter}
                onChange={(event) => {
                  setModelFilter(event.target.value);
                  setVisibleCount(PAGE_SIZE);
                  setCurrentPage(1);
                }}
                placeholder="Filtrar por modelo, ej. iPhone 16"
                className="h-11 w-full rounded-[0.77em] bg-white/85 px-3 pr-10 text-sm font-medium text-neutral-900 ring-1 ring-black/10 placeholder:text-neutral-400 dark:bg-neutral-950/60 dark:text-white dark:ring-white/15 dark:placeholder:text-white/40"
              />
              <datalist id="model-options">
                {modelOptions.map((model) => (
                  <option key={model} value={model} />
                ))}
              </datalist>
              {modelFilter && (
                <button
                  type="button"
                  onClick={() => setModelFilter("")}
                  aria-label="Limpiar filtro de modelo"
                  className="absolute top-1/2 right-1 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-neutral-500 transition hover:text-black dark:text-white/60 dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </label>
            {modelFilter && (
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {filteredProducts.length.toLocaleString("es-AR")} modelos
                coincidentes
              </span>
            )}
          </div>

          {categoryLoading ? (
            <ProductSkeleton />
          ) : filteredProducts.length > 0 ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {visibleProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    eyebrow={
                      groupSlug === ALL_GROUP
                        ? [
                            productTypeLabel(
                              (product as SearchProduct).groupSlug,
                            ),
                            (product as SearchProduct).categoryName,
                          ]
                            .filter(Boolean)
                            .join(" · ") || undefined
                        : [
                            productTypeLabel(selectedGroup?.slug),
                            product.productLine ?? category?.name,
                          ]
                            .filter(Boolean)
                            .join(" · ") || undefined
                    }
                    imageLoading={index < 4 ? "eager" : "lazy"}
                  />
                ))}
              </div>

              <div className="mt-6 flex flex-col items-center gap-3">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Página {currentPage} de {totalPages} ·{" "}
                  {filteredProducts.length.toLocaleString("es-AR")} productos
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((p) => Math.max(p - 1, 1))
                    }
                    disabled={currentPage === 1}
                    className="min-h-[56px] min-w-[56px] rounded-full bg-white/85 flex items-center justify-center text-neutral-900 font-bold text-2xl ring-1 ring-black/10 transition disabled:opacity-40 disabled:cursor-not-allowed dark:bg-neutral-950/60 dark:text-white dark:ring-white/15 hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <ChevronLeft className="w-7 h-7" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(p + 1, totalPages))
                    }
                    disabled={
                      currentPage >= totalPages || totalPages === 0
                    }
                    className="min-h-[56px] min-w-[56px] rounded-full bg-white/85 flex items-center justify-center text-neutral-900 font-bold text-2xl ring-1 ring-black/10 transition disabled:opacity-40 disabled:cursor-not-allowed dark:bg-neutral-950/60 dark:text-white dark:ring-white/15 hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <ChevronRight className="w-7 h-7" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-lg text-neutral-600 dark:text-neutral-300">
                No hay productos que coincidan con los filtros.
              </p>
              {modelFilter && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => setModelFilter("")}
                >
                  Quitar filtro de modelo
                </Button>
              )}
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
