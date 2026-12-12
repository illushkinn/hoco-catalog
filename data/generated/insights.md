# Insights de demanda — Catálogo Hoco

## Sin datos todavía

Sin fuente de eventos: pasá --file <eventos.jsonl> o configurá SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY en .env.local.

Cómo alimentarlo:

1. Creá el proyecto Supabase y corré `db/migrations/0002_web_events.sql`.
2. Cargá `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` en `.env.local` (y en Vercel).
3. La web empieza a registrar eventos en `/api/track` automáticamente.
4. Alternativa local: exportá eventos a `data/events.jsonl` y corré `pnpm insights -- --file data/events.jsonl`.
