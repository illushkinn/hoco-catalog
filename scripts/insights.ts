/**
 * Insights de demanda a partir de la telemetría del catálogo.
 *
 * Uso:
 *   pnpm insights -- --file data/events.jsonl
 *   pnpm insights                 (fuente Supabase si está configurada)
 *
 * Salida: data/generated/insights.md con demanda detectada y acciones
 * sugeridas por reglas simples y auditables (sin LLM: la capa "agéntica"
 * consume este reporte ya estructurado).
 */
import { mkdir, writeFile } from "node:fs/promises";
import {
  asString,
  countBy,
  loadEvents,
  type TelemetryEvent,
} from "./events-source";

const OUTPUT = "data/generated/insights.md";

function section(title: string, rows: Array<{ key: string; count: number }>): string[] {
  if (rows.length === 0) return [`### ${title}`, "", "_Sin datos._", ""];
  return [
    `### ${title}`,
    "",
    ...rows.slice(0, 20).map((row) => `- ${row.key} (${row.count})`),
    "",
  ];
}

function buildReport(events: TelemetryEvent[], source: string): string {
  const byType = countBy(events.map((event) => event.type));
  const searches = countBy(
    events
      .filter((event) => event.type === "search")
      .map((event) => asString(event.data.query))
      .filter(Boolean),
  );
  const zeroSearches = countBy(
    events
      .filter((event) => event.type === "search_zero")
      .map((event) => asString(event.data.query))
      .filter(Boolean),
  );
  const catalogViews = countBy(
    events
      .filter((event) => event.type === "catalog_view")
      .map(
        (event) =>
          `${asString(event.data.name) || asString(event.data.category)}`,
      )
      .filter(Boolean),
  );
  const cartAdds = countBy(
    events
      .filter((event) => event.type === "add_to_cart")
      .map((event) => asString(event.data.name) || asString(event.data.sku))
      .filter(Boolean),
  );

  const searchVisitors = new Set(
    events
      .filter((event) => event.type === "search" || event.type === "search_zero")
      .map((event) => event.visitorId),
  ).size;
  const cartVisitors = new Set(
    events
      .filter((event) => event.type === "add_to_cart")
      .map((event) => event.visitorId),
  ).size;
  const whatsappVisitors = new Set(
    events
      .filter(
        (event) =>
          event.type === "cart_whatsapp_click" ||
          event.type === "whatsapp_float_click",
      )
      .map((event) => event.visitorId),
  ).size;

  const actions: string[] = [];
  for (const zero of zeroSearches) {
    if (zero.count >= 2) {
      actions.push(
        `- **Demanda sin oferta**: "${zero.key}" se buscó ${zero.count} veces sin resultados. Conseguí stock/proveedor o una página de aviso con WhatsApp.`,
      );
    }
  }
  for (const search of searches.slice(0, 5)) {
    const added = cartAdds.some((item) => item.key.length > 0);
    if (!added) {
      actions.push(
        `- **Oportunidad de conversión**: "${search.key}" es de lo más buscado (${search.count}) y todavía no genera agregados al carrito. Revisar precio y foto de esos productos.`,
      );
      break;
    }
  }
  for (const top of cartAdds.slice(0, 3)) {
    actions.push(
      `- **Reponer/destacar**: "${top.key}" se agregó ${top.count} veces al carrito. Asegurar stock y foto real.`,
    );
  }
  if (actions.length === 0) {
    actions.push("- Sin acciones urgentes con los datos actuales.");
  }

  return [
    "# Insights de demanda — Catálogo Hoco",
    "",
    `Fuente: ${source} · Eventos analizados: ${events.length}`,
    "",
    "## Embudo (visitantes únicos)",
    "",
    `- Búsqueda: ${searchVisitors}`,
    `- Agregó al carrito: ${cartVisitors}`,
    `- Clic a WhatsApp: ${whatsappVisitors}`,
    "",
    "## Eventos por tipo",
    "",
    ...section("Conteo", byType),
    "## Lo más buscado",
    "",
    ...section("Búsquedas con resultados", searches),
    ...section("Búsquedas sin resultado", zeroSearches),
    "## Interés por categoría",
    "",
    ...section("Vistas de categoría", catalogViews),
    "## Productos más agregados al carrito",
    "",
    ...section("Agregados", cartAdds),
    "## Acciones sugeridas",
    "",
    ...actions,
    "",
  ].join("\n");
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const fileArg = args.find((arg) => arg.startsWith("--file="))?.slice(7) ??
    (() => {
      const index = args.indexOf("--file");
      return index >= 0 ? args[index + 1] : undefined;
    })();

  await mkdir("data/generated", { recursive: true });

  let events: TelemetryEvent[] = [];
  let source = "sin fuente";
  try {
    const loaded = await loadEvents(fileArg);
    events = loaded.events;
    source = loaded.source;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const skeleton = [
      "# Insights de demanda — Catálogo Hoco",
      "",
      "## Sin datos todavía",
      "",
      message,
      "",
      "Cómo alimentarlo:",
      "",
      "1. Creá el proyecto Supabase y corré `db/migrations/0002_web_events.sql`.",
      "2. Cargá `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` en `.env.local` (y en Vercel).",
      "3. La web empieza a registrar eventos en `/api/track` automáticamente.",
      "4. Alternativa local: exportá eventos a `data/events.jsonl` y corré `pnpm insights -- --file data/events.jsonl`.",
      "",
    ].join("\n");
    await writeFile(OUTPUT, skeleton, "utf8");
    console.warn(`Sin fuente de eventos. Reporte vacío en ${OUTPUT}`);
    return;
  }

  await writeFile(OUTPUT, buildReport(events, source), "utf8");
  console.log(`✓ Insights generados en ${OUTPUT} (${events.length} eventos)`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
