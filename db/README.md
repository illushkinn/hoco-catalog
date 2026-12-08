# Base de datos (Supabase)

La base es la fuente de verdad. La web **no** consulta Supabase en runtime: en el build se genera un snapshot estático. Por eso la web sigue siendo rápida y no depende de la latencia de la DB.

## 1. Crear el proyecto

1. Entrá a [supabase.com](https://supabase.com) y creá una cuenta gratuita.
2. **New project**:
   - Nombre: `hoco-catalog`
   - Región: `South America (São Paulo)` si está disponible (la más cercana).
   - Password de la DB: generá una y guardala en un lugar seguro.
3. Esperá ~2 minutos a que el proyecto esté listo.

## 2. Crear las tablas

1. En el panel de Supabase: **SQL Editor → New query**.
2. Pegá el contenido de `db/migrations/0001_initial.sql`.
3. **Run**. Debe terminar sin errores.
4. Verificá en **Table Editor** que aparezcan `categories`, `families`, `variants`, `family_images`, `settings`.

## 3. Guardar las claves

En Supabase: **Project Settings → API**.

- `Project URL` → `SUPABASE_URL`
- `service_role` (está en "Project API keys", hacé click en "Reveal") → `SUPABASE_SERVICE_ROLE_KEY`

### Local

Creá `.env.local` en la raíz del repo (ya está gitignoreado):

```bash
SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

### Vercel

1. Vercel → proyecto `hococatalog` → **Settings → Environment Variables**.
2. Agregá las dos variables para **Production**, **Preview** y **Development**.
3. No las prefijes con `VITE_`: eso las expondría en el navegador.

## 4. Importar los 63 productos actuales

```bash
pnpm db:seed
```

El script es idempotente: si lo corrés de nuevo, actualiza en vez de duplicar.

## 5. Verificar

En **Table Editor**:

- `categories`: 4 filas (`Protectores de Pantalla`, `Cables`, `Auriculares`, `Fundas Neopren`).
- `families`: 63 filas.
- `variants`: 63 filas, con precios en ARS.

## Import del Excel del proveedor

Va en una etapa aparte (`scripts/import-supplier.ts`). Cada hoja se configura y se valida antes de publicar. Las filas se cargan como `families` + `variants` con `source = 'supplier'`, precios en USD y `price_note` según la hoja.

## Notas

- **Free tier**: 500 MB de DB. Los 2.276 SKUs del proveedor no llegan ni a 5 MB.
- Supabase pausa proyectos gratuitos tras ~1 semana sin actividad. Más adelante agregamos un rebuild semanal (que también consulta la DB) para mantenerlo despierto.
- La `service_role` key **bypassa RLS**. Tratala como la contraseña de la base.
