/**
 * Puente telemetría → Odoo CRM.
 *
 * Lee los eventos del catálogo, los agrupa por visitante y crea un lead
 * (`crm.lead`) por visitante con el resumen de su demanda: búsquedas,
 * búsquedas sin resultado, productos agregados al carrito y clics a WhatsApp.
 *
 * Uso:
 *   pnpm crm:bridge -- --file data/events.jsonl          (dry-run, default)
 *   pnpm crm:bridge -- --file data/events.jsonl --send   (crea leads en Odoo)
 *
 * Envío real requiere en .env.local:
 *   ODOO_URL, ODOO_DB, ODOO_USERNAME, ODOO_PASSWORD
 *
 * Compatible con Odoo Community y Enterprise (JSON-RPC estándar).
 */
import { mkdir, writeFile } from "node:fs/promises";
import {
  asString,
  countBy,
  groupByVisitor,
  loadEnvLocal,
  loadEvents,
  type TelemetryEvent,
} from "./events-source";

const PREVIEW_PATH = "data/generated/odoo-leads-preview.md";

interface OdooLead {
  name: string;
  type: "lead";
  description: string;
}

function buildLead(visitorId: string, events: TelemetryEvent[]): OdooLead {
  const first = events[0];
  const day = first
    ? new Date(first.ts).toLocaleDateString("es-AR")
    : "sin fecha";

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
  const cartItems = countBy(
    events
      .filter((event) => event.type === "add_to_cart")
      .map((event) => asString(event.data.name) || asString(event.data.sku))
      .filter(Boolean),
  );
  const whatsappClicks = events.filter(
    (event) =>
      event.type === "cart_whatsapp_click" ||
      event.type === "whatsapp_float_click",
  ).length;
  const views = events.filter((event) => event.type === "catalog_view")
    .length;

  const lines: string[] = [
    `Señales de uso del catálogo web (hococatalog.vercel.app)`,
    `Visitante anónimo: ${visitorId}`,
    `Primera señal: ${day} · Eventos: ${events.length} · Vistas de categoría: ${views} · Clics a WhatsApp: ${whatsappClicks}`,
    "",
  ];

  if (searches.length > 0) {
    lines.push(
      "Búsquedas:",
      ...searches.slice(0, 10).map((s) => `- ${s.key} (${s.count})`),
      "",
    );
  }
  if (zeroSearches.length > 0) {
    lines.push(
      "Búsquedas sin resultado (demanda sin oferta):",
      ...zeroSearches.slice(0, 10).map((s) => `- ${s.key} (${s.count})`),
      "",
    );
  }
  if (cartItems.length > 0) {
    lines.push(
      "Agregados al carrito:",
      ...cartItems.slice(0, 15).map((s) => `- ${s.key} (${s.count})`),
      "",
    );
  }

  const topSearch = searches[0]?.key ?? zeroSearches[0]?.key;
  const name = topSearch
    ? `Web Hoco – busca ${topSearch} (${day})`
    : `Web Hoco – visitante ${visitorId.slice(0, 8)} (${day})`;

  return { name: name.slice(0, 120), type: "lead", description: lines.join("\n") };
}

async function rpc<T>(
  baseUrl: string,
  service: string,
  method: string,
  args: unknown[],
): Promise<T> {
  const response = await fetch(`${baseUrl}/jsonrpc`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      method: "call",
      params: { service, method, args },
      id: Date.now(),
    }),
  });
  if (!response.ok) {
    throw new Error(`Odoo HTTP ${response.status}: ${await response.text()}`);
  }
  const payload = (await response.json()) as {
    result?: T;
    error?: { data?: { message?: string }; message?: string };
  };
  if (payload.error) {
    throw new Error(
      payload.error.data?.message ?? payload.error.message ?? "Error Odoo",
    );
  }
  return payload.result as T;
}

async function sendLeads(leads: OdooLead[]): Promise<number[]> {
  loadEnvLocal();
  const url = process.env.ODOO_URL?.replace(/\/+$/, "");
  const db = process.env.ODOO_DB;
  const username = process.env.ODOO_USERNAME;
  const password = process.env.ODOO_PASSWORD;

  if (!url || !db || !username || !password) {
    throw new Error(
      "Faltan ODOO_URL, ODOO_DB, ODOO_USERNAME u ODOO_PASSWORD en .env.local. Revisá la cabecera de este script.",
    );
  }

  const uid = await rpc<number>(url, "common", "authenticate", [
    db,
    username,
    password,
    {},
  ]);
  if (!uid) throw new Error("Odoo rechazó la autenticación.");

  const ids: number[] = [];
  for (const lead of leads) {
    const id = await rpc<number>(url, "object", "execute_kw", [
      db,
      uid,
      password,
      "crm.lead",
      "create",
      [lead],
    ]);
    ids.push(id);
    console.log(`  ✓ Lead creado: #${id} — ${lead.name}`);
  }
  return ids;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const send = args.includes("--send");
  const fileArg = args.find((arg) => arg.startsWith("--file="))?.slice(7) ??
    (() => {
      const index = args.indexOf("--file");
      return index >= 0 ? args[index + 1] : undefined;
    })();

  const { events, source } = await loadEvents(fileArg);
  const groups = groupByVisitor(events);
  const leads = [...groups.entries()]
    .map(([visitorId, visitorEvents]) => ({
      visitorId,
      lead: buildLead(visitorId, visitorEvents),
      sort: visitorEvents.length,
    }))
    .sort((a, b) => b.sort - a.sort)
    .map((entry) => entry.lead);

  console.log(`Fuente: ${source}`);
  console.log(`Eventos: ${events.length} · Visitantes: ${groups.size}`);
  console.log(`Leads a crear: ${leads.length}`);

  if (!send) {
    await mkdir("data/generated", { recursive: true });
    const preview = [
      "# Vista previa de leads para Odoo (dry-run)",
      "",
      `Eventos: ${events.length} · Visitantes: ${groups.size} · Leads: ${leads.length}`,
      "",
      ...leads.flatMap((lead) => [
        `## ${lead.name}`,
        "",
        lead.description,
        "",
      ]),
    ].join("\n");
    await writeFile(PREVIEW_PATH, preview, "utf8");
    console.log(`✓ Dry-run: vista previa en ${PREVIEW_PATH}`);
    console.log("  Para crearlos de verdad: pnpm crm:bridge -- --send");
    return;
  }

  if (leads.length === 0) {
    console.log("Sin leads para enviar.");
    return;
  }

  const ids = await sendLeads(leads);
  console.log(`✓ ${ids.length} leads creados en Odoo: ${ids.join(", ")}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
