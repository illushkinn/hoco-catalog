# Datos fuente

- `data/source/` está gitignoreado: acá vive el Excel maestro del proveedor.
- Nunca copies estos archivos a `client/public/`: Vite los publicaría en el sitio.
- Los scripts de importación leen desde acá y generan el catálogo para Supabase.
