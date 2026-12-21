import { Button } from "@/components/ui/button";
import { ShoppingCart, ImageOff } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { formatPriceRangeUSD, formatPriceUSD } from "@/components/priceUtils";
import {
  defaultVariant,
  hasAvailableVariant,
  type CatalogProduct,
  type CatalogVariant,
} from "@/lib/catalog";
import { track } from "@/lib/telemetry";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";

const Lightbox = lazy(() => import("@/components/Lightbox"));

interface ProductCardProps {
  product: CatalogProduct;
  /** Texto pequeño encima del nombre (línea de producto o categoría). */
  eyebrow?: string;
  imageLoading?: "lazy" | "eager";
}

const variantLabel = (variant: CatalogVariant): string =>
  variant.label ?? variant.color ?? variant.model;

export default function ProductCard({
  product,
  eyebrow,
  imageLoading = "lazy",
}: ProductCardProps) {
  const { addItem } = useCart();
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const initialVariant = useMemo(() => defaultVariant(product), [product]);
  const [selectedSku, setSelectedSku] = useState(initialVariant?.sku ?? "");

  useEffect(() => {
    setImgFailed(false);
    setSelectedSku(initialVariant?.sku ?? "");
  }, [product.id, initialVariant]);

  const selectedVariant =
    product.variants.find((variant) => variant.sku === selectedSku) ??
    initialVariant;
  const available = selectedVariant?.status === "available";
  const allOutOfStock = !hasAvailableVariant(product);

  // Cadena de imagen: propia → fallback de categoría (ilustrativa) → placeholder.
  const realImages =
    product.images.length > 0
      ? product.images
      : product.image
        ? [product.image]
        : [];
  const displayImage =
    product.image ?? product.images[0] ?? product.fallbackImage ?? null;
  const isFallbackImage =
    !product.image &&
    product.images.length === 0 &&
    !!product.fallbackImage;
  const showImage = !!displayImage && !imgFailed;

  const colorOptions = useMemo(() => {
    const colors = [
      ...new Set(
        product.variants
          .map((variant) => variant.color)
          .filter((color): color is string => Boolean(color)),
      ),
    ];
    return colors;
  }, [product.variants]);

  const showColorPicker = colorOptions.length > 1;
  const showModelPicker = !showColorPicker && product.variants.length > 1;

  const handleAdd = () => {
    if (!selectedVariant || selectedVariant.status !== "available") return;

    const label = variantLabel(selectedVariant);
    addItem({
      id: selectedVariant.sku,
      familyId: product.id,
      name: product.name,
      variant: label === product.name ? null : label,
      priceUsd: selectedVariant.price,
      image: displayImage,
    });
    track("add_to_cart", {
      familyId: product.id,
      sku: selectedVariant.sku,
      name: product.name,
      color: selectedVariant.color,
      priceUsd: selectedVariant.price,
    });
    // Toast glass bajo demanda: el módulo se descarga recién al primer agregado.
    void import("@/components/liquid-glass/glass-toast")
      .then(({ toast }) =>
        toast("Agregado al carrito", {
          description: `${product.name}${label !== product.name ? ` · ${label}` : ""} — ${formatPriceUSD(selectedVariant.price)}`,
          action: {
            label: "Ver carrito",
            onAction: () => window.dispatchEvent(new Event("hoco:open-cart")),
          },
        }),
      )
      .catch(() => {
        // Sin toast el carrito igual sumó el ítem: feedback degradado.
      });
  };

  const img = (
    <img
      src={displayImage ?? undefined}
      alt={`${product.name}${product.productLine ? ` – ${product.productLine}` : ""}`}
      className="w-full h-full object-contain object-center transition-opacity duration-300 scale-105 contrast-[1.15] brightness-[1.08] saturate-[1.1]"
      loading={imageLoading}
      decoding="async"
      fetchPriority={imageLoading === "eager" ? "high" : "low"}
      onError={() => setImgFailed(true)}
    />
  );

  return (
    <>
      <div className="group flex min-w-0 flex-col items-stretch justify-start [contain-intrinsic-size:auto_360px] [content-visibility:auto]">
        <div
          className={`relative w-full overflow-hidden rounded-[0.77em] aspect-[3/4] ${
            showImage
              ? "bg-white dark:bg-black"
              : "bg-neutral-100 dark:bg-neutral-900"
          }`}
        >
          {showImage ? (
            realImages.length > 0 ? (
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="absolute inset-0 h-full w-full cursor-zoom-in focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
                aria-label={`Ampliar imagen de ${product.name}`}
              >
                {img}
              </button>
            ) : (
              img
            )
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-neutral-400 dark:text-neutral-600">
              <ImageOff className="w-8 h-8" aria-hidden="true" />
              <span className="text-xs font-medium">Sin foto</span>
            </div>
          )}

          {allOutOfStock && (
            <span className="absolute top-2 left-2 z-10 rounded-full bg-black/75 px-2.5 py-1 text-xs font-semibold text-white">
              Sin stock
            </span>
          )}

          {isFallbackImage && showImage && (
            <span className="absolute top-2 right-2 z-10 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white">
              Foto ilustrativa
            </span>
          )}

          <div className="absolute bottom-0 left-0 right-0 z-10 flex flex-col items-stretch justify-end p-3">
            <Button
              onClick={(event) => {
                event.stopPropagation();
                handleAdd();
              }}
              disabled={!available}
              className={`w-full min-h-[44px] gap-2 rounded-[0.77em] font-semibold text-base ${
                available
                  ? "ring-1 ring-black/10 dark:bg-white dark:text-black dark:ring-black/20 dark:hover:bg-neutral-200"
                  : ""
              }`}
              variant={available ? "default" : "outline"}
            >
              <ShoppingCart className="w-4 h-4" />
              {available ? "Agregar" : "Sin stock"}
            </Button>
          </div>
        </div>

        <div className="mt-3 flex flex-col items-stretch justify-start gap-1 min-w-0">
          {eyebrow && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400 line-clamp-1">
              {eyebrow}
            </p>
          )}

          <h3 className="text-base sm:text-xl font-medium text-black dark:text-white line-clamp-2 min-w-0">
            {product.name}
          </h3>

          {showColorPicker && (
            <div
              className="mt-1 flex flex-wrap gap-1.5"
              role="group"
              aria-label={`Color de ${product.name}`}
            >
              {colorOptions.map((color) => {
                const variant = product.variants.find(
                  (item) => item.color === color,
                );
                const isSelected = selectedVariant?.color === color;
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => variant && setSelectedSku(variant.sku)}
                    aria-pressed={isSelected}
                    disabled={variant?.status !== "available"}
                    title={
                      variant?.status === "available"
                        ? color
                        : `${color} (sin stock)`
                    }
                    className={`min-h-[36px] rounded-[0.5em] px-3 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 ${
                      isSelected
                        ? "bg-neutral-900 text-white dark:bg-white dark:text-black"
                        : "bg-white text-neutral-700 hover:bg-black/5 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-white/10"
                    } disabled:cursor-not-allowed disabled:opacity-40`}
                  >
                    {color}
                  </button>
                );
              })}
            </div>
          )}

          {showModelPicker && (
            <label className="mt-1 flex flex-col gap-1 text-xs text-neutral-500 dark:text-neutral-400">
              <span>Modelo</span>
              <select
                value={selectedVariant?.sku ?? ""}
                onChange={(event) => setSelectedSku(event.target.value)}
                className="min-h-[40px] rounded-[0.77em] bg-white/85 px-3 py-2 text-sm text-neutral-900 ring-1 ring-black/10 dark:bg-neutral-950/60 dark:text-white dark:ring-white/15"
              >
                {product.variants.map((variant) => (
                  <option key={variant.sku} value={variant.sku}>
                    {variantLabel(variant)}
                    {variant.status === "out_of_stock" ? " (sin stock)" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="text-base sm:text-lg font-bold text-black dark:text-white min-w-0">
            {formatPriceRangeUSD(product.priceFrom, product.priceTo)}
          </div>

          {product.priceNote && (
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {product.priceNote}
            </p>
          )}

          <p
            className={`text-xs ${
              available
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            }`}
          >
            {available ? "Disponible" : "Sin stock"}
          </p>
        </div>
      </div>

      {isLightboxOpen && realImages.length > 0 && (
        <Suspense fallback={null}>
          <Lightbox
            images={realImages.map((src) => ({
              src,
              alt: `${product.name}${product.productLine ? ` – ${product.productLine}` : ""}`,
            }))}
            initialIndex={0}
            onClose={() => setIsLightboxOpen(false)}
          />
        </Suspense>
      )}
    </>
  );
}
