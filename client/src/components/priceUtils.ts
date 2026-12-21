/**
 * Utilidades para manejo de precios.
 * Los precios se muestran en USD tal cual la lista del proveedor
 * (decisión de producto: sin conversión a ARS).
 */

const usdFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formatea un precio en USD con formato argentino: "USD 4,50". */
export const formatPriceUSD = (price: number): string =>
  `USD ${usdFormatter.format(price)}`;

/** Formatea un rango de precios en USD. Si from y to coinciden, muestra uno solo. */
export const formatPriceRangeUSD = (from: number, to: number): string =>
  from === to ? formatPriceUSD(from) : `${formatPriceUSD(from)} – ${formatPriceUSD(to)}`;
