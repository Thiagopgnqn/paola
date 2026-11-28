# DESIGN.md — Sistema de Diseño Paola Calzados

Referencia oficial de tokens, tipografía, espaciado, componentes y reglas de composición para el ecommerce de **Paola Calzados** (venta por mayor y por menor, Córdoba, Argentina).

---

## 1. Principio Rector: Regla 60-30-10

Para evitar interfaces recargadas y dar protagonismo real al calzado:

- **~60% Neutros claros (`canvas` / `surface` / fondos suaves):** `#FFFFFF` como fondo general de página y tarjetas, `#F7EEF3` para contenedores de imagen y skeleton states, `#FFF5FA` reservado únicamente a franjas puntuales destacadas (ej. bloque mayorista o franja de cuenta regresiva), y `#EEDFE8` (`1px`) solo donde divida contenido.
- **~30% Tinta (`content` / `content-secondary`):** `#141014` para texto principal, encabezados, íconos y botones secundarios; `#6B5A64` para subtítulos, precios tachados y metadatos.
- **~10% Acento fucsia (`brand` / `brand-deep`):** `#E6007E` (y `#C4006B` en hover/estado activo) usado **exclusivamente** en:
  1. Botón primario (máximo **uno** visible por zona).
  2. Estado activo / seleccionado (tab activo, talle elegido, aro de color elegido, contador de carrito).
  3. Badge de descuento real (`-20%`).
  4. Anillo de foco accesible (`focus-visible:ring-2 focus-visible:ring-brand`).
  5. Hover puntual de enlaces de texto.

> **Prohibido:** usar fucsia en títulos, en bordes decorativos de tarjetas o secciones, en íconos por defecto o en múltiples botones simultáneos.

---

## 2. Tokens de Color (Tailwind & CSS Custom Properties)

| Token semántico | Variable CSS | Valor Hex | Uso principal |
|---|---|---|---|
| `canvas` | `--c-canvas` | `#FFFFFF` | Fondo principal de toda la tienda pública |
| `surface` | `--c-surface` | `#FFFFFF` | Superficie de header, drawers, modales y formularios |
| `surface-elevated` | `--c-surface-elevated` | `#FFF5FA` | Franjas editoriales destacadas (mayorista, countdown compacto) |
| `surface-hover` / `surface-placeholder` | `--c-surface-hover` | `#F7EEF3` | Contenedor de fotos de calzado, placeholders y hover neutro |
| `border` | `--c-line` | `#EEDFE8` | Divisores sutiles de `1px` |
| `border-strong` | — | `#D8C7D1` | Inputs, selects y controles interactivos en reposo |
| `content` | `--c-content` | `#141014` | Texto principal, tinta, íconos, bordes de botón secundario |
| `content-secondary` | `--c-content-secondary` | `#6B5A64` | Subtítulos, breadcrumbs, contadores, precios tachados |
| `brand` | `--c-brand` | `#E6007E` | CTA primario, badge de descuento, aro seleccionado, contador |
| `brand-deep` | `--c-brand-deep` | `#C4006B` | Hover del botón primario y enlaces enfatizados |

---

## 3. Tipografía

- **Familia principal:** `Poppins` (`400` regular, `500` medium, `600` semibold). No usar pesos `700`–`800` en interfaz general.
- **Familia de marca:** `Pacifico` **únicamente** dentro de `<BrandLogo />`.
- **Escala:** `12px` / `14px` / `16px` / `18px` / `24px` / `32px` / `48px`.
- **Capitalización:** Títulos en **sentence case** (tipo oración, nunca `UPPERCASE`). Reservar `uppercase` con `tracking-wider` únicamente para micro-etiquetas (`<= 12px`) muy puntuales.
- **Interlineado:** `1.5` en cuerpo y párrafos; `1.2` en títulos (`h1`–`h6`).
- **Precios y contadores:** `font-variant-numeric: tabular-nums` (`.tabular-nums`) con peso `600` (`font-semibold`).

---

## 4. Espaciado, Contenedor, Radios y Movimiento

- **Grilla espacial de `8 px`:** `4, 8, 12, 16, 24, 32, 48, 64, 96 px`.
- **Contenedor:** `max-w-7xl` (`1280 px`) con padding lateral `16 px` mobile (`px-4`), `24 px` tablet (`sm:px-6`), `32 px` desktop (`lg:px-8`).
- **Radios:**
  - `12px` (`rounded-[12px]`): fotos de productos, tarjetas de categoría, banners y popovers.
  - `10px` (`rounded-[10px]`): botones, inputs y selects.
  - `999px` (`rounded-full`): chips de filtro, puntos de color y pills flotantes.
- **Sombras:** Ninguna por defecto en tarjetas ni bloques de contenido. Sombra suave (`shadow-soft` / `shadow-lifted`) solo en dropdowns, popovers, drawers y botones flotantes.
- **Movimiento y Carga:**
  - Transiciones rápidas `150–200ms ease-out`.
  - Hover en tarjeta desktop: zoom sutil de imagen `scale(1.03)` (sujeto a `@media (prefers-reduced-motion: no-preference)`).
  - Sin animaciones decorativas continuas ni blobs flotantes.
  - Listados de productos usan `<ProductCardSkeleton />` en lugar de spinners.
  - Respeto estricto a `prefers-reduced-motion` y controles táctiles `>= 44 × 44 px`.

---

## 5. Reglas por Componente

### Botones (`Button.jsx`)
- **Primario (`primary`):** fondo `brand` (`#E6007E`), hover `brand-deep` (`#C4006B`), texto blanco, radio `10px`. **Máximo uno visible por zona.**
- **Secundario (`secondary` / `outline`):** borde tinta `1px` (`#141014`), fondo transparente, texto `#141014`, hover fondo `#141014` con texto blanco.
- **Terciario (`tertiary`):** solo texto subrayado (`underline-offset-4`), sin borde ni fondo.

### Tarjeta de Producto (`ProductCard.jsx`)
- **Sin borde exterior, sin fondo de tarjeta ni sombra por defecto.**
- Contenedor de foto con aspect-ratio configurable (`themeConfig.ui.productImageAspect`, default `4/5`), fondo `#F7EEF3` mientras carga, `rounded-[12px]`.
- **Máximo UNA etiqueta** en esquina superior izquierda sobre la imagen, con prioridad: `"Sin stock"` > `"-XX%"` (descuento real) > `"Nuevo"`.
- Debajo de la foto:
  1. Nombre en 1 línea con ellipsis (`font-medium text-sm text-content`). Toda la tarjeta funciona como único enlace accesible hacia la ficha.
  2. Una única línea de precio (`tabular-nums`, peso `600`) + precio tachado muted solo si es válido en `PriceHistory` (+ texto breve `2x1`/`3x2` si aplica y no hay porcentaje).
  3. Fila de colores: hasta `4` círculos de `14 px` + `+N`; al pasar el mouse en desktop previsualiza la foto de ese color.
- `ProductPlaceholder`: fondo `#F7EEF3`, ícono lineal fino de calzado centrado en color muted, **sin logo ni código SKU**.
- Grilla: `2` columnas en mobile (`gap-3`), `3` en tablet (`md:grid-cols-3`) o catálogo con sidebar, `4` en desktop sin sidebar (`lg:grid-cols-4`, `gap-6`).

### Chrome Global
- **Barra de anuncio (`AnnouncementBar`):** `36px` de alto, una línea truncable, fondo tinta `#141014`, cerrable con persistencia en `localStorage`. Si el texto contiene `[PLACEHOLDER]`, no se renderiza.
- **Header (`Header`):** `64px` sticky (`hidden` al bajar y visible al subir en mobile `< 1024px`). Logo izquierda, navegación centrada (`Mujer · Hombre · Niñas · Niños · Ofertas` con dropdown de 5 subcategorías navegable por teclado), derecha (`Buscar` overlay + `Cuenta` + `Carrito`).
- **Demo (`DemoBanner`):** botón flotante discreto `"Demo"` abajo a la izquierda (`minimizado` por defecto) que abre un popover con `"Acceso admin"` y `"Restablecer demo"`.
- **WhatsApp (`WhatsAppFab`):** botón flotante discreto abajo a la derecha sin texto visible salvo en hover desktop.
- **Footer:** newsletter en franja compacta + 3 columnas simples (`Tienda`, `Ayuda`, `Contacto`) + redes y defensa del consumidor.

### Home (máx. 6 secciones) y Catálogo
- **Home:** (1) Hero (`<= 70vh`, imagen a sangre o degradado `#FFF5FA → #FFFFFF`, titular corto, 1 botón primario + 1 link terciario), (2) 4 mosaicos de categoría (`Mujer`, `Hombre`, `Niñas`, `Niños`), (3) `Lo nuevo` (8 productos), (4) `Ofertas` (4 productos, solo si hay promos reales), (5) Banner `¿Comprás por mayor?` + WhatsApp, (6) `Cómo comprar` (3 pasos). Si hay campaña con contador activo, mostrar franja compacta de 1 línea bajo el header.
- **Catálogo:** breadcrumb discreto arriba; mobile con `"Filtrar (n)"` y `"Ordenar"` en bottom sheets; desktop con sidebar limpia de `240px` (`Categoría`, `Talle`, `Color`, `Precio` + toggle `"Solo ofertas"`); paginación acumulativa con botón `"Ver más"` + `"Mostrando X de Y"`.

### Higiene de Placeholders
- En el sitio público **no** se muestran corchetes (`[ZONA DE ENVÍO]`, `[HORARIOS]`, `[DIRECCIÓN DEL LOCAL]`, etc.): se ocultan esos ítems o se usa una frase neutra hasta completarlos.
- En `/admin/configuracion` se muestra un checklist **"Datos pendientes de completar"** enumerando todos los placeholders sin resolver.
