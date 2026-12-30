# AGENTS.md — Stock para tu Negocio (Hoco Catalog)

Reglas no negociables para cualquier agente que trabaje en este repo.

## Negocios

- Venta mayorista B2B.
- Precios en USD tal cual. No convertir a ARS.
- El Excel del proveedor NO se publica: solo vive en `data/source/`. Vite copia `client/public/` completo al build.
- Telemetría anónima, sin PII. El sistema de eventos y el flujo `hoco:open-cart` son contrato: no modificar.

## UI / Liquid Glass

- El lenguaje visual del carrito/checkout es el referente: superficies glass CSS (blur + translúcido + ring), filas redondeadas tipo ítem del carrito, targets de 44px.
- Glass SOLO en: el toast "Agregado al carrito", el `CartDialog` (carrito) y el drawer del menú (CSS, sin WebGL).
- Prohibido: WebGL en el render inicial y en la grilla; glass en cards; tabs glass en mobile.
- Presupuesto de bundle: main ≤ 160 KB gzip.

## Verificación

- Verificar con `pnpm check` (tsc). No ejecutar `pnpm build` después de cambios (regla del harness).
- Regresión de UI: home, menú, carrito, búsqueda, tema claro/oscuro. Mobile 390px.
- Capturas y screenshots no se commitean.

## Git

- No commitear sin confirmación explícita del usuario.
