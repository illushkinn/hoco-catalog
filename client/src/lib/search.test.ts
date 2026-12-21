import { describe, expect, it } from "vitest";
import type { CatalogVariant, SearchProduct } from "./catalog";
import { searchProducts } from "./search";

const variant = (model: string): CatalogVariant => ({
  sku: `sku-${model}`,
  model,
  color: null,
  label: null,
  price: 10,
  status: "available",
});

const searchProduct = (
  id: string,
  fields: {
    name?: string;
    models?: string[];
    category?: string;
    group?: string;
  } = {},
): SearchProduct => {
  const name = fields.name ?? `Producto ${id}`;
  const models = fields.models ?? ["IPHONE 16"];
  const categoryName = fields.category ?? "Simil Ringke";
  const groupName = fields.group ?? "Fundas";
  return {
    id,
    slug: id,
    name,
    displayName: name,
    productLine: null,
    brand: null,
    priceFrom: 10,
    priceTo: 10,
    priceNote: null,
    status: "available",
    image: null,
    images: [],
    variants: models.map(variant),
    categorySlug: "cat",
    categoryName,
    groupSlug: "fundas",
    groupName,
    searchText: [name, categoryName, groupName, ...models].join(" ").toLowerCase(),
  };
};

describe("searchProducts", () => {
  it("query vacía no devuelve nada", () => {
    expect(searchProducts([searchProduct("a")], "   ")).toEqual({
      results: [],
      total: 0,
    });
  });

  it("todos los términos deben aparecer", () => {
    const products = [searchProduct("a", { models: ["IPHONE 16"] })];
    expect(searchProducts(products, "iphone 16").total).toBe(1);
    expect(searchProducts(products, "iphone 15").total).toBe(0);
  });

  it("prioriza coincidencias en el nombre", () => {
    const byName = searchProduct("nombre", {
      name: "Funda MagSafe",
      models: ["IPHONE 16"],
      category: "Otra",
    });
    const byModel = searchProduct("modelo", {
      name: "Funda común",
      models: ["MAGSAFE"],
      category: "Otra",
    });
    const { results } = searchProducts([byModel, byName], "magsafe");
    expect(results[0].id).toBe("nombre");
  });

  it("no corta resultados en 60", () => {
    const products = Array.from({ length: 75 }, (_, index) =>
      searchProduct(`p${index}`, { models: ["IPHONE 16"] }),
    );
    const { results, total } = searchProducts(products, "iphone");
    expect(total).toBe(75);
    expect(results).toHaveLength(75);
  });
});
