/**
 * Lectura de eventos de telemetría para los scripts de CRM/insights.
 *
 * Fuentes (en orden):
 * 1. `--file <ruta>`: JSONL (una línea por evento) o JSON (array / {events}).
 * 2. Supabase: GET /rest/v1/web_events (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY).
 */
import { readFile } from "node:fs/promises";

export interface TelemetryEvent {
  type: string;
  ts: number;
  visitorId: string;
  sessionId: string;
  path: string;
  data: Record<string, unknown>;
}

export function loadEnvLocal(): void {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // Opcional: las variables pueden venir del entorno (Vercel/CI).
  }
}

function parseEventFile(raw: string): TelemetryEvent[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const looksJsonl =
    trimmed.startsWith("{") && trimmed.includes("\n{");
  if (looksJsonl) {
    return trimmed
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => JSON.parse(line) as TelemetryEvent);
  }

  const parsed: unknown = JSON.parse(trimmed);
  if (Array.isArray(parsed)) return parsed as TelemetryEvent[];
  if (
    parsed &&
    typeof parsed === "object" &&
    Array.isArray((parsed as { events?: unknown }).events)
  ) {
    return (parsed as { events: TelemetryEvent[] }).events;
  }
  return [];
}

interface SupabaseEventRow {
  visitor_id: string;
  session_id: string | null;
  type: string;
  path: string | null;
  data: Record<string, unknown>;
  created_at: string;
}

async function fetchFromSupabase(): Promise<TelemetryEvent[]> {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Sin fuente de eventos: pasá --file <eventos.jsonl> o configurá SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY en .env.local.",
    );
  }

  const response = await fetch(
    `${url}/rest/v1/web_events?select=visitor_id,session_id,type,path,data,created_at&order=created_at.asc&limit=5000`,
    {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    },
  );
  if (!response.ok) {
    throw new Error(`Supabase ${response.status}: ${await response.text()}`);
  }

  const rows = (await response.json()) as SupabaseEventRow[];
  return rows.map((row) => ({
    type: row.type,
    ts: new Date(row.created_at).getTime(),
    visitorId: row.visitor_id,
    sessionId: row.session_id ?? "",
    path: row.path ?? "/",
    data: row.data ?? {},
  }));
}

export async function loadEvents(file?: string): Promise<{
  events: TelemetryEvent[];
  source: string;
}> {
  loadEnvLocal();

  if (file) {
    const raw = await readFile(file, "utf8");
    return { events: parseEventFile(raw), source: file };
  }

  return { events: await fetchFromSupabase(), source: "supabase:web_events" };
}

export function groupByVisitor(
  events: TelemetryEvent[],
): Map<string, TelemetryEvent[]> {
  const groups = new Map<string, TelemetryEvent[]>();
  for (const event of events) {
    const list = groups.get(event.visitorId) ?? [];
    list.push(event);
    groups.set(event.visitorId, list);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => a.ts - b.ts);
  }
  return groups;
}

export function countBy(
  items: string[],
): Array<{ key: string; count: number }> {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
  return [...counts.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

export const asString = (value: unknown): string =>
  typeof value === "string" ? value : "";

export const asNumber = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;
