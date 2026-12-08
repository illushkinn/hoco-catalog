/**
 * Seed idempotente del catálogo Hoco actual (63 productos) a Supabase.
 *
 * Requiere:
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * Uso:
 *   pnpm db:seed
 */
import { PRODUCTS_DATA, CATEGORIES } from "../client/src/const";

try {
  process.loadEnvFile(".env.local");
} catch {
  // .env.local es opcional si las variables vienen del entorno (Vercel).
}

const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/+$/, "");
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    "Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY. Revisá db/README.md.",
  );
  process.exit(1);
}

// El guard de arriba garantiza que existen; estos consts preservan el narrowing
// dentro de funciones.
const supabaseUrl: string = SUPABASE_URL;
const serviceRoleKey: string = SERVICE_ROLE_KEY;

type Row = Record<string, unknown>;

async function upsert(
  table: string,
  rows: Row[],
  onConflict: string,
): Promise<Row[]> {
  if (rows.length === 0) return [];

  const params = new URLSearchParams({ on_conflict: onConflict, select: "*" });
  const response = await fetch(`${supabaseUrl}/rest/v1/${table}?${params}`, {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=representation",
    },
    body: JSON.stringify(rows),
  });

  if (!response.ok) {
    throw new Error(`${table} → ${response.status}: ${await response.text()}`);
  }

  return (await response.json()) as Row[];
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function cleanUrl(url?: string): string | null {
  if (!url) return null;
  return url.split("?")[0];
}

function statusOf(status: string): "available" | "out_of_stock" {
  return status === "Disponible" ? "available" : "out_of_stock";
}

const categoryRows = CATEGORIES.map((name, index) => ({
  slug: slugify(name),
  name,
  description: null,
  source: "hoco",
  is_published: true,
  sort_order: index,
}));

const savedCategories = await upsert("categories", categoryRows, "slug");
const categoryBySlug = new Map(
  savedCategories.map((row) => [row.slug as string, row]),
);

let familiesSaved = 0;
let variantsSaved = 0;
let imagesSaved = 0;

for (const [categoryIndex, categoryName] of CATEGORIES.entries()) {
  const category = categoryBySlug.get(slugify(categoryName));
  if (!category) {
    throw new Error(`No se pudo guardar la categoría ${categoryName}`);
  }

  const products = PRODUCTS_DATA[categoryName];

  const familyRows = products.map((product, index) => ({
    category_id: category.id,
    slug: `hoco-${slugify(product.id)}`,
    name: product.name,
    description: product.description ?? null,
    source: "hoco",
    source_sheet: null,
    image_url: cleanUrl(
      product.isVideo ? product.poster : product.images?.[0] ?? product.image,
    ),
    price_note: null,
    status: statusOf(product.status),
    attributes: {
      compatibility: product.compatibility ?? [],
      connector: product.connector ?? null,
      is_video: product.isVideo ?? false,
      video_url: product.isVideo ? cleanUrl(product.image) : null,
      poster_url: product.isVideo ? cleanUrl(product.poster) : null,
    },
    is_published: true,
    sort_order: categoryIndex * 1000 + index,
  }));

  const savedFamilies = await upsert("families", familyRows, "slug");
  familiesSaved += savedFamilies.length;

  const familyBySlug = new Map(
    savedFamilies.map((row) => [row.slug as string, row]),
  );

  const variantRows: Row[] = [];
  const imageRows: Row[] = [];

  for (const [index, product] of products.entries()) {
    const family = familyBySlug.get(`hoco-${slugify(product.id)}`);
    if (!family) {
      throw new Error(`No se pudo guardar la familia ${product.id}`);
    }

    variantRows.push({
      family_id: family.id,
      sku: product.id,
      model: product.name,
      color: null,
      price_amount: product.price_ars,
      currency: "ARS",
      status: statusOf(product.status),
      is_published: true,
      sort_order: index,
    });

    const urls = product.isVideo
      ? []
      : product.images?.length
        ? product.images
        : product.image
          ? [product.image]
          : [];

    for (const [imageIndex, url] of urls.entries()) {
      const cleaned = cleanUrl(url);
      if (!cleaned) continue;
      imageRows.push({
        family_id: family.id,
        url: cleaned,
        alt: `${product.name}, marca HOCO`,
        sort_order: imageIndex,
      });
    }
  }

  const savedVariants = await upsert("variants", variantRows, "family_id,sku");
  variantsSaved += savedVariants.length;

  if (imageRows.length > 0) {
    const savedImages = await upsert(
      "family_images",
      imageRows,
      "family_id,url",
    );
    imagesSaved += savedImages.length;
  }
}

console.log(`✓ ${savedCategories.length} categorías`);
console.log(`✓ ${familiesSaved} familias`);
console.log(`✓ ${variantsSaved} variantes`);
console.log(`✓ ${imagesSaved} imágenes`);
