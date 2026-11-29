# Paola Calzados — Ecommerce (Mayorista y Minorista)

Tienda online para **Paola Calzados** (Formosa, Argentina · Instagram [`@paola_calzadoss`](https://www.instagram.com/paola_calzadoss/)), dedicada a la venta de calzado **por mayor y por menor** para mujer, hombre, niños y niñas.

Incluye catálogo navegable por categorías y variantes, fichas de producto con selector de variantes y stock real, carrito persistente, checkout optimizado con envío de pedido directo a **WhatsApp**, motor de precios y promociones con historial de 30 días, y un **Panel de Administración (`/admin`)** completo. También cuenta con **Modo Demo client-side** (`VITE_DEMO_MODE=true`) listo para previsualizar en Vercel sin backend ni base de datos.

---

## Arquitectura del Proyecto

```text
paola/
├── frontend/                  # React 18 + Vite + Tailwind CSS + Demo Adapter
│   ├── public/brand/          # Logos placeholder SVG (reemplazables por el logo definitivo)
│   ├── scripts/               # Generación de demo-data.json, reporte de fotos y assets PNG
│   └── src/
│       ├── api/demo/          # demoAdapter.js (localStorage 'paola-demo-state') + demo-data.json
│       ├── components/        # UI reutilizable, BrandLogo, ProductPlaceholder, catálogo, carrito, admin
│       ├── config/theme.js    # Configuración centralizada de marca, textos legales, FAQ y placeholders
│       ├── pages/             # Tienda pública y panel /admin
│       └── pricing-engine/    # Copia sincronizada de packages/pricing-engine
├── backend/                   # Express + Prisma + PostgreSQL
│   ├── prisma/                # schema.prisma, migraciones y seed.js
│   ├── scripts/               # import-catalog.js (lee catalogo_paola.csv)
│   └── src/                   # Controllers, routes, services (incl. WhatsApp y Meta CAPI opcional)
├── packages/pricing-engine/   # Motor compartido de precios, promociones, cupones, campañas y métricas
├── scripts/sync-engine.js     # Verifica y sincroniza packages/pricing-engine con frontend y backend
├── catalogo_demo.csv          # Catálogo temporal de ~30 calzados de ejemplo (precios ficticios)
├── catalogo_paola.csv         # Plantilla base para importar el catálogo real en PostgreSQL
└── docker-compose.yml         # Contenedor PostgreSQL local (paola-postgres / db: paola_calzados)
```

---

## Configuración de Marca y Estética

- **Paleta (Tema Claro)**: Canvas `#FFF7FB`, Surface `#FFFFFF`, Rosa Claro `#FDE4F1`, Fucsia Primario `#E6007E`, Fucsia Profundo `#B80063`, Bordes `#F2C4DD`, Texto Principal `#141014`, Texto Secundario `#6B5A64`. Definida con canales RGB en [frontend/src/index.css](frontend/src/index.css) y [frontend/tailwind.config.js](frontend/tailwind.config.js).
- **Tipografías**: `Poppins` (400/500/600/700) para cuerpo y títulos, y `Pacifico` para el wordmark `<BrandLogo />` y acentos puntuales.
- **Logo y Favicon**:
  - Componente reutilizable en [frontend/src/components/ui/BrandLogo.jsx](frontend/src/components/ui/BrandLogo.jsx) (`"Paola"` en script + `"Calzados"` en bold).
  - Archivos SVG placeholder listos para reemplazar en `frontend/public/brand/logo-horizontal.svg`, `frontend/public/brand/logo-vertical.svg` y `frontend/public/favicon.svg`.
  - Para regenerar favicons e imagen Open Graph (`og-image.png`) ejecutá:
    ```bash
    npm --prefix frontend run brand:build-images
    ```
- **Datos centralizados**: Todo el contenido editable de negocio, categorías destacadas, FAQ, políticas y placeholders vive en [frontend/src/config/theme.js](frontend/src/config/theme.js).

---

## Modo Demo (Vercel / Navegador sin Backend)

Con `VITE_DEMO_MODE=true` la aplicación corre íntegramente en el navegador usando `demoAdapter.js` y el seed `frontend/src/api/demo/demo-data.json`:

- **Clave de estado local**: `localStorage["paola-demo-state"]` (incluye botón **"Restablecer demo"** en el banner superior).
- **Credenciales Admin Demo**:
  - Email: `admin@paolacalzados.demo`
  - Contraseña: `demo1234`
- **WhatsApp en Demo vs Producción**:
  - **En Modo Demo (`VITE_DEMO_MODE=true`)**: los pedidos del checkout y los botones "Consultar por WhatsApp" usan `VITE_DEMO_WHATSAPP` (por defecto `5493700000000`, número ficticio TEST) para probar el flujo sin molestar a las líneas comerciales. El footer muestra igualmente la dirección real y las 3 líneas de WhatsApp cargadas en `theme.js`.
  - **En Producción (`VITE_DEMO_MODE=false` o backend)**: el checkout y las consultas usan la línea configurada en `WHATSAPP_PHONE` / `store.whatsappLines[store.orderRecipientIndex]`.
  - **Para probar la demo en Vercel con un número real**: ir en Vercel a **Project Settings → Environment Variables**, editar o crear `VITE_DEMO_WHATSAPP` con el número en formato internacional sin `+` ni espacios (ej. `5493704968908`), guardar y ejecutar **Redeploy** sobre el deployment actual.

## Deploy de la demo en Vercel

Para publicar la versión de demostración sin backend ni base de datos:

1. Creá un proyecto nuevo en Vercel conectado al repositorio e indicá exactamente estos parámetros de build:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
2. Configurá las variables de entorno en Vercel:
   - `VITE_DEMO_MODE=true` (**obligatoria**: `frontend/vite.config.js` prioriza `process.env.VITE_DEMO_MODE` sobre los archivos locales, activa el adaptador client-side y configura el modo no indexable con `<meta name="robots" content="noindex, nofollow" />`, `robots.txt` con `Disallow: /` y exclusión de `sitemap.xml`).
   - `VITE_DEMO_WHATSAPP=5493700000000` *(opcional; número ficticio TEST por defecto. Reemplazarlo y hacer Redeploy si querés que los pedidos demo abran un WhatsApp real)*.
   - `VITE_SITE_URL=https://tu-dominio.vercel.app` *(opcional)*.
3. Desplegá (el archivo [frontend/vercel.json](frontend/vercel.json) ya incluye los rewrites SPA hacia `/index.html`).

> **Importante**: `frontend/.env.local` está pensado solo para desarrollo local y **no debe subirse al repositorio** (ya figura ignorado por `.gitignore` mediante `.env.*`).

---

## Instalación y Desarrollo Local

### 1. Instalar dependencias

```bash
npm install
npm --prefix frontend install
npm --prefix backend install
```

### 2. Correr solo Frontend en Modo Demo (rápido)

Creá `frontend/.env` tomando como base `frontend/.env.example`:

```bash
npm run dev:frontend
```

### 3. Correr Stack Completo (Backend + PostgreSQL + Frontend)

1. Levantá PostgreSQL con Docker (`paola-postgres`, base `paola_calzados`):
   ```bash
   docker compose up -d
   ```
2. Copiá `.env.example` a `.env` en `backend/` (o raíz según tu configuración) y completá los valores reales.
3. Aplicá migraciones y datos iniciales:
   - En un entorno nuevo:
     ```bash
     npm --prefix backend run prisma:generate
     npx --prefix backend prisma migrate deploy
     npm --prefix backend run prisma:seed
     ```
   - Si ya tenés una base PostgreSQL con datos de Fase 1, ejecutá **solo** `migrate deploy` (nunca `migrate reset`):
     ```bash
     npx --prefix backend prisma migrate deploy
     npm --prefix backend run prisma:generate
     ```
4. Levantá backend y frontend:
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```

---

## Variables de Entorno

### Frontend (`frontend/.env.example`)

| Variable | Uso | Ejemplo / Default |
|----------|-----|-------------------|
| `VITE_DEMO_MODE` | Activa el adaptador client-side sin backend | `true` o `false` |
| `VITE_DEMO_WHATSAPP` | WhatsApp destino en modo demo | `5493700000000` *(TEST)* |
| `VITE_API_URL` | URL base de API en producción | `/api` |
| `VITE_SITE_URL` | URL pública para enlaces UTM / canonical | `https://paola-calzados.vercel.app` |
| `VITE_META_PIXEL_ID` | Meta Pixel (opcional; vacío = desactivado) | `""` |

### Backend (`.env.example`)

| Variable | Uso |
|----------|-----|
| `DATABASE_URL` | Cadena PostgreSQL (`postgresql://paola:paola_local_dev@localhost:5432/paola_calzados?schema=public`) |
| `PORT` | Puerto HTTP de Express (`4000`) |
| `FRONTEND_URL` | Origen permitido para CORS (`http://localhost:5173`) |
| `JWT_SECRET` / `JWT_REFRESH_SECRET` | Secretos de firma de tokens |
| `WHATSAPP_PHONE` | Número real principal de Paola Calzados sin `+` (ej. `5493704968908`). Si queda vacío o como placeholder, el sistema evita enlaces rotos. |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Subida de fotos a la carpeta `paola-calzados` en Cloudinary |
| `META_PIXEL_ID` / `META_CAPI_ACCESS_TOKEN` / `META_TEST_EVENT_CODE` | Tracking server-side opcional (solo envía IDs/SKUs e importes ARS, sin PII innecesaria) |

---

## Scripts Disponibles

| Comando | Descripción |
|---------|-------------|
| `npm run build` | Compila `frontend/dist` para producción |
| `npm test` | Corre tests unitarios de `pricing-engine` y smoke tests de rutas en `frontend` |
| `npm run sync:engine` | Copia `packages/pricing-engine/index.js` hacia `frontend/src` y `backend/src` |
| `npm run sync:engine:check` | Verifica que las copias del motor de precios estén sincronizadas |
| `npm run demo:build-data` | Regenera `frontend/src/api/demo/demo-data.json` a partir de `catalogo_demo.csv` |
| `npm run import:catalog` | Lee `catalogo_paola.csv`, genera `catalog-snapshot.json` y `REVISAR.md`, e importa en PostgreSQL |
| `npm run images:build` | Optimiza imágenes de `images-source/products/` a `.webp` y actualiza `images-manifest.json` |
| `npm run images:report` | Genera `IMAGENES-PENDIENTES.md` con el estado de fotos del catálogo |
| `npm --prefix frontend run brand:build-images` | Genera favicons e imagen Open Graph en `frontend/public/` |

---

## Cómo Pasar a Producción

1. Completar `catalogo_paola.csv` usando el formato de **12 columnas por modelo + color** (`categoria, subcategoria, sku_base, nombre, descripcion, color, talles, stock_por_talle, precio_minorista_ars, precio_mayorista_ars, estado, nota`):
   - `talles` acepta rangos (`35-40`), listas (`35,36,38`) o talles con stock individual (`35:3,36:5,37:2`).
   - Las filas con el mismo `sku_base` y distinto `color` se agrupan en un único modelo (`Product`) con variantes `color × talle` (`{sku_base}-{colorslug}-{talle}`).
   - `Product.stock` es un campo derivado (suma del stock de variantes activas).
2. Cargar las fotos en `images-source/products/` usando la convención por modelo y color:
   - **Por color (recomendada):** `{sku_base}-{colorslug}.jpg` (ej. `SAN01-negro.jpg`, galería `{sku_base}-{colorslug}-2.jpg` hasta `-12`).
   - **Respaldo general del modelo:** `{sku_base}.jpg`.
   - Prioridad de resolución: SKU de variante → `{sku_base}-{colorslug}` → `{sku_base}` → `ProductPlaceholder`.
3. Definir todas las variables de entorno en el servidor (`DATABASE_URL`, `JWT_*`, `CLOUDINARY_*`, `WHATSAPP_PHONE`, `FRONTEND_URL`).
4. Ejecutar `npx --prefix backend prisma migrate deploy`, `npm run import:catalog`, `npm run images:build`, `npm run images:report` y desplegar `frontend` con `VITE_DEMO_MODE=false`.

---

## Referencia técnica de datos pendientes (placeholders)

En la vista de administración (`Admin › Configuración`) los pendientes se muestran en lenguaje simple para la dueña sin rutas de archivos ni tokens entre corchetes. Esta tabla documenta dónde vive cada clave técnica para desarrolladores:

| Área | Archivo / Origen | Clave / Token técnico |
|------|------------------|-----------------------|
| Datos del negocio | `frontend/src/config/theme.js` | `contact.hours` (`[HORARIOS]`), `contact.email` (`[EMAIL]`), `contact.legalEntity` (`[RAZÓN SOCIAL / CUIT]`), `store.orderRecipientIndex` |
| Políticas | `frontend/src/config/theme.js` | `policies.shippingCostsAndTimes` (`[COSTOS Y PLAZOS DE ENVÍO]`), `policies.exchangeWindow` (`[PLAZO DE CAMBIOS]`), `policies.exchangeConditions` (`[CONDICIONES DE CAMBIO]`), `sizeGuide.placeholderNotice` (`[TABLA OFICIAL EN CM]`), `legal.regretButtonNotice` (`[CANAL DE ARREPENTIMIENTO]`) |
| Valores de ejemplo | `frontend/src/config/theme.js` & `Admin › Configuración` | `store.wholesale` (`minPairs`, `confirmed`), `storeDefaults.shippingCost`, `storeDefaults.freeShippingThreshold`, `storeDefaults.transferDiscountPercent` |
| Textos editables | `Admin › Configuración` (`settings`) | `shippingNoticeText`, `generalTermsText`, `bankTransferInstructions` |
5. Confirmar y reemplazar todos los placeholders listados abajo antes de publicar la tienda.

---

## Placeholders pendientes de confirmar con la clienta

Antes de salir a producción es necesario pedirle a Paola estos datos para reemplazar los corchetes en [frontend/src/config/theme.js](frontend/src/config/theme.js), `.env` y textos legales:

- **`[MEDIDAS A CONFIRMAR CON PAOLA]`** (`themeConfig.sizeGuide.placeholderNotice`): mientras este placeholder esté presente, `/guia-de-talles` oculta las tablas numéricas de equivalencias y muestra solo las instrucciones para medir el pie + el botón de consulta por WhatsApp. Al cargar las medidas oficiales y quitar los corchetes se habilita la tabla automáticamente.
- **Línea de WhatsApp que recibe los pedidos** *(Fuente: WhatsApp de la tienda — confirmar con Paola)*: confirmar si `store.orderRecipientIndex` apunta a `5493704968908` u otra de las líneas configuradas en `frontend/src/config/theme.js`.
- **Condiciones mayoristas (descuento, mínimo, combinaciones)** *(Fuente: WhatsApp de la tienda — confirmar con Paola)*: actualmente configurado como `Mayorista a partir de 6 pares, surtidos o iguales`; confirmar si aplica tabla de descuentos o reglas adicionales en Fase 3.
- **`[EMAIL]`**: casilla oficial de contacto y atención al cliente.
- **`[HORARIOS]`**: días y horarios de atención al público / WhatsApp / retiros en Formosa (`Barrio Los Inmigrantes, Mz 35, Cs 25 (Circuito 5), Formosa`).
- **`[COSTOS Y PLAZOS DE ENVÍO]`**: tarifas o criterios de envío gratis y demoras estimadas (envíos a todo el país y al interior de Formosa).
- **`[PLAZO DE CAMBIOS]`**: cantidad de días permitidos para gestionar cambios.
- **`[CONDICIONES DE CAMBIO POR TALLE O FALLA]`**: requisitos del calzado (sin uso, caja original, comprobante) y costos de traslado.
- **`[RAZÓN SOCIAL / CUIT]`**: datos fiscales y de titularidad exigidos en Términos y Política de Privacidad.
- **`[TEXTO Y CANAL DE GESTIÓN DEL BOTÓN DE ARREPENTIMIENTO — VERIFICAR NORMATIVA VIGENTE (LEY 24.240 / RES. 424/2020 SCI)]`**: redacción legal revisada y enlace/formulario definitivo para el acceso en Footer (`/legal#arrepentimiento`).
- **Logo definitivo**: reemplazar los SVG placeholder en `frontend/public/brand/` y actualizar `<BrandLogo />` si se usa isotipo oficial, luego correr `npm --prefix frontend run brand:build-images`.
- **Catálogo e imágenes reales**: reemplazar `catalogo_demo.csv` / completar `catalogo_paola.csv` con modelos, talles (Fase 2), precios finales (mayorista/minorista) y fotografías reales.
