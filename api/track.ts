/**
 * Colector de telemetría del catálogo (Vercel Function).
 *
 * POST /api/track  { events: TelemetryEvent[] }
 *
 * Destino:
 * - Si están SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY → tabla `web_events`.
 * - Si no, modo log (console): los eventos quedan en los logs de Vercel.
 *
 * Nunca rompe la página: ante cualquier error responde 200 salvo método
 * inválido, porque la telemetría es fire-and-forget desde el cliente.
 */

export interface TrackEvent {
  type: string;
  ts: number;
  visitorId: string;
  sessionId: string;
  path: string;
  data: Record<string, unknown>;
}

interface TrackRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface TrackResponse {
  status: (code: number) => TrackResponse;
  json: (body: unknown) => TrackResponse;
}

const ACCEPTED_TYPES = new Set([
  "page_view",
  "catalog_view",
  "search",
  "search_zero",
  "add_to_cart",
  "cart_whatsapp_click",
  "whatsapp_float_click",
]);

const MAX_EVENTS = 50;
const MAX_DATA_BYTES = 8192;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const boundedString = (value: unknown, max: number, fallback = ""): string =>
  typeof value === "string" ? value.slice(0, max) : fallback;

function sanitizeData(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) return {};
  try {
    if (JSON.stringify(value).length > MAX_DATA_BYTES) return {};
  } catch {
    return {};
  }
  return value;
}

export function validateEvents(input: unknown): TrackEvent[] {
  const list: unknown[] = Array.isArray(input)
    ? input
    : isRecord(input) && Array.isArray(input.events)
      ? input.events
      : isRecord(input) && typeof input.type === "string"
        ? [input]
        : [];

  const events: TrackEvent[] = [];

  for (const raw of list.slice(0, MAX_EVENTS)) {
    if (!isRecord(raw)) continue;
    const type = boundedString(raw.type, 64);
    const visitorId = boundedString(raw.visitorId, 128);
    if (!ACCEPTED_TYPES.has(type) || !visitorId) continue;

    const ts =
      typeof raw.ts === "number" && Number.isFinite(raw.ts) && raw.ts > 0
        ? raw.ts
        : Date.now();

    events.push({
      type,
      ts,
      visitorId,
      sessionId: boundedString(raw.sessionId, 128),
      path: boundedString(raw.path, 256, "/"),
      data: sanitizeData(raw.data),
    });
  }

  return events;
}

function parseBody(body: unknown): unknown {
  if (typeof body === "string") {
    try {
      return JSON.parse(body) as unknown;
    } catch {
      return null;
    }
  }
  return body ?? null;
}

async function storeInSupabase(events: TrackEvent[]): Promise<number> {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || events.length === 0) return 0;

  const rows = events.map((event) => ({
    visitor_id: event.visitorId,
    session_id: event.sessionId || null,
    type: event.type,
    path: event.path,
    data: event.data,
    created_at: new Date(event.ts).toISOString(),
  }));

  const response = await fetch(`${url}/rest/v1/web_events`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify(rows),
  });

  if (!response.ok) {
    throw new Error(`Supabase ${response.status}: ${await response.text()}`);
  }

  return rows.length;
}

export default async function handler(
  req: TrackRequest,
  res: TrackResponse,
): Promise<void> {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "method_not_allowed" });
    return;
  }

  const events = validateEvents(parseBody(req.body));
  if (events.length === 0) {
    res.status(200).json({ ok: true, received: 0, stored: 0 });
    return;
  }

  const hasSupabase =
    Boolean(process.env.SUPABASE_URL) &&
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (!hasSupabase) {
    console.info("[track:log]", JSON.stringify(events));
    res.status(200).json({ ok: true, received: events.length, stored: 0, mode: "log" });
    return;
  }

  try {
    const stored = await storeInSupabase(events);
    res.status(200).json({ ok: true, received: events.length, stored, mode: "supabase" });
  } catch (error) {
    console.error("[track] error de destino", error);
    res.status(200).json({ ok: true, received: events.length, stored: 0, mode: "error" });
  }
}
