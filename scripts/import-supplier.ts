/**
 * Importador del catálogo mayorista Hoco.
 *
 * Lee el Excel maestro del proveedor (data/source/ACTUAL MEGA JULIO 2026.xlsx),
 * normaliza las hojas heterogéneas a un catálogo JSON en USD y extrae las
 * imágenes embebidas a client/public/products/.
 *
 * Uso:
 *   pnpm data:import
 *
 * Salidas:
 *   data/generated/catalog.json
 *   data/generated/import-report.md
 *   client/public/products/*.{jpg,png,gif}
 *
 * El Excel NO se versiona (data/source/ está gitignoreado). El catálogo y las
 * imágenes sí, para que la UI pueda consumirlos sin Supabase.
 */
import ExcelJS from "exceljs";
import sharp from "sharp";
import { createHash } from "node:crypto";
import { access, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { constants as fsConstants } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------------------
// Rutas
// ---------------------------------------------------------------------------

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_REL = "data/source/ACTUAL MEGA JULIO 2026.xlsx";
const SOURCE_PATH = path.join(ROOT, SOURCE_REL);
const GENERATED_DIR = path.join(ROOT, "data/generated");
const CATALOG_PATH = path.join(GENERATED_DIR, "catalog.json");
const REPORT_PATH = path.join(GENERATED_DIR, "import-report.md");
const PRODUCTS_DIR = path.join(ROOT, "client/public/products");
const PRODUCTS_URL_PREFIX = "/products";
const PARSER_VERSION = 1;

// ---------------------------------------------------------------------------
// Tipos del catálogo
// ---------------------------------------------------------------------------

type ProductStatus = "available" | "out_of_stock";

interface CatalogVariant {
  /** SKU estable generado a partir de familia + color/variante. */
  sku: string;
  /** Modelo de equipo o nombre de la fila tal como figura en el Excel. */
  model: string;
  /** Color si la columna es un color; null si no aplica. */
  color: string | null;
  /** Etiqueta de variante que no es un color (ej. VT, COMUN, 9D). */
  variant_label: string | null;
  price_usd: number;
  currency: "USD";
  status: ProductStatus;
  /** Fila de origen en la hoja (1-based). */
  source_row: number;
  /** true si el estado salió de una celda "NO HAY"; false si se asumió disponible. */
  status_from_source: boolean;
}

interface CatalogFamily {
  /** Slug único y estable dentro del catálogo. */
  id: string;
  slug: string;
  /** Hoja del Excel. Se usa como categoría. */
  category: string;
  category_slug: string;
  /** Línea de producto: sección/título de la hoja, o el nombre de la hoja. */
  product_line: string;
  /** Sección interna (título, marca, grupo) si existe. */
  section: string | null;
  brand: string | null;
  /** Nombre de la fila tal como figura en el Excel. */
  name: string;
  /** Nombre para mostrar en la UI. */
  display_name: string;
  price_note: string | null;
  currency: "USD";
  status: ProductStatus;
  price_from_usd: number;
  price_to_usd: number;
  variants: CatalogVariant[];
  /** Imagen principal (primera asignada). */
  image: string | null;
  /** Todas las imágenes asignadas. */
  images: string[];
  source_rows: number[];
  attributes: {
    source_sheet: string;
    source_name_col: number;
    source_price_col: number;
    source_block: number;
    source_section_row: number | null;
    source_section: string | null;
    header_label: string | null;
    brand_group: string | null;
    color_header: string[];
    parser_mode: "list" | "grid";
  };
}

interface CatalogCategory {
  slug: string;
  name: string;
  order: number;
  price_notes: string[];
  family_count: number;
  variant_count: number;
  image_count: number;
  images: string[];
}

interface CatalogMeta {
  parser_version: number;
  source_file: string;
  source_size_bytes: number;
  generated_at: string;
  currency: "USD";
  sheet_count: number;
  family_count: number;
  variant_count: number;
  product_rows: number;
  unique_rows_with_price: number;
  warnings_count: number;
  images: {
    anchors: number;
    unique: number;
    /** Archivos escritos en esta corrida. */
    extracted_files: number;
    extracted_bytes: number;
    /** Archivos que ya estaban en disco de corridas anteriores. */
    existing_files: number;
    existing_bytes: number;
    skipped: number;
    /** Productos/familias con al menos una imagen. */
    assigned: number;
    /** Total de referencias imagen→producto (un producto puede tener varias). */
    assigned_total: number;
  };
}

interface Catalog {
  meta: CatalogMeta;
  categories: CatalogCategory[];
  families: CatalogFamily[];
}

// ---------------------------------------------------------------------------
// Tipos internos de parseo
// ---------------------------------------------------------------------------

interface SheetConfig {
  mode?: "list" | "grid";
  /** Filas de header conocidas (se validan contra la heurística). */
  headerRows?: number[];
  nameCol?: number;
  priceCol?: number;
  /** Columnas de color forzadas (1-based). */
  colorCols?: number[];
  /** Filas que son títulos de sección. */
  sectionRows?: number[];
  /** Textos que siempre son títulos de sección. */
  sectionLabels?: string[];
  /** Nota de precio forzada; null = la hoja no tiene nota. */
  priceNote?: string | null;
  /** Filas a saltear explícitamente. */
  skipRows?: number[];
  /** Etiqueta de producto más legible que el nombre de la hoja. */
  label?: string;
  /** Permite que la heurística detecte más de un bloque por hoja. */
  multiBlock?: boolean;
}

interface WarningItem {
  kind: string;
  row: number;
  col?: number;
  message: string;
  value?: string;
}

interface HeaderColor {
  col: number;
  label: string;
  /** "color" genera variantes; "status" solo aporta disponibilidad (columnas PEDIDO). */
  kind: "color" | "status";
}

interface HeaderEvent {
  row: number;
  nameCol: number;
  priceCol: number;
  colors: HeaderColor[];
  headerLabel: string | null;
  detectedBy: "auto" | "config";
}

interface SheetParseResult {
  sheetIndex: number;
  sheetName: string;
  categorySlug: string;
  mode: "list" | "grid";
  priceNote: string | null;
  rowsRead: number;
  columnsRead: number;
  headerRows: number[];
  priceCols: number[];
  productRows: number;
  uniqueRowsWithPrice: number;
  families: CatalogFamily[];
  images: string[];
  imageAnchors: number;
  warnings: WarningItem[];
  metadataRows: number;
  skippedRows: number[];
}

interface MergeRange {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

interface ImageAnchor {
  sheetName: string;
  sheetIndex: number;
  imageId: number;
  anchorRow: number;
  anchorCol: number;
  hash: string;
  buffer: Buffer;
  extension: string;
  width: number;
  height: number;
  sheetsWithHash: number;
}

// ---------------------------------------------------------------------------
// Overrides por hoja
// ---------------------------------------------------------------------------

const SHEET_CONFIG: Record<string, SheetConfig> = {
  // Hoja "lista": una fila = un producto, sin columnas de color reales.
  "Accesorios, Cargadores, Cables": {
    mode: "list",
    headerRows: [18, 30],
    nameCol: 2,
    priceCol: 3,
    priceNote: "PRECIO EN USD BILLETE",
    label: "Accesorios, Cargadores y Cables",
  },

  // Hoja con nota de IVA distinta al resto.
  "ALUMINIO CON ANILLO": {
    priceNote: "PRECIOS NO INCLUYEN IVA",
  },

  // No tiene nota de precio visible en celdas.
  AUTOFOCUS: {
    priceNote: null,
  },

  // Hoja con muchas secciones (IPAD, SAMSUNG, LIBRO, etc.) y "PRECIO $".
  "FUNDAS TABLETS": {
    headerRows: [16, 31, 55, 80, 96, 106, 113, 117, 122],
    sectionRows: [105, 112, 116, 121],
    sectionLabels: ["LIBRO"],
    priceNote: null,
  },

  // Hojas con dos bloques laterales independientes (izquierda/derecha).
  "GLASS CURVO 9D TABLET": {
    mode: "grid",
    priceNote: "PRECIO FINAL CON IMPUESTOS",
    multiBlock: true,
  },
  "V.T. CAMARA,RELOJ, FILM MI BAND": {
    mode: "grid",
    priceNote: "PRECIO FINAL CON IMPUESTOS",
    multiBlock: true,
  },

  // Títulos de sección que no son marcas ni modelos.
  "MALLAS SMART WATCH y MIBAND": {
    headerRows: [17, 20, 25, 39, 44, 51, 59, 76, 97, 117, 137, 144, 148, 152],
    sectionRows: [16, 24, 38, 43, 50, 58, 75, 96, 116, 136, 143, 151],
    priceNote: "PRECIO FINAL CON IMPUESTOS",
  },

  // Hoja con celdas NO HAY sin precio: se reportan, no se inventan.
  "SILKY CC": {
    priceNote: "PRECIO FINAL CON IMPUESTOS",
  },
};

// ---------------------------------------------------------------------------
// Utilidades de texto / celdas
// ---------------------------------------------------------------------------

const knownBrands: Array<[RegExp, string]> = [
  [/^APPLE\b/, "Apple"],
  [/^IPHONE\b/, "Apple"],
  [/^IPAD\b/, "Apple"],
  [/^IPOD\b/, "Apple"],
  [/^APPLE WATCH\b/, "Apple"],
  [/^SAMSUNG\b/, "Samsung"],
  [/^XIAOMI\b/, "Xiaomi"],
  [/^REDMI\b/, "Xiaomi"],
  [/^POCO\b/, "Xiaomi"],
  [/^MOTOROLA\b/, "Motorola"],
  [/^MOTO\b/, "Motorola"],
  [/^HUAWEI\b/, "Huawei"],
  [/^NOKIA\b/, "Nokia"],
  [/^GOOGLE\b/, "Google"],
  [/^PIXEL\b/, "Google"],
  [/^SONY\b/, "Sony"],
  [/^LENOVO\b/, "Lenovo"],
  [/^AMAZON\b/, "Amazon"],
  [/^ONEPLUS\b/, "OnePlus"],
  [/^LG\b/, "LG"],
  [/^HTC\b/, "HTC"],
  [/^GARMIN\b/, "Garmin"],
  [/^AMAZFIT\b/, "Amazfit"],
];

const colorWords = [
  "NEGRA",
  "NEGRO",
  "BLANCA",
  "BLANCO",
  "ROSA",
  "ROSE",
  "ROJO",
  "ROJA",
  "AZUL",
  "VERDE",
  "GRIS",
  "PLATA",
  "PLATEADO",
  "DORADO",
  "LILA",
  "VIOLETA",
  "TURQUESA",
  "AMARILLO",
  "AMARILLA",
  "NARANJA",
  "MARRON",
  "TINTO",
  "CELESTE",
  "MENTA",
  "BEIGE",
  "BORDO",
  "BORDEAUX",
  "PURPURA",
  "LAVANDA",
  "ESMERALDA",
  "HUESO",
  "CREMA",
  "TRANSPARENTE",
  "CERAMICO",
  "GOLD",
  "OSCURO",
  "CLARO",
  "PASTEL",
  "AQUA",
  "MILITAR",
  "OLIVA",
  "FLUOR",
  "PIEL",
  "CHICLE",
  "TIERRA",
  "COBRE",
  "NATURAL",
  "MORADO",
  "ALBA",
  "MEDIANOCHE",
  "GREY",
  "WHITE",
  "RED",
  "BLUE",
];

const tierLabels = new Set([
  "COMUN",
  "9D",
  "3D",
  "5D",
  "UV",
  "VT",
  "FULL GLUE",
  "PREMIUM",
  "PREMIUM MAS RESISTENTES",
  "CERAMICO",
  "CERAMICOS",
  "PEGAMENTO SOLO EN LOS BORDES",
  "VT TRANSPARENTE",
  "VT INDIVIDUAL",
  "VT INDIVIDUAL CON STRASS",
  "VT BLACK",
  "VT BLACK ANDA BIEN CON EL FLASH",
]);

function toText(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value.replace(/\s+/g, " ").trim();
  if (typeof value === "number") {
    return Number.isInteger(value) ? String(value) : String(value);
  }
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if (Array.isArray(obj.richText)) {
      return obj.richText
        .map((part) => toText((part as Record<string, unknown>).text))
        .join("")
        .replace(/\s+/g, " ")
        .trim();
    }
    if ("text" in obj) return toText(obj.text);
    if ("result" in obj) return toText(obj.result);
    if ("error" in obj) return "";
  }
  return "";
}

function normalizeKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[$]/g, "")
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
}

function cleanName(value: string): string {
  return value
    .replace(/^\s*[*\-•]+\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function slugify(value: string, maxLength = 90): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength);
}

const canonicalColors = new Map<string, string>([
  ["NEGRA", "Negro"],
  ["NEGRO", "Negro"],
  ["BLANCA", "Blanco"],
  ["BLANCO", "Blanco"],
  ["ROJA", "Rojo"],
  ["ROJO", "Rojo"],
  ["AMARILLA", "Amarillo"],
  ["AMARILLO", "Amarillo"],
  ["ROSE", "Rosa"],
  ["ROSA", "Rosa"],
  ["PLATA", "Plateado"],
  ["PLATEADO", "Plateado"],
  ["GRIS", "Gris"],
  ["GREY", "Gris"],
  ["WHITE", "Blanco"],
  ["RED", "Rojo"],
  ["BLUE", "Azul"],
  ["GOLD", "Gold"],
  ["COBRE", "Cobre"],
  ["NATURAL", "Natural"],
  ["MORADO", "Morado"],
  ["ALBA", "Alba"],
]);

/**
 * Unifica mayúsculas, género y el typo "R0SE" de la planilla sin inventar
 * colores nuevos: lo que no está en el diccionario se devuelve en Title Case.
 */
function normalizeColorLabel(value: string): string {
  const cleaned = value
    .replace(/R0SE/gi, "ROSE")
    .replace(/\s+/g, " ")
    .trim();
  const canonical = canonicalColors.get(normalizeKey(cleaned));
  if (canonical) return canonical;

  return cleaned
    .split(" ")
    .map((word, index) => {
      if (!word) return word;
      const lower = word.toLowerCase();
      if (index > 0 && ["y", "de", "del", "con"].includes(lower)) return lower;
      if (/^\d+[a-z]$/i.test(word)) return word.toUpperCase();
      return `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}`;
    })
    .join(" ");
}

function isPriceHeader(value: string): boolean {
  const key = normalizeKey(value);
  return (
    key === "PRECIO" ||
    key === "PRECIO UD" ||
    key === "PRECIO USD" ||
    key === "PRECIO US D" ||
    key === "PRECIO DOLAR" ||
    key === "PRECIO DOLARES"
  );
}

function isNoHay(value: string): boolean {
  const key = normalizeKey(value);
  return (
    key.includes("NO HAY") ||
    key.includes("NOHAY") ||
    key.includes("SIN STOCK") ||
    key.includes("AGOTADO")
  );
}

function isPedido(value: string): boolean {
  const key = normalizeKey(value);
  return key === "PEDIDO" || key === "PEDIDOS" || key === "A PEDIDO";
}

function isTierLabel(value: string): boolean {
  return tierLabels.has(normalizeKey(value));
}

function isPriceNote(value: string): boolean {
  const key = normalizeKey(value);
  if (!key.includes("PRECIO")) return false;
  return (
    key.includes("IMPUESTO") ||
    key.includes("IVA") ||
    key.includes("BILLETE") ||
    key.includes("FINAL")
  );
}

function isContactText(value: string): boolean {
  const raw = value.trim();
  if (!raw) return false;
  if (/@|www\./i.test(raw)) return true;
  const key = normalizeKey(raw);
  return (
    key.startsWith("AV ") ||
    key.startsWith("TEL ") ||
    key.startsWith("WH ") ||
    key.startsWith("WHATSAPP") ||
    key.includes("C A B A")
  );
}

function isSectionLabel(value: string): boolean {
  const key = normalizeKey(value);
  if (!key) return false;
  return (
    key === "LIBRO" ||
    key.startsWith("MALLA ") ||
    key === "VT CAMARA" ||
    key === "VT 3D CURVO" ||
    key === "VT PLANO" ||
    key.startsWith("BILITERA") ||
    key.startsWith("TARJETERO")
  );
}

function isKnownBrand(value: string): string | null {
  const key = normalizeKey(value);
  for (const [regex, brand] of knownBrands) {
    if (regex.test(key)) return brand;
  }
  return null;
}

function isColorLike(label: string): boolean {
  const key = normalizeKey(label.replace(/R0SE/g, "ROSE"));
  if (!key) return false;
  if (isPedido(label) || isTierLabel(label)) return false;
  return colorWords.some((word) => key.includes(word));
}

function parsePrice(value: unknown): number | null {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0 || value > 100_000) return null;
    return Math.round(value * 100) / 100;
  }

  if (typeof value === "string") {
    let text = value.trim();
    if (!text) return null;
    text = text.replace(/U\$D|USD|\$|ARS/gi, "").trim();
    if (!/^[\d.,\s]+$/.test(text)) return null;
    text = text.replace(/\s/g, "");

    if (text.includes(",") && text.includes(".")) {
      // Formato 1.234,56
      text = text.replace(/\./g, "").replace(",", ".");
    } else if (text.includes(",")) {
      text = text.replace(",", ".");
    }

    const parsed = Number(text);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 100_000) {
      return null;
    }
    return Math.round(parsed * 100) / 100;
  }

  return null;
}

function colToNumber(letters: string): number {
  let result = 0;
  for (const char of letters) {
    result = result * 26 + (char.charCodeAt(0) - 64);
  }
  return result;
}

function parseCellRange(range: string): MergeRange | null {
  const match = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(range);
  if (!match) return null;
  return {
    c1: colToNumber(match[1]),
    r1: Number(match[2]),
    c2: colToNumber(match[3]),
    r2: Number(match[4]),
  };
}

function buildMerges(ws: ExcelJS.Worksheet): MergeRange[] {
  return (ws.model.merges ?? [])
    .map((range) => parseCellRange(range))
    .filter((range): range is MergeRange => range !== null);
}

function mergeAt(
  merges: MergeRange[],
  row: number,
  col: number,
): MergeRange | null {
  return (
    merges.find(
      (merge) =>
        row >= merge.r1 &&
        row <= merge.r2 &&
        col >= merge.c1 &&
        col <= merge.c2,
    ) ?? null
  );
}

function readCell(
  ws: ExcelJS.Worksheet,
  merges: MergeRange[],
  row: number,
  col: number,
): unknown {
  const merge = mergeAt(merges, row, col);
  if (merge) {
    return ws.getCell(merge.r1, merge.c1).value;
  }
  return ws.getCell(row, col).value;
}

function cellText(
  ws: ExcelJS.Worksheet,
  merges: MergeRange[],
  row: number,
  col: number,
): string {
  return toText(readCell(ws, merges, row, col));
}

// ---------------------------------------------------------------------------
// Detección de headers
// ---------------------------------------------------------------------------

function detectColorColumns(
  ws: ExcelJS.Worksheet,
  merges: MergeRange[],
  headerRow: number,
  priceCol: number,
  config: SheetConfig,
): HeaderColor[] {
  if (config.colorCols?.length) {
    return config.colorCols.map((col) => {
      const label = cellText(ws, merges, headerRow, col);
      return {
        col,
        label,
        kind: isPedido(label) ? "status" : "color",
      };
    });
  }

  const colors: HeaderColor[] = [];
  const maxCol = Math.min(ws.columnCount, priceCol + 16);
  let col = priceCol + 1;

  while (col <= maxCol) {
    const merge = mergeAt(merges, headerRow, col);
    const startCol = merge ? merge.c1 : col;
    const endCol = merge && merge.r1 === headerRow ? merge.c2 : col;
    const label = cellText(ws, merges, headerRow, startCol);

    if (!label) break;
    if (isPriceHeader(label)) break;

    const kind: HeaderColor["kind"] = isPedido(label) ? "status" : "color";
    for (let cc = startCol; cc <= endCol; cc++) {
      colors.push({ col: cc, label, kind });
    }
    col = endCol + 1;
  }

  return colors;
}

function findHeaderEvents(
  ws: ExcelJS.Worksheet,
  merges: MergeRange[],
  config: SheetConfig,
  warnings: WarningItem[],
): HeaderEvent[] {
  const events: HeaderEvent[] = [];
  const maxCol = Math.min(ws.columnCount, 30);

  for (let row = 1; row <= ws.rowCount; row++) {
    for (let col = 1; col <= maxCol; col++) {
      const value = cellText(ws, merges, row, col);
      if (!isPriceHeader(value)) continue;

      if (config.priceCol && config.priceCol !== col) continue;

      let nameCol = config.nameCol ?? col - 1;
      if (!config.nameCol) {
        while (nameCol >= 1 && !cellText(ws, merges, row, nameCol)) {
          nameCol--;
        }
      }
      if (nameCol < 1) nameCol = Math.max(1, col - 1);

      const colors = detectColorColumns(ws, merges, row, col, config);
      const headerLabel = cellText(ws, merges, row, nameCol) || null;

      events.push({
        row,
        nameCol,
        priceCol: col,
        colors,
        headerLabel,
        detectedBy: "auto",
      });
    }
  }

  // Si el override declara headers y la heurística no los encontró, forzarlos.
  if (config.headerRows?.length) {
    const detectedRows = new Set(events.map((event) => event.row));
    for (const row of config.headerRows) {
      if (detectedRows.has(row)) continue;
      const priceCol = config.priceCol;
      const nameCol = config.nameCol ?? (priceCol ? priceCol - 1 : 0);
      if (!priceCol || !nameCol) {
        warnings.push({
          kind: "header_hint_mismatch",
          row,
          message: `El override declara header en la fila ${row} pero no se pudo reconstruir (falta priceCol/nameCol).`,
        });
        continue;
      }
      events.push({
        row,
        nameCol,
        priceCol,
        colors: detectColorColumns(ws, merges, row, priceCol, config),
        headerLabel: cellText(ws, merges, row, nameCol) || null,
        detectedBy: "config",
      });
    }
  }

  events.sort((a, b) => a.row - b.row || a.priceCol - b.priceCol);
  return events;
}

// ---------------------------------------------------------------------------
// Secciones
// ---------------------------------------------------------------------------

/**
 * Etiqueta que algunas hojas ponen a la izquierda del nombre del producto
 * (por ejemplo "MADERA" en FINA NEGRA - MADERA). No debe confundirse con
 * marcas, títulos de columna, precios ni notas.
 */
function sideSectionLabel(
  ws: ExcelJS.Worksheet,
  merges: MergeRange[],
  row: number,
  nameCol: number,
): string | null {
  if (nameCol <= 1) return null;
  const raw = cellText(ws, merges, row, nameCol - 1);
  const clean = raw.replace(/[*]/g, "").trim();
  if (!clean || clean.length > 40) return null;
  if (parsePrice(raw) != null) return null;
  if (isPedido(raw)) return null;
  if (normalizeKey(raw) === "PARA EQUIPOS") return null;
  if (isPriceNote(raw) || isContactText(raw) || isPriceHeader(raw)) return null;
  if (isKnownBrand(raw)) return null;
  return cleanName(raw);
}

function findSectionBefore(
  ws: ExcelJS.Worksheet,
  merges: MergeRange[],
  headerRow: number,
  nameCol: number,
  priceCol: number,
  sectionRows: Set<number>,
  sectionLabels: string[],
): { section: string | null; row: number | null } {
  for (let row = headerRow - 1; row >= Math.max(1, headerRow - 6); row--) {
    const text = cellText(ws, merges, row, nameCol);
    if (!text) continue;

    if (sectionRows.has(row)) {
      return { section: cleanName(text), row };
    }

    const explicit = sectionLabels.find(
      (label) => normalizeKey(label) === normalizeKey(text),
    );
    if (explicit) return { section: cleanName(text), row };

    if (isPriceNote(text) || isContactText(text)) continue;
    if (isSectionLabel(text)) return { section: cleanName(text), row };
    if (isKnownBrand(text)) continue;
    if (isPriceHeader(text)) continue;
    if (isPedido(text) || normalizeKey(text) === "PARA EQUIPOS") continue;
    if (isTierLabel(text)) return { section: cleanName(text), row };

    const price = parsePrice(readCell(ws, merges, row, priceCol));
    if (price != null) continue;

    let hasStatus = false;
    for (let col = priceCol; col <= Math.min(ws.columnCount, priceCol + 8); col++) {
      if (isNoHay(cellText(ws, merges, row, col))) {
        hasStatus = true;
        break;
      }
    }
    if (!hasStatus && cellText(ws, merges, row, priceCol + 1)) {
      hasStatus = true;
    }
    if (hasStatus) continue;

    // Texto corto sin precio: probable título de sección.
    if (text.length <= 70) return { section: cleanName(text), row };
  }

  return { section: null, row: null };
}

function isSectionRow(
  ws: ExcelJS.Worksheet,
  merges: MergeRange[],
  row: number,
  nameCol: number,
  priceCol: number,
  headerRows: Set<number>,
  config: SheetConfig,
): boolean {
  if (config.skipRows?.includes(row)) return false;

  const name = cellText(ws, merges, row, nameCol);
  if (!name) return false;
  if (normalizeKey(name) === "PARA EQUIPOS") return false;
  if (isPriceNote(name) || isContactText(name)) return false;
  if (isKnownBrand(name)) return false;
  if (isPriceHeader(name)) return false;
  if (parsePrice(readCell(ws, merges, row, priceCol)) != null) return false;

  const merge = mergeAt(merges, row, nameCol);
  if (merge && merge.c1 <= priceCol && merge.c2 >= priceCol) return true;

  if (config.sectionRows?.includes(row)) return true;
  if (config.sectionLabels?.some((label) => normalizeKey(label) === normalizeKey(name))) {
    return true;
  }
  if (headerRows.has(row + 1)) return true;
  if (isTierLabel(name) || isSectionLabel(name)) return true;

  // Título no mergeado seguido de un header en la misma columna de precio.
  for (let rr = row + 1; rr <= Math.min(ws.rowCount, row + 2); rr++) {
    for (let cc = Math.max(1, priceCol - 2); cc <= priceCol + 2; cc++) {
      if (isPriceHeader(cellText(ws, merges, rr, cc))) return true;
    }
  }

  return false;
}

// ---------------------------------------------------------------------------
// Variantes
// ---------------------------------------------------------------------------

function makeVariant(
  model: string,
  price: number,
  status: ProductStatus,
  statusFromSource: boolean,
  color: string | null,
  variantLabel: string | null,
  sku: string,
  sourceRow: number,
): CatalogVariant {
  return {
    sku,
    model,
    color,
    variant_label: variantLabel,
    price_usd: price,
    currency: "USD",
    status,
    source_row: sourceRow,
    status_from_source: statusFromSource,
  };
}

function buildVariants(
  ws: ExcelJS.Worksheet,
  merges: MergeRange[],
  row: number,
  model: string,
  basePrice: number,
  colors: HeaderColor[],
  extraStatusCols: number[],
  mode: "list" | "grid",
  familySlug: string,
  warnings: WarningItem[],
): CatalogVariant[] {
  const colorCols = colors.filter(
    (color) => color.label && color.kind === "color" && !isPedido(color.label),
  );
  const colorColNumbers = new Set(colorCols.map((color) => color.col));
  const statusCols = [
    ...new Set([
      ...colors
        .filter((color) => color.kind === "status")
        .map((color) => color.col),
      ...extraStatusCols.filter((col) => !colorColNumbers.has(col)),
    ]),
  ];
  const statusFromSource = statusCols.some((col) =>
    isNoHay(cellText(ws, merges, row, col)),
  );

  if (mode === "list" || colorCols.length === 0) {
    return [
      makeVariant(
        model,
        basePrice,
        statusFromSource ? "out_of_stock" : "available",
        statusFromSource,
        null,
        null,
        `${familySlug}-std`,
        row,
      ),
    ];
  }

  const variants: CatalogVariant[] = [];
  const seen = new Set<string>();

  for (const headerColor of colorCols) {
    const raw = cellText(ws, merges, row, headerColor.col);
    let price = basePrice;
    let status: ProductStatus = statusFromSource
      ? "out_of_stock"
      : "available";
    let variantStatusFromSource = statusFromSource;

    if (typeof readCell(ws, merges, row, headerColor.col) === "number") {
      const override = parsePrice(readCell(ws, merges, row, headerColor.col));
      if (override != null) {
        price = override;
        warnings.push({
          kind: "color_cell_price",
          row,
          col: headerColor.col,
          message: `La celda de color ${headerColor.label} tiene un precio numérico; se usó como override.`,
          value: raw,
        });
      }
    } else if (isNoHay(raw)) {
      status = "out_of_stock";
      variantStatusFromSource = true;
    } else if (raw && !isPedido(raw)) {
      warnings.push({
        kind: "unexpected_color_value",
        row,
        col: headerColor.col,
        message: `Valor inesperado en columna ${headerColor.label}: "${raw}". Se trató como disponible.`,
        value: raw,
      });
    }

    const colorLike = isColorLike(headerColor.label);
    const color = colorLike ? normalizeColorLabel(headerColor.label) : null;
    const variantLabel = colorLike ? null : headerColor.label;
    const key = `${color ?? ""}|${variantLabel ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const skuColor = slugify(color ?? variantLabel ?? "std") || "std";
    const sku = `${familySlug}-${skuColor}`;

    variants.push(
      makeVariant(
        model,
        price,
        status,
        variantStatusFromSource,
        color,
        variantLabel,
        sku,
        row,
      ),
    );
  }

  if (variants.length === 0) {
    variants.push(
      makeVariant(
        model,
        basePrice,
        statusFromSource ? "out_of_stock" : "available",
        statusFromSource,
        null,
        null,
        `${familySlug}-std`,
        row,
      ),
    );
  }

  return variants;
}

/**
 * Columnas que no son de color pero que igual marcan disponibilidad.
 * La planilla usa celdas "NO HAY" debajo de headers "PEDIDO" o headers vacíos.
 */
function findStatusColumns(
  ws: ExcelJS.Worksheet,
  merges: MergeRange[],
  headerRow: number,
  endRow: number,
  priceCol: number,
  colors: HeaderColor[],
): number[] {
  const colorCols = new Set(colors.map((color) => color.col));
  const result: number[] = [];

  for (const col of [priceCol + 1, priceCol + 2]) {
    if (colorCols.has(col)) continue;
    let found = false;
    for (let row = headerRow + 1; row <= endRow; row++) {
      if (isNoHay(cellText(ws, merges, row, col))) {
        found = true;
        break;
      }
    }
    if (found) result.push(col);
  }

  return result;
}

// ---------------------------------------------------------------------------
// Parseo de una hoja
// ---------------------------------------------------------------------------

function detectPriceNote(
  ws: ExcelJS.Worksheet,
  merges: MergeRange[],
): string | null {
  const matches: Array<{ row: number; text: string }> = [];
  const maxCol = Math.min(ws.columnCount, 20);

  for (let row = 1; row <= ws.rowCount; row++) {
    for (let col = 1; col <= maxCol; col++) {
      const text = cellText(ws, merges, row, col);
      if (!text) continue;
      if (
        /PRECIO FINAL CON IMPUESTOS/i.test(text) ||
        /PRECIO EN USD BILLETE/i.test(text) ||
        /PRECIOS NO INCLUYEN IVA/i.test(text)
      ) {
        matches.push({ row, text: text.replace(/\s+/g, " ").trim() });
      }
    }
  }

  if (matches.length === 0) return null;
  matches.sort((a, b) => a.row - b.row);
  return matches[0].text;
}

function statusOfVariants(variants: CatalogVariant[]): ProductStatus {
  return variants.some((variant) => variant.status === "available")
    ? "available"
    : "out_of_stock";
}

function parseSheet(
  ws: ExcelJS.Worksheet,
  sheetIndex: number,
): SheetParseResult {
  const sheetName = ws.name;
  const config = SHEET_CONFIG[sheetName] ?? {};
  const mode = config.mode ?? "grid";
  const merges = buildMerges(ws);
  const warnings: WarningItem[] = [];
  const categorySlug = slugify(sheetName);

  const priceNote =
    config.priceNote !== undefined
      ? config.priceNote
      : detectPriceNote(ws, merges);

  if (!priceNote) {
    warnings.push({
      kind: "no_price_note",
      row: 0,
      message: "La hoja no tiene una nota de precio detectable en celdas.",
    });
  }

  const events = findHeaderEvents(ws, merges, config, warnings);
  if (events.length === 0) {
    warnings.push({
      kind: "no_header",
      row: 0,
      message: "No se detectó ningún header PRECIO U$D en la hoja.",
    });
  }

  const headerRows = new Set(events.map((event) => event.row));
  const sectionRows = new Set(config.sectionRows ?? []);
  const sectionLabels = config.sectionLabels ?? [];
  const families: CatalogFamily[] = [];
  const pricedRows = new Set<number>();
  const familySlugCount = new Map<string, number>();
  let productRows = 0;
  let metadataRows = 0;

  const eventsByPriceCol = new Map<number, HeaderEvent[]>();
  for (const event of events) {
    const list = eventsByPriceCol.get(event.priceCol) ?? [];
    list.push(event);
    eventsByPriceCol.set(event.priceCol, list);
  }

  for (const [priceCol, blockEvents] of [...eventsByPriceCol.entries()].sort(
    (a, b) => a[0] - b[0],
  )) {
    blockEvents.sort((a, b) => a.row - b.row);

    for (let eventIndex = 0; eventIndex < blockEvents.length; eventIndex++) {
      const event = blockEvents[eventIndex];
      const nextEvent = blockEvents[eventIndex + 1];
      const segmentEnd = nextEvent ? nextEvent.row - 1 : ws.rowCount;
      const nameCol = event.nameCol;

      const initialSection = findSectionBefore(
        ws,
        merges,
        event.row,
        nameCol,
        priceCol,
        sectionRows,
        sectionLabels,
      );

      let section = initialSection.section;
      let sectionRow = initialSection.row;
      let headerLabel = event.headerLabel;
      if (
        headerLabel &&
        (isPedido(headerLabel) ||
          normalizeKey(headerLabel) === "PARA EQUIPOS" ||
          isPriceNote(headerLabel) ||
          isContactText(headerLabel))
      ) {
        headerLabel = null;
      }
      let brand = headerLabel ? isKnownBrand(headerLabel) : null;
      let brandGroup = headerLabel && !brand ? headerLabel : null;
      if (!section) {
        const sideLabel = sideSectionLabel(ws, merges, event.row, nameCol);
        if (sideLabel) {
          section = sideLabel;
          sectionRow = event.row;
        }
      }
      let colors = event.colors.slice();
      const extraStatusCols = findStatusColumns(
        ws,
        merges,
        event.row,
        segmentEnd,
        priceCol,
        colors,
      );

      const seenInBlock = new Map<string, CatalogFamily>();
      let firstPricedRow = true;

      for (let row = event.row + 1; row <= segmentEnd; row++) {
        if (config.skipRows?.includes(row)) {
          metadataRows++;
          continue;
        }

        const nameRaw = cellText(ws, merges, row, nameCol);
        const priceRaw = readCell(ws, merges, row, priceCol);
        const price = parsePrice(priceRaw);
        const colorValues = colors.map((color) =>
          cellText(ws, merges, row, color.col),
        );
        const nonEmptyColorValues = colorValues.filter(Boolean);
        const hasStatusValue = nonEmptyColorValues.some(isNoHay);

        if (!nameRaw && nonEmptyColorValues.length === 0) continue;

        // Fila de producto con precio.
        if (price != null) {
          const name = cleanName(nameRaw);
          if (!name) {
            warnings.push({
              kind: "missing_name",
              row,
              col: priceCol,
              message: `Precio ${price} sin nombre en la columna ${nameCol}.`,
            });
            continue;
          }

          if (isPriceHeader(name)) continue;

          if (firstPricedRow) {
            const sideLabel = sideSectionLabel(ws, merges, row, nameCol);
            if (sideLabel) {
              section = sideLabel;
              sectionRow = row;
            }
            firstPricedRow = false;
          }

          productRows++;
          pricedRows.add(row);

          const baseSlug = slugify(`${sheetName} ${name}`, 80) || "producto";
          const nextCount = (familySlugCount.get(baseSlug) ?? 0) + 1;
          familySlugCount.set(baseSlug, nextCount);
          const slug = nextCount === 1 ? baseSlug : `${baseSlug}-${nextCount}`;

          const variants = buildVariants(
            ws,
            merges,
            row,
            name,
            price,
            colors,
            extraStatusCols,
            mode,
            slug,
            warnings,
          );

          const dedupeKey = JSON.stringify([
            section ?? "",
            normalizeKey(name),
            price,
            variants.map((variant) => [
              variant.color ?? "",
              variant.variant_label ?? "",
              variant.status,
              variant.price_usd,
            ]),
          ]);

          const existing = seenInBlock.get(dedupeKey);
          if (existing) {
            existing.source_rows.push(row);
            warnings.push({
              kind: "duplicate_row",
              row,
              message: `Fila duplicada de "${existing.name}" (filas ${existing.source_rows.join(", ")}).`,
              value: name,
            });
            continue;
          }

          const priceValues = variants.map((variant) => variant.price_usd);
          const productBrand = brand ?? isKnownBrand(name) ?? null;
          // "Apple 13" se lee mal; en la planilla es el iPhone 13.
          const modelName =
            productBrand === "Apple" && /^\d+$/.test(name)
              ? `iPhone ${name}`
              : name;
          // Muchos nombres ya incluyen la marca ("SAMSUNG S24"); no repetirla.
          const brandForDisplay =
            productBrand &&
            !normalizeKey(name).startsWith(`${normalizeKey(productBrand)} `)
              ? productBrand
              : null;
          const displayParts =
            mode === "list"
              ? [name]
              : [
                  sheetName,
                  brandForDisplay,
                  section &&
                  normalizeKey(section) !== normalizeKey(sheetName)
                    ? section
                    : null,
                  modelName,
                ];
          const family: CatalogFamily = {
            id: `hoco-${slug}`,
            slug: `hoco-${slug}`,
            category: sheetName,
            category_slug: categorySlug,
            product_line: section ?? config.label ?? sheetName,
            section,
            brand: productBrand,
            name,
            display_name: displayParts.filter(Boolean).join(" "),
            price_note: priceNote,
            currency: "USD",
            status: statusOfVariants(variants),
            price_from_usd: Math.min(...priceValues),
            price_to_usd: Math.max(...priceValues),
            variants,
            image: null,
            images: [],
            source_rows: [row],
            attributes: {
              source_sheet: sheetName,
              source_name_col: nameCol,
              source_price_col: priceCol,
              source_block: priceCol,
              source_section_row: sectionRow,
              source_section: section,
              header_label: headerLabel,
              brand_group: brandGroup,
              color_header: colors.map((color) =>
                color.kind === "color"
                  ? normalizeColorLabel(color.label)
                  : color.label,
              ),
              parser_mode: mode,
            },
          };

          families.push(family);
          seenInBlock.set(dedupeKey, family);
          continue;
        }

        // Fila de título de sección.
        if (
          isSectionRow(
            ws,
            merges,
            row,
            nameCol,
            priceCol,
            headerRows,
            config,
          ) ||
          config.sectionRows?.includes(row)
        ) {
          section = cleanName(nameRaw);
          sectionRow = row;
          metadataRows++;
          continue;
        }

        // Fila de marca o continuación de header con colores reales.
        if (nameRaw) {
          const knownBrand = isKnownBrand(nameRaw);
          const hasColorLabels =
            nonEmptyColorValues.length > 0 &&
            !hasStatusValue &&
            nonEmptyColorValues.some(
              (value) => !isPedido(value) && !isNoHay(value),
            );

          if (hasColorLabels && colors.length > 0) {
            colors = colors.map((color, index) => {
              const value = colorValues[index];
              if (!value) return color;
              return {
                ...color,
                label: value,
                kind: isPedido(value) ? "status" : "color",
              };
            });
            metadataRows++;
            if (knownBrand) brand = knownBrand;
            else if (!brand && !isTierLabel(nameRaw)) brandGroup = nameRaw;
            continue;
          }

          if (knownBrand) {
            brand = knownBrand;
            brandGroup = nameRaw;
            metadataRows++;
            continue;
          }

          if (
            isPedido(nameRaw) ||
            normalizeKey(nameRaw) === "PARA EQUIPOS" ||
            isPriceNote(nameRaw) ||
            isContactText(nameRaw) ||
            isTierLabel(nameRaw) ||
            isTierLabel(toText(priceRaw)) ||
            isPriceHeader(toText(priceRaw))
          ) {
            metadataRows++;
            continue;
          }
        }

        if (!nameRaw && nonEmptyColorValues.length > 0) {
          warnings.push({
            kind: "missing_name",
            row,
            col: nameCol,
            message: "Fila con colores pero sin nombre de producto.",
          });
          continue;
        }

        if (nameRaw && hasStatusValue) {
          warnings.push({
            kind: "missing_price",
            row,
            col: priceCol,
            message: `"${cleanName(nameRaw)}" tiene estados de color (NO HAY) pero no tiene precio.`,
            value: cleanName(nameRaw),
          });
          continue;
        }

        if (nameRaw) {
          warnings.push({
            kind: "unparsed_row",
            row,
            col: nameCol,
            message: `No se pudo interpretar la fila "${cleanName(nameRaw)}" (precio: "${toText(priceRaw)}").`,
            value: cleanName(nameRaw),
          });
        }
      }
    }
  }

  return {
    sheetIndex,
    sheetName,
    categorySlug,
    mode,
    priceNote,
    rowsRead: ws.rowCount,
    columnsRead: ws.columnCount,
    headerRows: [...headerRows].sort((a, b) => a - b),
    priceCols: [...eventsByPriceCol.keys()].sort((a, b) => a - b),
    productRows,
    uniqueRowsWithPrice: pricedRows.size,
    families,
    images: [],
    imageAnchors: 0,
    warnings,
    metadataRows,
    skippedRows: [...(config.skipRows ?? [])],
  };
}

// ---------------------------------------------------------------------------
// Imágenes
// ---------------------------------------------------------------------------

function extensionFromBuffer(buffer: Buffer): string {
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50) {
    return "png";
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    return "jpg";
  }
  if (
    buffer.length >= 6 &&
    buffer.subarray(0, 3).toString("ascii") === "GIF"
  ) {
    return "gif";
  }
  return "bin";
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath, fsConstants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function extractAndAssignImages(
  wb: ExcelJS.Workbook,
  sheets: SheetParseResult[],
): Promise<{
  anchors: number;
  unique: number;
  extractedFiles: number;
  extractedBytes: number;
  existingFiles: number;
  existingBytes: number;
  skipped: number;
}> {
  const anchors: ImageAnchor[] = [];
  const hashSheets = new Map<string, Set<string>>();

  for (const sheet of sheets) {
    const ws = wb.worksheets[sheet.sheetIndex];
    const images = ws.getImages();
    sheet.imageAnchors = images.length;

    for (const image of images) {
      const imageId = Number(image.imageId);
      const media = wb.getImage(imageId);
      if (!media.buffer) continue;

      const buffer = Buffer.from(media.buffer);
      const hash = createHash("sha1").update(buffer).digest("hex");
      const anchorRow = image.range.tl.nativeRow + 1;
      const anchorCol = image.range.tl.nativeCol + 1;

      let width = 0;
      let height = 0;
      try {
        const metadata = await sharp(buffer).metadata();
        width = metadata.width ?? 0;
        height = metadata.height ?? 0;
      } catch {
        // Si sharp no puede leerla, igual la conservamos salvo que sea obviamente chica.
      }

      const sheetSet = hashSheets.get(hash) ?? new Set<string>();
      sheetSet.add(sheet.sheetName);
      hashSheets.set(hash, sheetSet);

      anchors.push({
        sheetName: sheet.sheetName,
        sheetIndex: sheet.sheetIndex,
        imageId,
        anchorRow,
        anchorCol,
        hash,
        buffer,
        extension: media.extension || extensionFromBuffer(buffer),
        width,
        height,
        sheetsWithHash: 0,
      });
    }
  }

  for (const anchor of anchors) {
    anchor.sheetsWithHash = hashSheets.get(anchor.hash)?.size ?? 1;
  }

  const familiesBySheet = new Map<string, CatalogFamily[]>();
  for (const sheet of sheets) {
    familiesBySheet.set(sheet.sheetName, sheet.families);
  }

  const fileByHash = new Map<string, string>();
  const assignedByFamily = new Map<string, Set<string>>();
  let extractedFiles = 0;
  let extractedBytes = 0;
  let existingFiles = 0;
  let existingBytes = 0;
  let skipped = 0;

  for (const anchor of anchors) {
    const isBanner =
      (anchor.height > 0 && anchor.height < 120) ||
      (anchor.width > 0 && anchor.height > 0 && anchor.width / anchor.height > 4);
    const isUbiquitous = anchor.sheetsWithHash >= 8;

    if (isBanner || isUbiquitous) {
      skipped++;
      continue;
    }

    let publicUrl = fileByHash.get(anchor.hash);
    if (!publicUrl) {
      const families = familiesBySheet.get(anchor.sheetName) ?? [];
      const nearest = findNearestFamily(
        families,
        anchor.anchorRow,
        anchor.anchorCol,
      );
      const base =
        slugify(`${anchor.sheetName} ${nearest?.name ?? "producto"}`, 60) ||
        "producto";
      const extension =
        anchor.extension === "jpeg" ? "jpg" : anchor.extension || "bin";
      const fileName = `${base}-${anchor.hash.slice(0, 8)}.${extension}`;
      const filePath = path.join(PRODUCTS_DIR, fileName);
      publicUrl = `${PRODUCTS_URL_PREFIX}/${fileName}`;
      fileByHash.set(anchor.hash, publicUrl);

      if (await fileExists(filePath)) {
        existingFiles++;
        existingBytes += (await stat(filePath)).size;
      } else {
        await writeFile(filePath, anchor.buffer);
        extractedFiles++;
        extractedBytes += anchor.buffer.length;
      }
    }

    const families = familiesBySheet.get(anchor.sheetName) ?? [];
    const nearest = findNearestFamily(
      families,
      anchor.anchorRow,
      anchor.anchorCol,
    );
    if (!nearest) continue;

    const key = `${anchor.sheetName}:${nearest.id}`;
    const assigned = assignedByFamily.get(key) ?? new Set<string>();
    if (assigned.has(publicUrl)) continue;
    if (assigned.size >= 6) continue;

    assigned.add(publicUrl);
    assignedByFamily.set(key, assigned);
    nearest.images.push(publicUrl);
    if (!nearest.image) nearest.image = publicUrl;

    const sheet = sheets.find((item) => item.sheetName === anchor.sheetName);
    if (sheet && !sheet.images.includes(publicUrl)) {
      sheet.images.push(publicUrl);
    }
  }

  for (const family of familiesBySheet.values()) {
    for (const item of family) {
      item.images.sort();
      if (!item.image && item.images.length > 0) {
        item.image = item.images[0];
      }
    }
  }

  return {
    anchors: anchors.length,
    unique: hashSheets.size,
    extractedFiles,
    extractedBytes,
    existingFiles,
    existingBytes,
    skipped,
  };
}

function findNearestFamily(
  families: CatalogFamily[],
  row: number,
  col: number,
): CatalogFamily | null {
  if (families.length === 0) return null;
  let best: CatalogFamily | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const family of families) {
    const columnDistance = Math.abs(
      family.attributes.source_price_col - col,
    );
    for (const sourceRow of family.source_rows) {
      // La fila pesa más que la columna; la columna desempata bloques laterales.
      const distance = Math.abs(sourceRow - row) * 100 + columnDistance;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = family;
      }
    }
  }

  return best;
}

// ---------------------------------------------------------------------------
// Reporte
// ---------------------------------------------------------------------------

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function warningLabel(kind: string): string {
  const labels: Record<string, string> = {
    missing_price: "Sin precio",
    missing_name: "Sin nombre",
    unexpected_color_value: "Color inesperado",
    color_cell_price: "Precio en celda de color",
    duplicate_row: "Fila duplicada",
    unparsed_row: "Fila no parseada",
    no_price_note: "Sin nota de precio",
    no_header: "Sin header",
    header_hint_mismatch: "Header de config no encontrado",
  };
  return labels[kind] ?? kind;
}

function buildReport(
  sheets: SheetParseResult[],
  meta: CatalogMeta,
  categories: CatalogCategory[],
): string {
  const lines: string[] = [];
  const date = new Date(meta.generated_at);
  const totalFamilies = meta.family_count;
  const totalVariants = meta.variant_count;

  lines.push("# Import report — catálogo Hoco");
  lines.push("");
  lines.push(`- **Fuente:** \`${meta.source_file}\` (${formatBytes(meta.source_size_bytes)})`);
  lines.push(`- **Generado:** ${date.toISOString()}`);
  lines.push(`- **Parser:** v${meta.parser_version}`);
  lines.push(`- **Moneda:** ${meta.currency} (sin conversión a ARS)`);
  lines.push("");

  lines.push("## Resumen");
  lines.push("");
  lines.push("| Métrica | Valor |");
  lines.push("| --- | ---: |");
  lines.push(`| Hojas leídas | ${meta.sheet_count} |`);
  lines.push(`| Filas con nombre + precio (celdas de bloque) | ${meta.product_rows} |`);
  lines.push(`| Filas únicas con al menos un precio | ${meta.unique_rows_with_price} |`);
  lines.push(`| Productos/familias generados | ${totalFamilies} |`);
  lines.push(`| Variantes generadas | ${totalVariants} |`);
  lines.push(`| Warnings | ${meta.warnings_count} |`);
  lines.push(`| Imágenes embebidas (anclas) | ${meta.images.anchors} |`);
  lines.push(`| Imágenes únicas | ${meta.images.unique} |`);
  lines.push(
    `| Archivos de imagen escritos (nuevos) | ${meta.images.extracted_files} (${formatBytes(meta.images.extracted_bytes)}) |`,
  );
  lines.push(
    `| Archivos de imagen ya presentes | ${meta.images.existing_files} (${formatBytes(meta.images.existing_bytes)}) |`,
  );
  lines.push(`| Imágenes salteadas (logo/sello) | ${meta.images.skipped} |`);
  lines.push(
    `| Productos con al menos una imagen | ${meta.images.assigned} |`,
  );
  lines.push(
    `| Imágenes asignadas (referencias totales) | ${meta.images.assigned_total} |`,
  );
  lines.push("");

  lines.push(
    `> **Sobre el conteo de celdas:** el parser procesa ${meta.product_rows} celdas nombre+precio, no ${meta.unique_rows_with_price} filas físicas. Varias hojas (\`GLASS CURVO 9D TABLET\`, \`V.T. CAMARA,RELOJ, FILM MI BAND\`) tienen **dos bloques laterales** en la misma fila, cada uno con su propio producto y precio; ambos se conservan. La columna \`Únicas\` de la tabla muestra las filas físicas de Excel con al menos un precio.`,
  );
  lines.push("");

  lines.push("## Conteo por hoja");
  lines.push("");
  lines.push(
    "| # | Hoja | Filas leídas | Filas con precio | Únicas | Productos | Variantes | Imágenes | Warnings | No parseadas |",
  );
  lines.push("| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");

  for (const sheet of sheets) {
    const unparsed = sheet.warnings.filter((warning) =>
      ["missing_price", "missing_name", "unparsed_row"].includes(warning.kind),
    ).length;
    lines.push(
      `| ${sheet.sheetIndex + 1} | ${escapeTable(sheet.sheetName)} | ${sheet.rowsRead} | ${sheet.productRows} | ${sheet.uniqueRowsWithPrice} | ${sheet.families.length} | ${sheet.families.reduce((sum, family) => sum + family.variants.length, 0)} | ${sheet.images.length} | ${sheet.warnings.length} | ${unparsed} |`,
    );
  }

  lines.push("");
  lines.push("## Detalle por hoja");
  lines.push("");

  for (const sheet of sheets) {
    const variantCount = sheet.families.reduce(
      (sum, family) => sum + family.variants.length,
      0,
    );
    const unparsed = sheet.warnings.filter((warning) =>
      ["missing_price", "missing_name", "unparsed_row"].includes(warning.kind),
    );
    const otherWarnings = sheet.warnings.filter(
      (warning) =>
        !["missing_price", "missing_name", "unparsed_row"].includes(
          warning.kind,
        ),
    );

    lines.push(`### ${sheet.sheetIndex + 1}. ${sheet.sheetName}`);
    lines.push("");
    lines.push(
      `- Modo: **${sheet.mode}** · filas: ${sheet.rowsRead} · columnas: ${sheet.columnsRead}`,
    );
    lines.push(
      `- Headers detectados: ${sheet.headerRows.length > 0 ? sheet.headerRows.join(", ") : "ninguno"} · columnas de precio: ${sheet.priceCols.length > 0 ? sheet.priceCols.join(", ") : "ninguna"}`,
    );
    lines.push(
      `- Nota de precio: ${sheet.priceNote ? `"${sheet.priceNote}"` : "**sin nota detectable**"}`,
    );
    lines.push(
      `- Filas con precio: ${sheet.productRows} · únicas: ${sheet.uniqueRowsWithPrice} · productos: ${sheet.families.length} · variantes: ${variantCount}`,
    );
    lines.push(
      `- Filas de metadata (marcas/títulos): ${sheet.metadataRows} · imágenes asignadas: ${sheet.images.length}`,
    );
    if (sheet.skippedRows.length > 0) {
      lines.push(`- Filas salteadas por config: ${sheet.skippedRows.join(", ")}`);
    }

    if (otherWarnings.length > 0) {
      lines.push("");
      lines.push("**Warnings de layout:**");
      for (const warning of otherWarnings.slice(0, 20)) {
        const row = warning.row > 0 ? `fila ${warning.row}` : "hoja";
        lines.push(
          `- ${row}: ${warningLabel(warning.kind)} — ${warning.message}`,
        );
      }
      if (otherWarnings.length > 20) {
        lines.push(`- … y ${otherWarnings.length - 20} warnings más.`);
      }
    }

    if (unparsed.length > 0) {
      lines.push("");
      lines.push("**Filas no parseadas / sin precio:**");
      for (const warning of unparsed.slice(0, 40)) {
        lines.push(
          `- Fila ${warning.row}: ${warningLabel(warning.kind)} — ${warning.message}`,
        );
      }
      if (unparsed.length > 40) {
        lines.push(`- … y ${unparsed.length - 40} filas más.`);
      }
    }

    lines.push("");
  }

  lines.push("## Categorías generadas");
  lines.push("");
  lines.push("| Categoría | Productos | Variantes | Imágenes |");
  lines.push("| --- | ---: | ---: | ---: |");
  for (const category of categories) {
    lines.push(
      `| ${escapeTable(category.name)} | ${category.family_count} | ${category.variant_count} | ${category.image_count} |`,
    );
  }

  lines.push("");
  lines.push("## Notas de implementación");
  lines.push("");
  lines.push(
    "- Las celdas de color vacías se interpretan como **disponible**. La planilla usa `NO HAY` para marcar excepciones; no se inventa stock.",
  );
  lines.push(
    "- Las columnas `PEDIDO` no generan variantes: se usan como columna de estado. Si la celda dice `NO HAY`, el producto o la variante queda `out_of_stock`; si está vacía, se considera disponible.",
  );
  lines.push(
    "- Las filas repetidas con el mismo nombre, precio y colores se deduplican y se reportan como `Fila duplicada`.",
  );
  lines.push(
    "- Las imágenes se deduplican por hash SHA-1. Se descartan banners (relación de aspecto > 4) y sellos chicos (<120 px de alto). La asignación a producto es por fila más cercana y, para desempatar bloques laterales, por cercanía a la columna de precio. Puede ser aproximada. Las categorías guardan todas las imágenes de la hoja como fallback.",
  );
  lines.push(
    "- `AUTOFOCUS` y `FUNDAS TABLETS` no tienen nota de precio visible en celdas; se deja `price_note: null` y se reporta.",
  );
  lines.push(
    "- No se convierte a ARS, no se aplica margen y no se toca Supabase.",
  );
  lines.push("");

  return lines.join("\n");
}

function escapeTable(value: string): string {
  return value.replace(/\|/g, "\\|");
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const startedAt = Date.now();

  try {
    await readFile(SOURCE_PATH);
  } catch {
    console.error(`No se encontró el Excel fuente: ${SOURCE_PATH}`);
    console.error("Colocá el archivo en data/source/ (está gitignoreado).");
    process.exit(1);
  }

  await mkdir(GENERATED_DIR, { recursive: true });
  await mkdir(PRODUCTS_DIR, { recursive: true });

  const sourceStats = await import("node:fs/promises").then((fs) =>
    fs.stat(SOURCE_PATH),
  );

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(SOURCE_PATH);

  const sheets: SheetParseResult[] = [];
  for (let index = 0; index < wb.worksheets.length; index++) {
    sheets.push(parseSheet(wb.worksheets[index], index));
  }

  const imageStats = await extractAndAssignImages(wb, sheets);

  const families = sheets.flatMap((sheet) => sheet.families);
  const variants = families.flatMap((family) => family.variants);
  const warnings = sheets.flatMap((sheet) => sheet.warnings);

  const categoryBySlug = new Map<string, CatalogCategory>();
  for (const sheet of sheets) {
    const sheetImages = sheet.images;
    categoryBySlug.set(sheet.categorySlug, {
      slug: sheet.categorySlug,
      name: sheet.sheetName,
      order: sheet.sheetIndex,
      price_notes: sheet.priceNote ? [sheet.priceNote] : [],
      family_count: sheet.families.length,
      variant_count: sheet.families.reduce(
        (sum, family) => sum + family.variants.length,
        0,
      ),
      image_count: sheetImages.length,
      images: sheetImages,
    });
  }

  const imagesAssigned = families.filter(
    (family) => family.images.length > 0,
  ).length;
  const imagesAssignedTotal = families.reduce(
    (sum, family) => sum + family.images.length,
    0,
  );

  const meta: CatalogMeta = {
    parser_version: PARSER_VERSION,
    source_file: SOURCE_REL,
    source_size_bytes: sourceStats.size,
    generated_at: new Date().toISOString(),
    currency: "USD",
    sheet_count: sheets.length,
    family_count: families.length,
    variant_count: variants.length,
    product_rows: sheets.reduce((sum, sheet) => sum + sheet.productRows, 0),
    unique_rows_with_price: sheets.reduce(
      (sum, sheet) => sum + sheet.uniqueRowsWithPrice,
      0,
    ),
    warnings_count: warnings.length,
    images: {
      anchors: imageStats.anchors,
      unique: imageStats.unique,
      extracted_files: imageStats.extractedFiles,
      extracted_bytes: imageStats.extractedBytes,
      existing_files: imageStats.existingFiles,
      existing_bytes: imageStats.existingBytes,
      skipped: imageStats.skipped,
      assigned: imagesAssigned,
      assigned_total: imagesAssignedTotal,
    },
  };

  const catalog: Catalog = {
    meta,
    categories: [...categoryBySlug.values()].sort(
      (a, b) => a.order - b.order,
    ),
    families,
  };

  await writeFile(
    CATALOG_PATH,
    `${JSON.stringify(catalog, null, 2)}\n`,
    "utf8",
  );

  const report = buildReport(
    sheets,
    meta,
    [...categoryBySlug.values()].sort((a, b) => a.order - b.order),
  );
  await writeFile(REPORT_PATH, `${report}\n`, "utf8");

  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log("");
  console.log(`✓ ${sheets.length} hojas leídas`);
  console.log(
    `✓ ${meta.family_count} productos / ${meta.variant_count} variantes (USD)`,
  );
  const totalImageFiles =
    meta.images.extracted_files + meta.images.existing_files;
  const totalImageBytes =
    meta.images.extracted_bytes + meta.images.existing_bytes;
  console.log(
    `✓ ${totalImageFiles} imágenes (${formatBytes(totalImageBytes)}) en client/public/products/ — ${meta.images.extracted_files} nuevas`,
  );
  console.log(
    `✓ catalog.json (${formatBytes((await readFile(CATALOG_PATH)).length)})`,
  );
  console.log(`✓ import-report.md`);
  if (meta.warnings_count > 0) {
    console.log(
      `⚠ ${meta.warnings_count} warnings — revisá data/generated/import-report.md`,
    );
  }
  console.log(`  ${elapsed}s`);
}

main().catch((error) => {
  console.error("Falló el importador:", error);
  process.exit(1);
});
