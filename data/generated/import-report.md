# Import report — catálogo Hoco

- **Fuente:** `data/source/ACTUAL MEGA JULIO 2026.xlsx` (22.20 MB)
- **Generado:** 2026-12-09T20:13:51.568Z
- **Parser:** v1
- **Moneda:** USD (sin conversión a ARS)

## Resumen

| Métrica | Valor |
| --- | ---: |
| Hojas leídas | 42 |
| Filas con nombre + precio (celdas de bloque) | 2335 |
| Filas únicas con al menos un precio | 2056 |
| Productos/familias generados | 2324 |
| Variantes generadas | 4638 |
| Warnings | 15 |
| Imágenes embebidas (anclas) | 284 |
| Imágenes únicas | 207 |
| Archivos de imagen escritos (nuevos) | 0 (0 B) |
| Archivos de imagen ya presentes | 205 (21.89 MB) |
| Imágenes salteadas (logo/sello) | 72 |
| Productos con al menos una imagen | 138 |
| Imágenes asignadas (referencias totales) | 212 |

> **Sobre el conteo de celdas:** el parser procesa 2335 celdas nombre+precio, no 2056 filas físicas. Varias hojas (`GLASS CURVO 9D TABLET`, `V.T. CAMARA,RELOJ, FILM MI BAND`) tienen **dos bloques laterales** en la misma fila, cada uno con su propio producto y precio; ambos se conservan. La columna `Únicas` de la tabla muestra las filas físicas de Excel con al menos un precio.

## Conteo por hoja

| # | Hoja | Filas leídas | Filas con precio | Únicas | Productos | Variantes | Imágenes | Warnings | No parseadas |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | Accesorios, Cargadores, Cables | 40 | 20 | 20 | 20 | 20 | 9 | 0 | 0 |
| 2 | MAGSAFE WALLET | 16 | 2 | 2 | 2 | 26 | 2 | 0 | 0 |
| 3 | ARMADURA | 28 | 12 | 12 | 12 | 48 | 3 | 0 | 0 |
| 4 | ArmorCC | 20 | 6 | 6 | 6 | 6 | 3 | 0 | 0 |
| 5 | ArmorFit | 20 | 6 | 6 | 6 | 24 | 4 | 0 | 0 |
| 6 | ArmorRing | 24 | 6 | 6 | 6 | 6 | 2 | 0 | 0 |
| 7 | ANILLO IMAN | 46 | 19 | 19 | 19 | 19 | 1 | 0 | 0 |
| 8 | AIR | 39 | 19 | 19 | 19 | 81 | 2 | 0 | 0 |
| 9 | AIR CUBRE CAMARA | 37 | 12 | 12 | 12 | 96 | 3 | 0 | 0 |
| 10 | ALUMINIO CON ANILLO | 21 | 4 | 4 | 4 | 16 | 6 | 0 | 0 |
| 11 | AUTOFOCUS | 95 | 69 | 69 | 68 | 214 | 3 | 2 | 0 |
| 12 | Bisagra | 20 | 6 | 6 | 6 | 30 | 2 | 0 | 0 |
| 13 | BisagraCC | 20 | 6 | 6 | 6 | 6 | 4 | 0 | 0 |
| 14 | BODYCROSS | 26 | 7 | 7 | 7 | 14 | 8 | 0 | 0 |
| 15 | BUMPER ANTISHOCK | 68 | 46 | 46 | 46 | 46 | 3 | 0 | 0 |
| 16 | CARBON RUGGED | 474 | 434 | 434 | 430 | 1290 | 5 | 4 | 0 |
| 17 | CARBON RIGIDA | 25 | 6 | 6 | 6 | 24 | 5 | 0 | 0 |
| 18 | CORAZON CASE | 38 | 14 | 14 | 14 | 70 | 1 | 0 | 0 |
| 19 | DISEÑOS | 22 | 6 | 6 | 6 | 6 | 2 | 0 | 0 |
| 20 | DIAMANTE CON ANILLO | 50 | 25 | 25 | 25 | 75 | 4 | 0 | 0 |
| 21 | FUNDA CUBRE CAMARA | 54 | 24 | 24 | 24 | 106 | 6 | 0 | 0 |
| 22 | FUNDA PUFFER | 43 | 18 | 18 | 18 | 90 | 4 | 0 | 0 |
| 23 | FUNDA THUNDER | 51 | 27 | 27 | 27 | 81 | 4 | 0 | 0 |
| 24 | FUNDAS AIRPODS 2 y PRO | 23 | 4 | 4 | 4 | 12 | 4 | 0 | 0 |
| 25 | FUNDAS AIRBAG Y HONEY | 103 | 33 | 33 | 32 | 116 | 7 | 1 | 0 |
| 26 | FUNDAS CON TAPA | 44 | 14 | 14 | 14 | 28 | 5 | 0 | 0 |
| 27 | FUNDAS LIBRITO FLIP | 49 | 25 | 25 | 25 | 50 | 4 | 0 | 0 |
| 28 | FUNDAS TABLETS | 129 | 86 | 86 | 86 | 156 | 5 | 1 | 0 |
| 29 | GLASS CURVO 9D TABLET | 273 | 451 | 257 | 448 | 448 | 5 | 3 | 0 |
| 30 | V.T. CAMARA,RELOJ, FILM MI BAND | 273 | 258 | 173 | 258 | 258 | 35 | 0 | 0 |
| 31 | GLITTER | 43 | 20 | 20 | 20 | 120 | 4 | 0 | 0 |
| 32 | MagCase | 40 | 9 | 9 | 9 | 9 | 5 | 0 | 0 |
| 33 | MagClear | 49 | 29 | 29 | 29 | 29 | 2 | 0 | 0 |
| 34 | MagSilk | 38 | 15 | 15 | 15 | 56 | 3 | 0 | 0 |
| 35 | MALLAS SMART WATCH y MIBAND | 153 | 27 | 27 | 27 | 194 | 11 | 0 | 0 |
| 36 | RingCase | 24 | 6 | 6 | 6 | 6 | 2 | 0 | 0 |
| 37 | SILKY CC | 57 | 22 | 22 | 22 | 198 | 4 | 2 | 2 |
| 38 | SIMIL RINGKE | 478 | 436 | 436 | 434 | 434 | 12 | 2 | 0 |
| 39 | SIMIL RINGKE TAB | 88 | 62 | 62 | 62 | 62 | 5 | 0 | 0 |
| 40 | WATERPROOF | 41 | 18 | 18 | 18 | 18 | 2 | 0 | 0 |
| 41 | COLOR - MARMOL | 36 | 10 | 10 | 10 | 34 | 5 | 0 | 0 |
| 42 | FINA NEGRA - MADERA | 41 | 16 | 16 | 16 | 16 | 4 | 0 | 0 |

## Detalle por hoja

### 1. Accesorios, Cargadores, Cables

- Modo: **list** · filas: 40 · columnas: 9
- Headers detectados: 18, 30 · columnas de precio: 3
- Nota de precio: "PRECIO EN USD BILLETE"
- Filas con precio: 20 · únicas: 20 · productos: 20 · variantes: 20
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 9

### 2. MAGSAFE WALLET

- Modo: **grid** · filas: 16 · columnas: 15
- Headers detectados: 14 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 2 · únicas: 2 · productos: 2 · variantes: 26
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 2

### 3. ARMADURA

- Modo: **grid** · filas: 28 · columnas: 8
- Headers detectados: 14, 24 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 12 · únicas: 12 · productos: 12 · variantes: 48
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 3

### 4. ArmorCC

- Modo: **grid** · filas: 20 · columnas: 4
- Headers detectados: 14 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 6 · únicas: 6 · productos: 6 · variantes: 6
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 3

### 5. ArmorFit

- Modo: **grid** · filas: 20 · columnas: 6
- Headers detectados: 14 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 6 · únicas: 6 · productos: 6 · variantes: 24
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 4

### 6. ArmorRing

- Modo: **grid** · filas: 24 · columnas: 7
- Headers detectados: 18 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 6 · únicas: 6 · productos: 6 · variantes: 6
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 2

### 7. ANILLO IMAN

- Modo: **grid** · filas: 46 · columnas: 4
- Headers detectados: 13, 22, 33, 42 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 19 · únicas: 19 · productos: 19 · variantes: 19
- Filas de metadata (marcas/títulos): 2 · imágenes asignadas: 1

### 8. AIR

- Modo: **grid** · filas: 39 · columnas: 7
- Headers detectados: 14, 24, 32 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 19 · únicas: 19 · productos: 19 · variantes: 81
- Filas de metadata (marcas/títulos): 2 · imágenes asignadas: 2

### 9. AIR CUBRE CAMARA

- Modo: **grid** · filas: 37 · columnas: 10
- Headers detectados: 14, 25, 31, 36 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 12 · únicas: 12 · productos: 12 · variantes: 96
- Filas de metadata (marcas/títulos): 3 · imágenes asignadas: 3

### 10. ALUMINIO CON ANILLO

- Modo: **grid** · filas: 21 · columnas: 11
- Headers detectados: 15 · columnas de precio: 5
- Nota de precio: "PRECIOS NO INCLUYEN IVA"
- Filas con precio: 4 · únicas: 4 · productos: 4 · variantes: 16
- Filas de metadata (marcas/títulos): 1 · imágenes asignadas: 6

### 11. AUTOFOCUS

- Modo: **grid** · filas: 95 · columnas: 17
- Headers detectados: 18, 38, 66, 72, 85 · columnas de precio: 3
- Nota de precio: **sin nota detectable**
- Filas con precio: 69 · únicas: 69 · productos: 68 · variantes: 214
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 3

**Warnings de layout:**
- hoja: Sin nota de precio — La hoja no tiene una nota de precio detectable en celdas.
- fila 42: Fila duplicada — Fila duplicada de "A03 CORE" (filas 41, 42).

### 12. Bisagra

- Modo: **grid** · filas: 20 · columnas: 7
- Headers detectados: 14 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 6 · únicas: 6 · productos: 6 · variantes: 30
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 2

### 13. BisagraCC

- Modo: **grid** · filas: 20 · columnas: 4
- Headers detectados: 14 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 6 · únicas: 6 · productos: 6 · variantes: 6
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 4

### 14. BODYCROSS

- Modo: **grid** · filas: 26 · columnas: 4
- Headers detectados: 18 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 7 · únicas: 7 · productos: 7 · variantes: 14
- Filas de metadata (marcas/títulos): 1 · imágenes asignadas: 8

### 15. BUMPER ANTISHOCK

- Modo: **grid** · filas: 68 · columnas: 6
- Headers detectados: 17, 23, 43, 58 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 46 · únicas: 46 · productos: 46 · variantes: 46
- Filas de metadata (marcas/títulos): 1 · imágenes asignadas: 3

### 16. CARBON RUGGED

- Modo: **grid** · filas: 474 · columnas: 10
- Headers detectados: 18, 52, 173, 274, 295, 309, 317, 325, 331, 334, 455 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 434 · únicas: 434 · productos: 430 · variantes: 1290
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 5

**Warnings de layout:**
- fila 127: Fila duplicada — Fila duplicada de "SAMSUNG M34" (filas 97, 127).
- fila 161: Fila duplicada — Fila duplicada de "SAMSUNG S24 FE" (filas 148, 161).
- fila 162: Fila duplicada — Fila duplicada de "SAMSUNG S25 FE" (filas 149, 162).
- fila 239: Fila duplicada — Fila duplicada de "MOTO G 2025" (filas 209, 239).

### 17. CARBON RIGIDA

- Modo: **grid** · filas: 25 · columnas: 6
- Headers detectados: 16, 21 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 6 · únicas: 6 · productos: 6 · variantes: 24
- Filas de metadata (marcas/títulos): 1 · imágenes asignadas: 5

### 18. CORAZON CASE

- Modo: **grid** · filas: 38 · columnas: 256
- Headers detectados: 18, 23, 32, 36 · columnas de precio: 3
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 14 · únicas: 14 · productos: 14 · variantes: 70
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 1

### 19. DISEÑOS

- Modo: **grid** · filas: 22 · columnas: 9
- Headers detectados: 16 · columnas de precio: 5
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 6 · únicas: 6 · productos: 6 · variantes: 6
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 2

### 20. DIAMANTE CON ANILLO

- Modo: **grid** · filas: 50 · columnas: 9
- Headers detectados: 15, 27, 44 · columnas de precio: 4
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 25 · únicas: 25 · productos: 25 · variantes: 75
- Filas de metadata (marcas/títulos): 2 · imágenes asignadas: 4

### 21. FUNDA CUBRE CAMARA

- Modo: **grid** · filas: 54 · columnas: 8
- Headers detectados: 15, 31, 38, 51 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 24 · únicas: 24 · productos: 24 · variantes: 106
- Filas de metadata (marcas/títulos): 3 · imágenes asignadas: 6

### 22. FUNDA PUFFER

- Modo: **grid** · filas: 43 · columnas: 7
- Headers detectados: 16, 23, 29, 35 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 18 · únicas: 18 · productos: 18 · variantes: 90
- Filas de metadata (marcas/títulos): 3 · imágenes asignadas: 4

### 23. FUNDA THUNDER

- Modo: **grid** · filas: 51 · columnas: 8
- Headers detectados: 15, 27, 38, 49 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 27 · únicas: 27 · productos: 27 · variantes: 81
- Filas de metadata (marcas/títulos): 3 · imágenes asignadas: 4

### 24. FUNDAS AIRPODS 2 y PRO

- Modo: **grid** · filas: 23 · columnas: 5
- Headers detectados: 17 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 4 · únicas: 4 · productos: 4 · variantes: 12
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 4

### 25. FUNDAS AIRBAG Y HONEY

- Modo: **grid** · filas: 103 · columnas: 9
- Headers detectados: 19, 25, 32, 61, 76, 96 · columnas de precio: 5
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 33 · únicas: 33 · productos: 32 · variantes: 116
- Filas de metadata (marcas/títulos): 1 · imágenes asignadas: 7

**Warnings de layout:**
- fila 39: Fila duplicada — Fila duplicada de "REDMI NOTE 9" (filas 33, 39).

### 26. FUNDAS CON TAPA

- Modo: **grid** · filas: 44 · columnas: 8
- Headers detectados: 17, 30, 38 · columnas de precio: 4
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 14 · únicas: 14 · productos: 14 · variantes: 28
- Filas de metadata (marcas/títulos): 2 · imágenes asignadas: 5

### 27. FUNDAS LIBRITO FLIP

- Modo: **grid** · filas: 49 · columnas: 9
- Headers detectados: 13, 20, 26, 43, 47 · columnas de precio: 5
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 25 · únicas: 25 · productos: 25 · variantes: 50
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 4

### 28. FUNDAS TABLETS

- Modo: **grid** · filas: 129 · columnas: 9
- Headers detectados: 16, 31, 55, 80, 96, 106, 113, 117, 122 · columnas de precio: 3
- Nota de precio: **sin nota detectable**
- Filas con precio: 86 · únicas: 86 · productos: 86 · variantes: 156
- Filas de metadata (marcas/títulos): 8 · imágenes asignadas: 5

**Warnings de layout:**
- hoja: Sin nota de precio — La hoja no tiene una nota de precio detectable en celdas.

### 29. GLASS CURVO 9D TABLET

- Modo: **grid** · filas: 273 · columnas: 11
- Headers detectados: 15, 18, 72, 91, 155, 162, 166, 181, 193, 196, 209, 228, 244, 251 · columnas de precio: 5, 9
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 451 · únicas: 257 · productos: 448 · variantes: 448
- Filas de metadata (marcas/títulos): 21 · imágenes asignadas: 5

**Warnings de layout:**
- fila 140: Fila duplicada — Fila duplicada de "S8/S9 (NO FULL GLUE)" (filas 139, 140).
- fila 143: Fila duplicada — Fila duplicada de "S10 (NO FULL GLUE)" (filas 142, 143).
- fila 146: Fila duplicada — Fila duplicada de "S21 (NO FULL GLUE)" (filas 145, 146).

### 30. V.T. CAMARA,RELOJ, FILM MI BAND

- Modo: **grid** · filas: 273 · columnas: 11
- Headers detectados: 14, 17, 86, 101, 111, 166, 176, 197, 204, 226, 227, 252, 260, 269 · columnas de precio: 5, 9
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 258 · únicas: 173 · productos: 258 · variantes: 258
- Filas de metadata (marcas/títulos): 23 · imágenes asignadas: 35

### 31. GLITTER

- Modo: **grid** · filas: 43 · columnas: 9
- Headers detectados: 17, 20, 28, 41 · columnas de precio: 3
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 20 · únicas: 20 · productos: 20 · variantes: 120
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 4

### 32. MagCase

- Modo: **grid** · filas: 40 · columnas: 4
- Headers detectados: 14, 37 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 9 · únicas: 9 · productos: 9 · variantes: 9
- Filas de metadata (marcas/títulos): 1 · imágenes asignadas: 5

### 33. MagClear

- Modo: **grid** · filas: 49 · columnas: 7
- Headers detectados: 18, 36 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 29 · únicas: 29 · productos: 29 · variantes: 29
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 2

### 34. MagSilk

- Modo: **grid** · filas: 38 · columnas: 7
- Headers detectados: 19, 34 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 15 · únicas: 15 · productos: 15 · variantes: 56
- Filas de metadata (marcas/títulos): 1 · imágenes asignadas: 3

### 35. MALLAS SMART WATCH y MIBAND

- Modo: **grid** · filas: 153 · columnas: 20
- Headers detectados: 17, 20, 25, 39, 44, 51, 59, 76, 97, 117, 137, 144, 148, 152 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 27 · únicas: 27 · productos: 27 · variantes: 194
- Filas de metadata (marcas/títulos): 11 · imágenes asignadas: 11

### 36. RingCase

- Modo: **grid** · filas: 24 · columnas: 7
- Headers detectados: 18 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 6 · únicas: 6 · productos: 6 · variantes: 6
- Filas de metadata (marcas/títulos): 0 · imágenes asignadas: 2

### 37. SILKY CC

- Modo: **grid** · filas: 57 · columnas: 11
- Headers detectados: 18, 29, 42, 49 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 22 · únicas: 22 · productos: 22 · variantes: 198
- Filas de metadata (marcas/títulos): 3 · imágenes asignadas: 4

**Filas no parseadas / sin precio:**
- Fila 25: Sin precio — "Z FLIP 7 FE" tiene estados de color (NO HAY) pero no tiene precio.
- Fila 26: Sin precio — "Z FOLD 7" tiene estados de color (NO HAY) pero no tiene precio.

### 38. SIMIL RINGKE

- Modo: **grid** · filas: 478 · columnas: 7
- Headers detectados: 17, 56, 174, 256, 365, 368, 382, 393, 407, 431, 456, 472 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 436 · únicas: 436 · productos: 434 · variantes: 434
- Filas de metadata (marcas/títulos): 4 · imágenes asignadas: 12

**Warnings de layout:**
- fila 285: Fila duplicada — Fila duplicada de "XIAOMI 15 ULTRA" (filas 284, 285).
- fila 333: Fila duplicada — Fila duplicada de "REDMI NOTE 12 PRO 5G" (filas 332, 333).

### 39. SIMIL RINGKE TAB

- Modo: **grid** · filas: 88 · columnas: 7
- Headers detectados: 17, 41, 66, 82 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 62 · únicas: 62 · productos: 62 · variantes: 62
- Filas de metadata (marcas/títulos): 3 · imágenes asignadas: 5

### 40. WATERPROOF

- Modo: **grid** · filas: 41 · columnas: 4
- Headers detectados: 17, 25, 39 · columnas de precio: 2
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 18 · únicas: 18 · productos: 18 · variantes: 18
- Filas de metadata (marcas/títulos): 2 · imágenes asignadas: 2

### 41. COLOR - MARMOL

- Modo: **grid** · filas: 36 · columnas: 11
- Headers detectados: 16, 25, 33 · columnas de precio: 5
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 10 · únicas: 10 · productos: 10 · variantes: 34
- Filas de metadata (marcas/títulos): 2 · imágenes asignadas: 5

### 42. FINA NEGRA - MADERA

- Modo: **grid** · filas: 41 · columnas: 11
- Headers detectados: 16, 26, 31, 39 · columnas de precio: 5
- Nota de precio: "PRECIO FINAL CON IMPUESTOS"
- Filas con precio: 16 · únicas: 16 · productos: 16 · variantes: 16
- Filas de metadata (marcas/títulos): 2 · imágenes asignadas: 4

## Categorías generadas

| Categoría | Productos | Variantes | Imágenes |
| --- | ---: | ---: | ---: |
| Accesorios, Cargadores, Cables | 20 | 20 | 9 |
| MAGSAFE WALLET | 2 | 26 | 2 |
| ARMADURA | 12 | 48 | 3 |
| ArmorCC | 6 | 6 | 3 |
| ArmorFit | 6 | 24 | 4 |
| ArmorRing | 6 | 6 | 2 |
| ANILLO IMAN | 19 | 19 | 1 |
| AIR | 19 | 81 | 2 |
| AIR CUBRE CAMARA | 12 | 96 | 3 |
| ALUMINIO CON ANILLO | 4 | 16 | 6 |
| AUTOFOCUS | 68 | 214 | 3 |
| Bisagra | 6 | 30 | 2 |
| BisagraCC | 6 | 6 | 4 |
| BODYCROSS | 7 | 14 | 8 |
| BUMPER ANTISHOCK | 46 | 46 | 3 |
| CARBON RUGGED | 430 | 1290 | 5 |
| CARBON RIGIDA | 6 | 24 | 5 |
| CORAZON CASE | 14 | 70 | 1 |
| DISEÑOS | 6 | 6 | 2 |
| DIAMANTE CON ANILLO | 25 | 75 | 4 |
| FUNDA CUBRE CAMARA | 24 | 106 | 6 |
| FUNDA PUFFER | 18 | 90 | 4 |
| FUNDA THUNDER | 27 | 81 | 4 |
| FUNDAS AIRPODS 2 y PRO | 4 | 12 | 4 |
| FUNDAS AIRBAG Y HONEY | 32 | 116 | 7 |
| FUNDAS CON TAPA | 14 | 28 | 5 |
| FUNDAS LIBRITO FLIP | 25 | 50 | 4 |
| FUNDAS TABLETS | 86 | 156 | 5 |
| GLASS CURVO 9D TABLET | 448 | 448 | 5 |
| V.T. CAMARA,RELOJ, FILM MI BAND | 258 | 258 | 35 |
| GLITTER | 20 | 120 | 4 |
| MagCase | 9 | 9 | 5 |
| MagClear | 29 | 29 | 2 |
| MagSilk | 15 | 56 | 3 |
| MALLAS SMART WATCH y MIBAND | 27 | 194 | 11 |
| RingCase | 6 | 6 | 2 |
| SILKY CC | 22 | 198 | 4 |
| SIMIL RINGKE | 434 | 434 | 12 |
| SIMIL RINGKE TAB | 62 | 62 | 5 |
| WATERPROOF | 18 | 18 | 2 |
| COLOR - MARMOL | 10 | 34 | 5 |
| FINA NEGRA - MADERA | 16 | 16 | 4 |

## Notas de implementación

- Las celdas de color vacías se interpretan como **disponible**. La planilla usa `NO HAY` para marcar excepciones; no se inventa stock.
- Las columnas `PEDIDO` no generan variantes: se usan como columna de estado. Si la celda dice `NO HAY`, el producto o la variante queda `out_of_stock`; si está vacía, se considera disponible.
- Las filas repetidas con el mismo nombre, precio y colores se deduplican y se reportan como `Fila duplicada`.
- Las imágenes se deduplican por hash SHA-1. Se descartan banners (relación de aspecto > 4) y sellos chicos (<120 px de alto). La asignación a producto es por fila más cercana y, para desempatar bloques laterales, por cercanía a la columna de precio. Puede ser aproximada. Las categorías guardan todas las imágenes de la hoja como fallback.
- `AUTOFOCUS` y `FUNDAS TABLETS` no tienen nota de precio visible en celdas; se deja `price_note: null` y se reporta.
- No se convierte a ARS, no se aplica margen y no se toca Supabase.

