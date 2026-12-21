import { describe, expect, it } from "vitest";
import type { CatalogProduct, CatalogVariant } from "./catalog";
import {
  applyCatalogFilters,
  filterCatalogProducts,
  sortCatalogProducts,
} from "./catalogFilters";

const variant = (
  overrides: Partial<CatalogVariant> & { sku: string; model: string },
): CatalogVariant => ({
  color: null,
  label: null,
  price: 10,
  status: "available",
  ...overrides,
});

const product = (
  overrides: Partial<CatalogProduct> & { id: string },
): CatalogProduct => ({
  slug: overrides.id,
  name: `Producto ${overrides.id}`,
  displayName: `Producto ${overrides.id}`,
  productLine: null,
  brand: null,
  priceFrom: 10,
  priceTo: 10,
  priceNote: null,
  status: "available",
  image: null,
  images: [],
  variants: [variant({ sku: `${overrides.id}-v1`, model: "IPHONE 16" })],
  ...overrides,
});

describe("filterCatalogProducts", () => {
  const withStock = product({ id: "a" });
  const withoutStock = product({
    id: "b",
    status: "out_of_stock",
    variants: [
      variant({ sku: "b-v1", model: "IPHONE 15", status: "out_of_stock" }),
    ],
  });
  const samsung = product({
    id: "c",
    variants: [variant({ sku: "c-v1", model: "SAMSUNG A55" })],
  });

  it("sin opciones devuelve todo tal cual", () => {
    const all = [withStock, withoutStock, samsung];
    expect(filterCatalogProducts(all)).toEqual(all);
  });

  it("availableOnly deja solo productos con alguna variante disponible", () => {
    const result = filterCatalogProducts([withStock, withoutStock], {
      availableOnly: true,
    });
    expect(result.map((item) => item.id)).toEqual(["a"]);
  });

  it("modelQuery normaliza mayúsculas y tildes", () => {
    const result = filterCatalogProducts([withStock, samsung], {
      modelQuery: "iphone",
    });
    expect(result.map((item) => item.id)).toEqual(["a"]);
  });

  it("modelQuery vacío o con espacios no filtra", () => {
    const all = [withStock, samsung];
    expect(filterCatalogProducts(all, { modelQuery: "   " })).toEqual(all);
  });

  it("combina disponibilidad y modelo", () => {
    const result = filterCatalogProducts([withStock, withoutStock], {
      availableOnly: true,
      modelQuery: "iphone 15",
    });
    expect(result).toEqual([]);
  });
});

describe("sortCatalogProducts", () => {
  const cheapB = product({ id: "b", name: "Beta", priceFrom: 2 });
  const priceyA = product({ id: "a", name: "Alfa", priceFrom: 20 });
  const midC = product({ id: "c", name: "Gamma", priceFrom: 9 });
  const list = [cheapB, priceyA, midC];

  it("default respeta el orden original", () => {
    expect(sortCatalogProducts(list, "default")).toBe(list);
  });

  it("ordena por nombre", () => {
    expect(sortCatalogProducts(list, "name").map((item) => item.name)).toEqual([
      "Alfa",
      "Beta",
      "Gamma",
    ]);
  });

  it("ordena por precio ascendente sin mutar el original", () => {
    const result = sortCatalogProducts(list, "price-asc");
    expect(result.map((item) => item.priceFrom)).toEqual([2, 9, 20]);
    expect(list.map((item) => item.priceFrom)).toEqual([2, 20, 9]);
  });

  it("ordena por precio descendente", () => {
    expect(
      sortCatalogProducts(list, "price-desc").map((item) => item.priceFrom),
    ).toEqual([20, 9, 2]);
  });
});

describe("applyCatalogFilters", () => {
  it("filtra y ordena en un paso", () => {
    const a = product({ id: "a", priceFrom: 5 });
    const b = product({
      id: "b",
      priceFrom: 50,
      variants: [variant({ sku: "b-v1", model: "IPHONE 16", status: "out_of_stock" })],
      status: "out_of_stock",
    });
    const c = product({ id: "c", priceFrom: 15 });

    const result = applyCatalogFilters([b, c, a], {
      availableOnly: true,
      sortBy: "price-asc",
    });
    expect(result.map((item) => item.id)).toEqual(["a", "c"]);
  });
});
