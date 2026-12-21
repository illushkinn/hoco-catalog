/**
 * Genera el catálogo público que consume la web.
 *
 * Entrada: data/generated/catalog.json (salida de scripts/import-supplier.ts)
 * Salida:  client/public/catalog/
 *   - index.json                 → grupos, categorías y counts
 *   - categories/<slug>.json     → productos slim por hoja
 *   - search-index.json          → índice para búsqueda por modelo/nombre/SKU
 *
 * El Excel del proveedor nunca se publica: solo se versiona el JSON normalizado.
 */
import { access, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const SOURCE = "data/generated/catalog.json";
const OUTPUT = "client/public/catalog";
const PUBLIC_DIR = "client/public";
const OPT_DIR = "client/public/products-opt";

type VariantStatus = "available" | "out_of_stock";

interface SourceVariant {
  sku: string;
  model: string;
  color: string | null;
  variant_label: string | null;
  price_usd: number;
  status: VariantStatus;
}

interface SourceFamily {
  id: string;
  slug: string;
  category: string;
  category_slug: string;
  product_line: string | null;
  brand: string | null;
  name: string;
  display_name: string;
  price_note: string | null;
  status: VariantStatus;
  price_from_usd: number;
  price_to_usd: number;
  image: string | null;
  images: string[];
  variants: SourceVariant[];
}

interface SourceCategory {
  slug: string;
  name: string;
  order: number;
  price_notes: string[];
  family_count: number;
  variant_count: number;
  image_count: number;
  images: string[];
}

interface SourceCatalog {
  meta: Record<string, unknown>;
  categories: SourceCategory[];
  families: SourceFamily[];
}

interface GroupDefinition {
  slug: string;
  name: string;
  categories: string[];
}

/**
 * Agrupación comercial de las 42 hojas del proveedor.
 * El orden define el orden de las pestañas en la web.
 */
const GROUPS: GroupDefinition[] = [
  {
    slug: "fundas",
    name: "Fundas",
    categories: [
      "ARMADURA",
      "ArmorCC",
      "ArmorFit",
      "ArmorRing",
      "ANILLO IMAN",
      "AIR",
      "AIR CUBRE CAMARA",
      "ALUMINIO CON ANILLO",
      "AUTOFOCUS",
      "Bisagra",
      "BisagraCC",
      "BODYCROSS",
      "BUMPER ANTISHOCK",
      "CARBON RUGGED",
      "CARBON RIGIDA",
      "CORAZON CASE",
      "DISEÑOS",
      "DIAMANTE CON ANILLO",
      "FUNDA CUBRE CAMARA",
      "FUNDA PUFFER",
      "FUNDA THUNDER",
      "FUNDAS AIRPODS 2 y PRO",
      "FUNDAS AIRBAG Y HONEY",
      "FUNDAS CON TAPA",
      "FUNDAS LIBRITO FLIP",
      "GLITTER",
      "MagCase",
      "MagClear",
      "MagSilk",
      "RingCase",
      "SILKY CC",
      "SIMIL RINGKE",
      "WATERPROOF",
      "COLOR - MARMOL",
      "FINA NEGRA - MADERA",
    ],
  },
  {
    slug: "vidrios",
    name: "Vidrios templados",
    categories: ["V.T. CAMARA,RELOJ, FILM MI BAND"],
  },
  {
    slug: "tablets",
    name: "Tablets",
    categories: ["GLASS CURVO 9D TABLET", "FUNDAS TABLETS", "SIMIL RINGKE TAB"],
  },
  {
    slug: "cargadores",
    name: "Cargadores y cables",
    categories: ["Accesorios, Cargadores, Cables"],
  },
  {
    slug: "mallas",
    name: "Mallas y smartwatch",
    categories: ["MALLAS SMART WATCH y MIBAND"],
  },
  {
    slug: "magsafe",
    name: "Billeteras MagSafe",
    categories: ["MAGSAFE WALLET"],
  },
];

/** Nombres legibles para la UI (el Excel usa mayúsculas y abreviaturas). */
const CATEGORY_DISPLAY: Record<string, string> = {
  "Accesorios, Cargadores, Cables": "Accesorios, cargadores y cables",
  "MAGSAFE WALLET": "Billeteras MagSafe",
  ARMADURA: "Armadura",
  ArmorCC: "Armor CC",
  ArmorFit: "Armor Fit",
  ArmorRing: "Armor Ring",
  "ANILLO IMAN": "Anillo imán",
  AIR: "Air",
  "AIR CUBRE CAMARA": "Air cubre cámara",
  "ALUMINIO CON ANILLO": "Aluminio con anillo",
  AUTOFOCUS: "Autofocus",
  Bisagra: "Bisagra",
  BisagraCC: "Bisagra CC",
  BODYCROSS: "Bodycross",
  "BUMPER ANTISHOCK": "Bumper antishock",
  "CARBON RUGGED": "Carbon Rugged",
  "CARBON RIGIDA": "Carbon rígida",
  "CORAZON CASE": "Corazón Case",
  "DISEÑOS": "Diseños",
  "DIAMANTE CON ANILLO": "Diamante con anillo",
  "FUNDA CUBRE CAMARA": "Fundas cubre cámara",
  "FUNDA PUFFER": "Fundas puffer",
  "FUNDA THUNDER": "Fundas Thunder",
  "FUNDAS AIRPODS 2 y PRO": "Fundas AirPods 2 y Pro",
  "FUNDAS AIRBAG Y HONEY": "Fundas Airbag y Honey",
  "FUNDAS CON TAPA": "Fundas con tapa",
  "FUNDAS LIBRITO FLIP": "Fundas librillo flip",
  "FUNDAS TABLETS": "Fundas para tablets",
  "GLASS CURVO 9D TABLET": "Vidrio curvo 9D tablets",
  "V.T. CAMARA,RELOJ, FILM MI BAND": "Vidrios cámara, reloj y Mi Band",
  GLITTER: "Glitter",
  MagCase: "MagCase",
  MagClear: "MagClear",
  MagSilk: "MagSilk",
  "MALLAS SMART WATCH y MIBAND": "Mallas Smart Watch y Mi Band",
  RingCase: "RingCase",
  "SILKY CC": "Silky CC",
  "SIMIL RINGKE": "Simil Ringke",
  "SIMIL RINGKE TAB": "Simil Ringke Tab",
  WATERPROOF: "Waterproof",
  "COLOR - MARMOL": "Color mármol",
  "FINA NEGRA - MADERA": "Fina negra madera",
};

const categoryGroup = new Map<string, GroupDefinition>();
for (const group of GROUPS) {
  for (const categoryName of group.categories) {
    if (categoryGroup.has(categoryName)) {
      throw new Error(`Categoría duplicada en grupos: ${categoryName}`);
    }
    categoryGroup.set(categoryName, group);
  }
}

const displayOf = (name: string) => CATEGORY_DISPLAY[name] ?? name;

function assertGroups(source: SourceCatalog): void {
  const unmapped = source.categories.filter(
    (category) => !categoryGroup.has(category.name),
  );
  if (unmapped.length > 0) {
    throw new Error(
      `Categorías sin grupo: ${unmapped.map((c) => c.name).join(", ")}`,
    );
  }
}

function toProduct(
  family: SourceFamily,
  fallbackImage: string | null,
  rewriteImage: (url: string | null | undefined) => string | null,
) {
  const ownImages = family.images.slice(0, 4);
  const ownImage = rewriteImage(family.image ?? ownImages[0] ?? null);
  return {
    id: family.id,
    slug: family.slug,
    name: family.name,
    displayName: family.display_name,
    productLine: family.product_line,
    brand: family.brand,
    priceFrom: family.price_from_usd,
    priceTo: family.price_to_usd,
    priceNote: family.price_note,
    status: family.status,
    image: ownImage,
    images: ownImages.map((image) => rewriteImage(image) ?? image),
    // Foto de la categoría cuando el producto no tiene foto propia.
    fallbackImage: ownImage ? null : rewriteImage(fallbackImage),
    variants: family.variants.map((variant) => ({
      sku: variant.sku,
      model: variant.model,
      color: variant.color,
      label: variant.variant_label,
      price: variant.price_usd,
      status: variant.status,
    })),
  };
}

async function writeJson(relativePath: string, data: unknown): Promise<number> {
  const fullPath = path.join(OUTPUT, relativePath);
  await mkdir(path.dirname(fullPath), { recursive: true });
  const json = JSON.stringify(data);
  await writeFile(fullPath, json, "utf8");
  return Buffer.byteLength(json, "utf8");
}

async function main(): Promise<void> {
  const raw = await readFile(SOURCE, "utf8");
  const source = JSON.parse(raw) as SourceCatalog;

  assertGroups(source);

  await rm(OUTPUT, { recursive: true, force: true });
  await mkdir(path.join(OUTPUT, "categories"), { recursive: true });
  await rm(OPT_DIR, { recursive: true, force: true });
  await mkdir(OPT_DIR, { recursive: true });

  const familiesByCategory = new Map<string, SourceFamily[]>();
  for (const family of source.families) {
    const list = familiesByCategory.get(family.category) ?? [];
    list.push(family);
    familiesByCategory.set(family.category, list);
  }

  const missingImages = new Set<string>();
  const sourceImagePaths = new Set<string>();
  for (const family of source.families) {
    for (const image of [family.image, ...family.images]) {
      if (image) sourceImagePaths.add(image);
    }
  }
  for (const category of source.categories) {
    for (const image of category.images) sourceImagePaths.add(image);
  }

  // Optimiza las imágenes a webp (máx. 900px) y remapea las URLs.
  const optimizedUrls = new Map<string, string>();
  let optimizedCount = 0;
  let optimizedSavedBytes = 0;
  try {
    const { default: sharp } = await import("sharp");
    for (const url of sourceImagePaths) {
      const filePath = path.join(PUBLIC_DIR, url);
      const baseName = path.basename(url).replace(/\.[^.]+$/, "");
      const optUrl = `/products-opt/${baseName}.webp`;
      const optPath = path.join(OPT_DIR, `${baseName}.webp`);
      try {
        const before = await stat(filePath);
        await sharp(filePath)
          .resize({ width: 900, withoutEnlargement: true })
          .webp({ quality: 88 })
          .toFile(optPath);
        const after = await stat(optPath);
        optimizedUrls.set(url, optUrl);
        optimizedCount += 1;
        optimizedSavedBytes += Math.max(0, before.size - after.size);
      } catch {
        missingImages.add(url);
      }
    }
  } catch {
    console.warn("sharp no disponible: se sirven las imágenes originales.");
  }
  const rewriteImage = (url: string | null | undefined): string | null =>
    url ? (optimizedUrls.get(url) ?? url) : null;

  const categoryFallback = new Map<string, string | null>();
  for (const category of source.categories) {
    categoryFallback.set(category.name, category.images[0] ?? null);
  }

  const indexGroups = GROUPS.map((group) => {
    const categories = source.categories
      .filter((category) => group.categories.includes(category.name))
      .sort((a, b) => a.order - b.order)
      .map((category) => ({
        slug: category.slug,
        name: displayOf(category.name),
        sourceName: category.name,
        familyCount: category.family_count,
        variantCount: category.variant_count,
        imageCount: category.image_count,
        image: rewriteImage(category.images[0] ?? null),
        priceNotes: category.price_notes,
      }));

    return {
      slug: group.slug,
      name: group.name,
      familyCount: categories.reduce((sum, c) => sum + c.familyCount, 0),
      variantCount: categories.reduce((sum, c) => sum + c.variantCount, 0),
      categories,
    };
  });

  const index = {
    currency: "USD",
    generatedAt: source.meta.generated_at ?? null,
    familyCount: source.families.length,
    variantCount: source.families.reduce(
      (sum, family) => sum + family.variants.length,
      0,
    ),
    groups: indexGroups,
  };
  const indexBytes = await writeJson("index.json", index);

  let categoryBytes = 0;
  for (const category of source.categories) {
    const group = categoryGroup.get(category.name);
    if (!group) continue;

    const families = familiesByCategory.get(category.name) ?? [];
    const products = families.map((family) =>
      toProduct(family, categoryFallback.get(category.name) ?? null, rewriteImage),
    );

    categoryBytes += await writeJson(`categories/${category.slug}.json`, {
      slug: category.slug,
      name: displayOf(category.name),
      group: group.slug,
      groupName: group.name,
      priceNotes: category.price_notes,
      products,
    });
  }

  const searchProducts = source.families.map((family) => {
    const group = categoryGroup.get(family.category);
    return {
      i: family.id,
      n: family.name,
      l: family.product_line,
      b: family.brand,
      c: family.category_slug,
      cn: displayOf(family.category),
      g: group?.slug ?? "otros",
      gn: group?.name ?? "Otros",
      p: family.price_from_usd,
      q: family.price_to_usd,
      t: family.status,
      im: rewriteImage(family.image ?? family.images[0] ?? null),
      fb:
        family.image || family.images.length > 0
          ? null
          : rewriteImage(categoryFallback.get(family.category) ?? null),
      pn: family.price_note,
      v: family.variants.map((variant) => [
        variant.sku,
        variant.model,
        variant.color,
        variant.variant_label,
        variant.price_usd,
        variant.status,
      ]),
    };
  });
  const searchBytes = await writeJson("search-index.json", {
    products: searchProducts,
  });

  for (const image of sourceImagePaths) {
    try {
      await access(path.join(PUBLIC_DIR, image));
    } catch {
      missingImages.add(image);
    }
  }

  const totalBytes = indexBytes + categoryBytes + searchBytes;
  const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;

  console.log("✓ Catálogo público generado");
  console.log(`  Grupos: ${index.groups.length}`);
  console.log(`  Categorías: ${source.categories.length}`);
  console.log(`  Productos: ${source.families.length}`);
  console.log(
    `  Variantes: ${source.families.reduce((sum, f) => sum + f.variants.length, 0)}`,
  );
  console.log(`  index.json: ${mb(indexBytes)}`);
  console.log(`  categorías: ${mb(categoryBytes)}`);
  console.log(`  search-index.json: ${mb(searchBytes)}`);
  console.log(`  Total: ${mb(totalBytes)}`);
  console.log(
    `  Imágenes optimizadas (webp): ${optimizedCount} (${mb(optimizedSavedBytes)} menos)`,
  );

  if (missingImages.size > 0) {
    console.warn(`⚠ Imágenes faltantes: ${missingImages.size}`);
    for (const image of [...missingImages].slice(0, 10)) {
      console.warn(`  - ${image}`);
    }
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
