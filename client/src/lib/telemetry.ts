/**
 * Telemetría del catálogo: registra la demanda (búsquedas, vistas,
 * agregados al carrito, clics a WhatsApp) para alimentar el CRM.
 *
 * - Sin datos personales: solo un ID anónimo de visitante en localStorage.
 * - Respeta `Do Not Track`.
 * - Los eventos se guardan en un buffer local y se envían a `/api/track`
 *   con `sendBeacon` (sobrevive al cierre de pestaña). Si el endpoint no
 *   responde (dev local), quedan en el buffer para reintentar.
 */

export type TelemetryEventType =
  | "page_view"
  | "catalog_view"
  | "search"
  | "search_zero"
  | "add_to_cart"
  | "cart_whatsapp_click"
  | "whatsapp_float_click";

export interface TelemetryEvent {
  type: TelemetryEventType;
  ts: number;
  visitorId: string;
  sessionId: string;
  path: string;
  data: Record<string, unknown>;
}

const VISITOR_KEY = "hoco-visitor-id";
const SESSION_KEY = "hoco-session-id";
const BUFFER_KEY = "hoco-events-v1";
const MAX_BUFFERED = 300;
const ENDPOINT = "/api/track";

const uuid = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const storageGet = (storage: Storage, key: string): string | null => {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
};

const storageSet = (storage: Storage, key: string, value: string): void => {
  try {
    storage.setItem(key, value);
  } catch {
    // Storage bloqueado (modo privado): la telemetría se degrada sin romper la UI.
  }
};

export const getVisitorId = (): string => {
  let id = storageGet(window.localStorage, VISITOR_KEY);
  if (!id) {
    id = uuid();
    storageSet(window.localStorage, VISITOR_KEY, id);
  }
  return id;
};

const getSessionId = (): string => {
  let id = storageGet(window.sessionStorage, SESSION_KEY);
  if (!id) {
    id = uuid();
    storageSet(window.sessionStorage, SESSION_KEY, id);
  }
  return id;
};

const isDoNotTrack = (): boolean =>
  typeof navigator !== "undefined" && navigator.doNotTrack === "1";

export const getBufferedEvents = (): TelemetryEvent[] => {
  try {
    const raw = window.localStorage.getItem(BUFFER_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TelemetryEvent[]) : [];
  } catch {
    return [];
  }
};

const saveBuffer = (events: TelemetryEvent[]): void => {
  storageSet(window.localStorage, BUFFER_KEY, JSON.stringify(events));
};

export const flushTelemetry = (): void => {
  const events = getBufferedEvents();
  if (events.length === 0) return;

  const payload = JSON.stringify({ events });

  if (typeof navigator !== "undefined" && "sendBeacon" in navigator) {
    const blob = new Blob([payload], { type: "application/json" });
    const sent = navigator.sendBeacon(ENDPOINT, blob);
    if (sent) {
      saveBuffer([]);
      return;
    }
  }

  fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  })
    .then((response) => {
      if (response.ok) saveBuffer([]);
    })
    .catch(() => {
      // Quedan en el buffer para el próximo intento.
    });
};

/** Registra un evento y dispara el envío (fire-and-forget). */
export function track(
  type: TelemetryEventType,
  data: Record<string, unknown> = {},
): void {
  if (typeof window === "undefined" || isDoNotTrack()) return;

  const event: TelemetryEvent = {
    type,
    ts: Date.now(),
    visitorId: getVisitorId(),
    sessionId: getSessionId(),
    path: window.location.pathname,
    data,
  };

  const buffer = [...getBufferedEvents(), event].slice(-MAX_BUFFERED);
  saveBuffer(buffer);
  flushTelemetry();
}

// Enviar lo acumulado cuando la pestaña se oculta o se cierra.
if (typeof window !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushTelemetry();
  });
  window.addEventListener("pagehide", flushTelemetry);
}
