import { describe, expect, it } from "vitest";
import { normalizeText, productTypeLabel } from "./catalog";

describe("normalizeText", () => {
  it("pasa a minúsculas y quita tildes", () => {
    expect(normalizeText("iPhone 16 Pro")).toBe("iphone 16 pro");
    expect(normalizeText("Vidrio Templado")).toBe("vidrio templado");
  });

  it("reemplaza separadores por espacios", () => {
    expect(normalizeText("USB-C 2.0")).toBe("usb c 2 0");
    expect(normalizeText("  6/6S  ")).toBe("6 6s");
  });
});

describe("productTypeLabel", () => {
  it("mapea los grupos conocidos al singular", () => {
    expect(productTypeLabel("fundas")).toBe("Funda");
    expect(productTypeLabel("vidrios")).toBe("Vidrio templado");
    expect(productTypeLabel("tablets")).toBe("Tablet");
    expect(productTypeLabel("cargadores")).toBe("Cargador");
    expect(productTypeLabel("mallas")).toBe("Malla");
    expect(productTypeLabel("magsafe")).toBe("MagSafe");
  });

  it("devuelve null para grupos desconocidos o vacíos", () => {
    expect(productTypeLabel("otro")).toBeNull();
    expect(productTypeLabel(null)).toBeNull();
    expect(productTypeLabel(undefined)).toBeNull();
  });
});
