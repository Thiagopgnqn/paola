# Reporte de Imágenes por Modelo y Color — Paola Calzados

Generado automáticamente mediante `npm run images:report`.

---

## Cómo Cargar Imágenes por Modelo y Color

1. Guardá las fotos originales en `images-source/products/` siguiendo esta convención:
   - **Foto por color (recomendada):** `{sku_base}-{colorslug}.jpg` — Ej: `SAN01-negro.jpg`, `MUJ01-fucsia.jpg`, `HOM02-azul-marino.webp`
   - **Galería adicional del mismo color:** `{sku_base}-{colorslug}-2.jpg`, `{sku_base}-{colorslug}-3.jpg` (hasta `-12`)
   - **Foto genérica de respaldo del modelo:** `{sku_base}.jpg` — Ej: `SAN01.jpg`
2. Orden de resolución automático en la tienda:
   1. Foto específica por SKU de variante (si existiera, compatibilidad)
   2. Foto del **color** elegido (`{sku_base}-{colorslug}`) — al cambiar de color en la ficha cambia la foto; los talles mantienen la misma foto
   3. Foto genérica del modelo (`{sku_base}`)
   4. `ProductPlaceholder` de Paola Calzados
3. Ejecutá en la terminal:
   ```bash
   npm run images:build
   npm run images:report
   ```

---

## 1. Imágenes de Marca (Opcionales y Principales)

| Archivo Destino | Fuente Opcional | Medidas Recomendadas | Estado Actual |
|-----------------|-----------------|----------------------|---------------|
| `frontend/public/images/brand/hero.webp` | `images-source/brand/hero.jpg` | `1400 x 1050 px` (4:3, WebP < 300 KB) | ⏳ Sin foto (usa visual CSS/SVG) |
| `frontend/public/images/brand/hero-mobile.webp` | `images-source/brand/hero-mobile.jpg` | `800 x 600 px` (4:3, WebP < 150 KB) | ⏳ Sin foto (usa visual CSS/SVG) |
| `frontend/public/images/brand/about.webp` | `images-source/brand/about.jpg` | `1200 x 900 px` (proporción 4:3, estética luminosa rosa/fucsia) | ⏳ Sin foto (usa composición de marca en código) |
| `frontend/public/images/brand/og-image.png` | *(Generada por script)* | `1200 x 630 px` (Open Graph / Redes) | ✅ Generada (1200x630 PNG) |

---

## 2. Catálogo Principal (`catalogo_paola.csv`) — Combinaciones Modelo × Color

- **Total de combinaciones modelo/color:** 3
- **Con foto propia del color:** 0
- **Con foto base de respaldo:** 0
- **Sin foto propia del color (pendientes):** 3

| # | SKU Base | Modelo | Color (Talles) | Archivo Esperado | Estado |
|---|----------|--------|----------------|------------------|--------|
| 1 | `PAO01` | Zapatilla Urbana Ejemplo | Blanco (35–40 (6)) | `images-source/products/PAO01-blanco.jpg` | ⏳ Sin foto (usa Placeholder) |
| 2 | `PAO01` | Zapatilla Urbana Ejemplo | Negro (35–40 (6)) | `images-source/products/PAO01-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 3 | `PAO02` | Sandalia Faja Ejemplo | Fucsia (25–34 (10)) | `images-source/products/PAO02-fucsia.jpg` | ⏳ Sin foto (usa Placeholder) |

### Pendientes en `catalogo_paola.csv`
- **Zapatilla Urbana Ejemplo** (`PAO01`) — Color **Blanco** → guardar como `images-source/products/PAO01-blanco.jpg`
- **Zapatilla Urbana Ejemplo** (`PAO01`) — Color **Negro** → guardar como `images-source/products/PAO01-negro.jpg`
- **Sandalia Faja Ejemplo** (`PAO02`) — Color **Fucsia** → guardar como `images-source/products/PAO02-fucsia.jpg`

---

## 3. Catálogo de Demostración (`catalogo_demo.csv`) — Combinaciones Modelo × Color

- **Total de combinaciones modelo/color:** 62
- **Con foto propia del color:** 0
- **Con foto base de respaldo:** 0
- **Sin foto propia del color (pendientes):** 62

| # | SKU Base | Modelo | Color (Talles) | Archivo Esperado | Estado |
|---|----------|--------|----------------|------------------|--------|
| 1 | `MUJ01` | Sandalia Dos Hebillas | Negro (35–40 (6)) | `images-source/products/MUJ01-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 2 | `MUJ01` | Sandalia Dos Hebillas | Rosa (35–40 (6)) | `images-source/products/MUJ01-rosa.jpg` | ⏳ Sin foto (usa Placeholder) |
| 3 | `MUJ01` | Sandalia Dos Hebillas | Fucsia (35–40 (6)) | `images-source/products/MUJ01-fucsia.jpg` | ⏳ Sin foto (usa Placeholder) |
| 4 | `MUJ01` | Sandalia Dos Hebillas | Beige (35–40 (6)) | `images-source/products/MUJ01-beige.jpg` | ⏳ Sin foto (usa Placeholder) |
| 5 | `MUJ01` | Sandalia Dos Hebillas | Blanco (35–40 (6)) | `images-source/products/MUJ01-blanco.jpg` | ⏳ Sin foto (usa Placeholder) |
| 6 | `MUJ02` | Sandalia Plataforma Corcho | Beige (35–40 (6)) | `images-source/products/MUJ02-beige.jpg` | ⏳ Sin foto (usa Placeholder) |
| 7 | `MUJ02` | Sandalia Plataforma Corcho | Negro (35–40 (6)) | `images-source/products/MUJ02-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 8 | `MUJ03` | Sandalia Taco Cuadrado | Fucsia (35–40 (6)) | `images-source/products/MUJ03-fucsia.jpg` | ⏳ Sin foto (usa Placeholder) |
| 9 | `MUJ03` | Sandalia Taco Cuadrado | Negro (35–40 (6)) | `images-source/products/MUJ03-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 10 | `MUJ04` | Ojota Faja Ancha Mujer | Fucsia (35–40 (6)) | `images-source/products/MUJ04-fucsia.jpg` | ⏳ Sin foto (usa Placeholder) |
| 11 | `MUJ04` | Ojota Faja Ancha Mujer | Negro (35–40 (6)) | `images-source/products/MUJ04-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 12 | `MUJ05` | Zapatilla Urbana Plataforma | Blanco (35–40 (6)) | `images-source/products/MUJ05-blanco.jpg` | ⏳ Sin foto (usa Placeholder) |
| 13 | `MUJ05` | Zapatilla Urbana Plataforma | Negro (35–40 (6)) | `images-source/products/MUJ05-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 14 | `MUJ05` | Zapatilla Urbana Plataforma | Rosa (36–39 (4)) | `images-source/products/MUJ05-rosa.jpg` | ⏳ Sin foto (usa Placeholder) |
| 15 | `MUJ06` | Zapatilla Running Liviana Mujer | Gris (35–40 (6)) | `images-source/products/MUJ06-gris.jpg` | ⏳ Sin foto (usa Placeholder) |
| 16 | `MUJ06` | Zapatilla Running Liviana Mujer | Fucsia (35–40 (6)) | `images-source/products/MUJ06-fucsia.jpg` | ⏳ Sin foto (usa Placeholder) |
| 17 | `MUJ07` | Zapatilla Lona Acordonada | Negro (35–40 (6)) | `images-source/products/MUJ07-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 18 | `MUJ07` | Zapatilla Lona Acordonada | Crudo (35–40 (6)) | `images-source/products/MUJ07-crudo.jpg` | ⏳ Sin foto (usa Placeholder) |
| 19 | `MUJ08` | Borcego Base Tractor Mujer | Negro (35–40 (6)) | `images-source/products/MUJ08-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 20 | `MUJ08` | Borcego Base Tractor Mujer | Borgoña (36–39 (4)) | `images-source/products/MUJ08-borgona.jpg` | ⏳ Sin foto (usa Placeholder) |
| 21 | `MUJ09` | Bota Caña Corta Elastizada | Suela (35–40 (6)) | `images-source/products/MUJ09-suela.jpg` | ⏳ Sin foto (usa Placeholder) |
| 22 | `MUJ09` | Bota Caña Corta Elastizada | Negro (35–40 (6)) | `images-source/products/MUJ09-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 23 | `MUJ10` | Mocasín Cadena Clásico | Negro (35–40 (6)) | `images-source/products/MUJ10-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 24 | `MUJ10` | Mocasín Cadena Clásico | Nude (35–40 (6)) | `images-source/products/MUJ10-nude.jpg` | ⏳ Sin foto (usa Placeholder) |
| 25 | `HOM01` | Zapatilla Urbana Hombre | Negro (38–45 (8)) | `images-source/products/HOM01-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 26 | `HOM01` | Zapatilla Urbana Hombre | Blanco (38–45 (8)) | `images-source/products/HOM01-blanco.jpg` | ⏳ Sin foto (usa Placeholder) |
| 27 | `HOM01` | Zapatilla Urbana Hombre | Gris (39–43 (5)) | `images-source/products/HOM01-gris.jpg` | ⏳ Sin foto (usa Placeholder) |
| 28 | `HOM02` | Zapatilla Deportiva Mesh Hombre | Azul Marino (38–45 (8)) | `images-source/products/HOM02-azul-marino.jpg` | ⏳ Sin foto (usa Placeholder) |
| 29 | `HOM02` | Zapatilla Deportiva Mesh Hombre | Negro (38–45 (8)) | `images-source/products/HOM02-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 30 | `HOM03` | Ojota Anatómica Banda | Negro (38–45 (8)) | `images-source/products/HOM03-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 31 | `HOM03` | Ojota Anatómica Banda | Azul Marino (38–45 (8)) | `images-source/products/HOM03-azul-marino.jpg` | ⏳ Sin foto (usa Placeholder) |
| 32 | `HOM04` | Sandalia Franciscana Hombre | Marrón (38–45 (8)) | `images-source/products/HOM04-marron.jpg` | ⏳ Sin foto (usa Placeholder) |
| 33 | `HOM04` | Sandalia Franciscana Hombre | Negro (38–45 (8)) | `images-source/products/HOM04-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 34 | `HOM05` | Borcego Clásico Hombre | Negro (38–45 (8)) | `images-source/products/HOM05-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 35 | `HOM05` | Borcego Clásico Hombre | Marrón (39–44 (6)) | `images-source/products/HOM05-marron.jpg` | ⏳ Sin foto (usa Placeholder) |
| 36 | `HOM06` | Mocasín Casual Slip-On | Azul Marino (38–45 (8)) | `images-source/products/HOM06-azul-marino.jpg` | ⏳ Sin foto (usa Placeholder) |
| 37 | `HOM07` | Náutico Acordonado Hombre | Suela (38–45 (8)) | `images-source/products/HOM07-suela.jpg` | ⏳ Sin foto (usa Placeholder) |
| 38 | `HOM07` | Náutico Acordonado Hombre | Marrón (38–45 (8)) | `images-source/products/HOM07-marron.jpg` | ⏳ Sin foto (usa Placeholder) |
| 39 | `NIN01` | Zapatilla Infantil Abrojo | Negro (25–34 (10)) | `images-source/products/NIN01-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 40 | `NIN02` | Zapatilla Bota Urbana Niños | Gris (25–34 (10)) | `images-source/products/NIN02-gris.jpg` | ⏳ Sin foto (usa Placeholder) |
| 41 | `NIN02` | Zapatilla Bota Urbana Niños | Rojo (25–34 (10)) | `images-source/products/NIN02-rojo.jpg` | ⏳ Sin foto (usa Placeholder) |
| 42 | `NIN03` | Zapato Escolar Velcro Niño | Negro (25–34 (10)) | `images-source/products/NIN03-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 43 | `NIN04` | Sandalia Outdoor Niños | Azul (25–34 (10)) | `images-source/products/NIN04-azul.jpg` | ⏳ Sin foto (usa Placeholder) |
| 44 | `NIN04` | Sandalia Outdoor Niños | Gris (25–34 (10)) | `images-source/products/NIN04-gris.jpg` | ⏳ Sin foto (usa Placeholder) |
| 45 | `NIN05` | Ojota Pileta Infantil | Azul (25–34 (10)) | `images-source/products/NIN05-azul.jpg` | ⏳ Sin foto (usa Placeholder) |
| 46 | `NIN05` | Ojota Pileta Infantil | Verde (25–34 (10)) | `images-source/products/NIN05-verde.jpg` | ⏳ Sin foto (usa Placeholder) |
| 47 | `NIN06` | Borceguí Niño Forrado | Marrón (25–34 (10)) | `images-source/products/NIN06-marron.jpg` | ⏳ Sin foto (usa Placeholder) |
| 48 | `NIN06` | Borceguí Niño Forrado | Negro (25–34 (10)) | `images-source/products/NIN06-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 49 | `NNA01` | Sandalia Faja Brillo Niña | Fucsia (25–34 (10)) | `images-source/products/NNA01-fucsia.jpg` | ⏳ Sin foto (usa Placeholder) |
| 50 | `NNA01` | Sandalia Faja Brillo Niña | Rosa (25–34 (10)) | `images-source/products/NNA01-rosa.jpg` | ⏳ Sin foto (usa Placeholder) |
| 51 | `NNA01` | Sandalia Faja Brillo Niña | Blanco (25–34 (10)) | `images-source/products/NNA01-blanco.jpg` | ⏳ Sin foto (usa Placeholder) |
| 52 | `NNA02` | Sandalia Trenzada Niña | Beige (25–34 (10)) | `images-source/products/NNA02-beige.jpg` | ⏳ Sin foto (usa Placeholder) |
| 53 | `NNA02` | Sandalia Trenzada Niña | Fucsia (25–34 (10)) | `images-source/products/NNA02-fucsia.jpg` | ⏳ Sin foto (usa Placeholder) |
| 54 | `NNA03` | Zapatilla Urbana Plataforma Niña | Rosa (25–34 (10)) | `images-source/products/NNA03-rosa.jpg` | ⏳ Sin foto (usa Placeholder) |
| 55 | `NNA03` | Zapatilla Urbana Plataforma Niña | Blanco (25–34 (10)) | `images-source/products/NNA03-blanco.jpg` | ⏳ Sin foto (usa Placeholder) |
| 56 | `NNA04` | Zapatilla Liviana Niña | Lila (25–32 (8)) | `images-source/products/NNA04-lila.jpg` | ⏳ Sin foto (usa Placeholder) |
| 57 | `NNA04` | Zapatilla Liviana Niña | Fucsia (25–34 (10)) | `images-source/products/NNA04-fucsia.jpg` | ⏳ Sin foto (usa Placeholder) |
| 58 | `NNA05` | Guillermina Escolar Velcro Niña | Negro (25–34 (10)) | `images-source/products/NNA05-negro.jpg` | ⏳ Sin foto (usa Placeholder) |
| 59 | `NNA06` | Guillermina Charol Fiesta | Rosa (25–34 (10)) | `images-source/products/NNA06-rosa.jpg` | ⏳ Sin foto (usa Placeholder) |
| 60 | `NNA06` | Guillermina Charol Fiesta | Blanco (25–34 (10)) | `images-source/products/NNA06-blanco.jpg` | ⏳ Sin foto (usa Placeholder) |
| 61 | `NNA07` | Botita Urbana Niña | Fucsia (25–34 (10)) | `images-source/products/NNA07-fucsia.jpg` | ⏳ Sin foto (usa Placeholder) |
| 62 | `NNA07` | Botita Urbana Niña | Negro (25–34 (10)) | `images-source/products/NNA07-negro.jpg` | ⏳ Sin foto (usa Placeholder) |

### Pendientes en `catalogo_demo.csv`
- **Sandalia Dos Hebillas** (`MUJ01`) — Color **Negro** → guardar como `images-source/products/MUJ01-negro.jpg`
- **Sandalia Dos Hebillas** (`MUJ01`) — Color **Rosa** → guardar como `images-source/products/MUJ01-rosa.jpg`
- **Sandalia Dos Hebillas** (`MUJ01`) — Color **Fucsia** → guardar como `images-source/products/MUJ01-fucsia.jpg`
- **Sandalia Dos Hebillas** (`MUJ01`) — Color **Beige** → guardar como `images-source/products/MUJ01-beige.jpg`
- **Sandalia Dos Hebillas** (`MUJ01`) — Color **Blanco** → guardar como `images-source/products/MUJ01-blanco.jpg`
- **Sandalia Plataforma Corcho** (`MUJ02`) — Color **Beige** → guardar como `images-source/products/MUJ02-beige.jpg`
- **Sandalia Plataforma Corcho** (`MUJ02`) — Color **Negro** → guardar como `images-source/products/MUJ02-negro.jpg`
- **Sandalia Taco Cuadrado** (`MUJ03`) — Color **Fucsia** → guardar como `images-source/products/MUJ03-fucsia.jpg`
- **Sandalia Taco Cuadrado** (`MUJ03`) — Color **Negro** → guardar como `images-source/products/MUJ03-negro.jpg`
- **Ojota Faja Ancha Mujer** (`MUJ04`) — Color **Fucsia** → guardar como `images-source/products/MUJ04-fucsia.jpg`
- **Ojota Faja Ancha Mujer** (`MUJ04`) — Color **Negro** → guardar como `images-source/products/MUJ04-negro.jpg`
- **Zapatilla Urbana Plataforma** (`MUJ05`) — Color **Blanco** → guardar como `images-source/products/MUJ05-blanco.jpg`
- **Zapatilla Urbana Plataforma** (`MUJ05`) — Color **Negro** → guardar como `images-source/products/MUJ05-negro.jpg`
- **Zapatilla Urbana Plataforma** (`MUJ05`) — Color **Rosa** → guardar como `images-source/products/MUJ05-rosa.jpg`
- **Zapatilla Running Liviana Mujer** (`MUJ06`) — Color **Gris** → guardar como `images-source/products/MUJ06-gris.jpg`
- **Zapatilla Running Liviana Mujer** (`MUJ06`) — Color **Fucsia** → guardar como `images-source/products/MUJ06-fucsia.jpg`
- **Zapatilla Lona Acordonada** (`MUJ07`) — Color **Negro** → guardar como `images-source/products/MUJ07-negro.jpg`
- **Zapatilla Lona Acordonada** (`MUJ07`) — Color **Crudo** → guardar como `images-source/products/MUJ07-crudo.jpg`
- **Borcego Base Tractor Mujer** (`MUJ08`) — Color **Negro** → guardar como `images-source/products/MUJ08-negro.jpg`
- **Borcego Base Tractor Mujer** (`MUJ08`) — Color **Borgoña** → guardar como `images-source/products/MUJ08-borgona.jpg`
- **Bota Caña Corta Elastizada** (`MUJ09`) — Color **Suela** → guardar como `images-source/products/MUJ09-suela.jpg`
- **Bota Caña Corta Elastizada** (`MUJ09`) — Color **Negro** → guardar como `images-source/products/MUJ09-negro.jpg`
- **Mocasín Cadena Clásico** (`MUJ10`) — Color **Negro** → guardar como `images-source/products/MUJ10-negro.jpg`
- **Mocasín Cadena Clásico** (`MUJ10`) — Color **Nude** → guardar como `images-source/products/MUJ10-nude.jpg`
- **Zapatilla Urbana Hombre** (`HOM01`) — Color **Negro** → guardar como `images-source/products/HOM01-negro.jpg`
- **Zapatilla Urbana Hombre** (`HOM01`) — Color **Blanco** → guardar como `images-source/products/HOM01-blanco.jpg`
- **Zapatilla Urbana Hombre** (`HOM01`) — Color **Gris** → guardar como `images-source/products/HOM01-gris.jpg`
- **Zapatilla Deportiva Mesh Hombre** (`HOM02`) — Color **Azul Marino** → guardar como `images-source/products/HOM02-azul-marino.jpg`
- **Zapatilla Deportiva Mesh Hombre** (`HOM02`) — Color **Negro** → guardar como `images-source/products/HOM02-negro.jpg`
- **Ojota Anatómica Banda** (`HOM03`) — Color **Negro** → guardar como `images-source/products/HOM03-negro.jpg`
- **Ojota Anatómica Banda** (`HOM03`) — Color **Azul Marino** → guardar como `images-source/products/HOM03-azul-marino.jpg`
- **Sandalia Franciscana Hombre** (`HOM04`) — Color **Marrón** → guardar como `images-source/products/HOM04-marron.jpg`
- **Sandalia Franciscana Hombre** (`HOM04`) — Color **Negro** → guardar como `images-source/products/HOM04-negro.jpg`
- **Borcego Clásico Hombre** (`HOM05`) — Color **Negro** → guardar como `images-source/products/HOM05-negro.jpg`
- **Borcego Clásico Hombre** (`HOM05`) — Color **Marrón** → guardar como `images-source/products/HOM05-marron.jpg`
- **Mocasín Casual Slip-On** (`HOM06`) — Color **Azul Marino** → guardar como `images-source/products/HOM06-azul-marino.jpg`
- **Náutico Acordonado Hombre** (`HOM07`) — Color **Suela** → guardar como `images-source/products/HOM07-suela.jpg`
- **Náutico Acordonado Hombre** (`HOM07`) — Color **Marrón** → guardar como `images-source/products/HOM07-marron.jpg`
- **Zapatilla Infantil Abrojo** (`NIN01`) — Color **Negro** → guardar como `images-source/products/NIN01-negro.jpg`
- **Zapatilla Bota Urbana Niños** (`NIN02`) — Color **Gris** → guardar como `images-source/products/NIN02-gris.jpg`
- **Zapatilla Bota Urbana Niños** (`NIN02`) — Color **Rojo** → guardar como `images-source/products/NIN02-rojo.jpg`
- **Zapato Escolar Velcro Niño** (`NIN03`) — Color **Negro** → guardar como `images-source/products/NIN03-negro.jpg`
- **Sandalia Outdoor Niños** (`NIN04`) — Color **Azul** → guardar como `images-source/products/NIN04-azul.jpg`
- **Sandalia Outdoor Niños** (`NIN04`) — Color **Gris** → guardar como `images-source/products/NIN04-gris.jpg`
- **Ojota Pileta Infantil** (`NIN05`) — Color **Azul** → guardar como `images-source/products/NIN05-azul.jpg`
- **Ojota Pileta Infantil** (`NIN05`) — Color **Verde** → guardar como `images-source/products/NIN05-verde.jpg`
- **Borceguí Niño Forrado** (`NIN06`) — Color **Marrón** → guardar como `images-source/products/NIN06-marron.jpg`
- **Borceguí Niño Forrado** (`NIN06`) — Color **Negro** → guardar como `images-source/products/NIN06-negro.jpg`
- **Sandalia Faja Brillo Niña** (`NNA01`) — Color **Fucsia** → guardar como `images-source/products/NNA01-fucsia.jpg`
- **Sandalia Faja Brillo Niña** (`NNA01`) — Color **Rosa** → guardar como `images-source/products/NNA01-rosa.jpg`
- **Sandalia Faja Brillo Niña** (`NNA01`) — Color **Blanco** → guardar como `images-source/products/NNA01-blanco.jpg`
- **Sandalia Trenzada Niña** (`NNA02`) — Color **Beige** → guardar como `images-source/products/NNA02-beige.jpg`
- **Sandalia Trenzada Niña** (`NNA02`) — Color **Fucsia** → guardar como `images-source/products/NNA02-fucsia.jpg`
- **Zapatilla Urbana Plataforma Niña** (`NNA03`) — Color **Rosa** → guardar como `images-source/products/NNA03-rosa.jpg`
- **Zapatilla Urbana Plataforma Niña** (`NNA03`) — Color **Blanco** → guardar como `images-source/products/NNA03-blanco.jpg`
- **Zapatilla Liviana Niña** (`NNA04`) — Color **Lila** → guardar como `images-source/products/NNA04-lila.jpg`
- **Zapatilla Liviana Niña** (`NNA04`) — Color **Fucsia** → guardar como `images-source/products/NNA04-fucsia.jpg`
- **Guillermina Escolar Velcro Niña** (`NNA05`) — Color **Negro** → guardar como `images-source/products/NNA05-negro.jpg`
- **Guillermina Charol Fiesta** (`NNA06`) — Color **Rosa** → guardar como `images-source/products/NNA06-rosa.jpg`
- **Guillermina Charol Fiesta** (`NNA06`) — Color **Blanco** → guardar como `images-source/products/NNA06-blanco.jpg`
- **Botita Urbana Niña** (`NNA07`) — Color **Fucsia** → guardar como `images-source/products/NNA07-fucsia.jpg`
- **Botita Urbana Niña** (`NNA07`) — Color **Negro** → guardar como `images-source/products/NNA07-negro.jpg`
