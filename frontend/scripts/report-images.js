import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseCSV, processCatalogRows, slugify } from '../../backend/scripts/catalogParser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rootDir = path.resolve(__dirname, '../..');
const demoCsvPath = path.resolve(rootDir, 'catalogo_demo.csv');
const fullCsvPath = path.resolve(rootDir, 'catalogo_paola.csv');
const manifestPath = path.resolve(__dirname, '../src/api/demo/images-manifest.json');
const outputBrandDir = path.resolve(__dirname, '../public/images/brand');
const reportPath = path.resolve(rootDir, 'IMAGENES-PENDIENTES.md');

function loadAvailableProductKeys() {
  if (!fs.existsSync(manifestPath)) return new Set();
  try {
    const data = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    const products = data?.products || {};
    return new Set(Object.keys(products).map((k) => k.toLowerCase()));
  } catch {
    return new Set();
  }
}

function buildModelColorTable(csvPath, availableKeys, defaultPrefix) {
  if (!fs.existsSync(csvPath)) {
    return {
      lines: ['| - | - | - | - | - | Sin archivo CSV |'],
      withDirectColorCount: 0,
      withFallbackCount: 0,
      missingRows: [],
      totalCombos: 0,
    };
  }

  const rawRows = parseCSV(fs.readFileSync(csvPath, 'utf-8'));
  const { products } = processCatalogRows(rawRows, { autoPrefix: defaultPrefix });

  const combos = [];
  const seenCombos = new Set();

  for (const product of products) {
    const colorMap = new Map();
    for (const v of product.variants) {
      const color = (v.color || '').trim();
      const colorSlug = slugify(color || 'unico');
      const key = `${product.sku}::${colorSlug}`;
      if (!colorMap.has(key)) {
        colorMap.set(key, {
          skuBase: product.sku,
          nombre: product.name,
          color: color || 'Sin color',
          colorSlug,
          sizes: [],
        });
      }
      colorMap.get(key).sizes.push(v.size);
    }

    for (const combo of colorMap.values()) {
      const dedupKey = `${combo.skuBase}::${combo.colorSlug}`;
      if (!seenCombos.has(dedupKey)) {
        seenCombos.add(dedupKey);
        combos.push(combo);
      }
    }
  }

  let withDirectColorCount = 0;
  let withFallbackCount = 0;
  const missingRows = [];

  const lines = combos.map((combo, idx) => {
    const colorKey = `${combo.skuBase}-${combo.colorSlug}`;
    const baseKey = combo.skuBase;
    const hasColorPhoto = availableKeys.has(colorKey.toLowerCase());
    const hasBasePhoto = availableKeys.has(baseKey.toLowerCase());

    let status;
    if (hasColorPhoto) {
      withDirectColorCount += 1;
      status = '✅ Foto propia del color';
    } else if (hasBasePhoto) {
      withFallbackCount += 1;
      status = `🟡 Usa foto base (\`${baseKey}.jpg\`) — falta foto de color`;
      missingRows.push({
        skuBase: combo.skuBase,
        nombre: combo.nombre,
        color: combo.color,
        expectedFile: `${colorKey}.jpg`,
      });
    } else {
      status = '⏳ Sin foto (usa Placeholder)';
      missingRows.push({
        skuBase: combo.skuBase,
        nombre: combo.nombre,
        color: combo.color,
        expectedFile: `${colorKey}.jpg`,
      });
    }

    const sizesSummary =
      combo.sizes.length > 0 ? `${combo.sizes[0]}–${combo.sizes[combo.sizes.length - 1]} (${combo.sizes.length})` : '-';

    return `| ${idx + 1} | \`${combo.skuBase}\` | ${combo.nombre} | ${combo.color} (${sizesSummary}) | \`images-source/products/${colorKey}.jpg\` | ${status} |`;
  });

  return {
    lines: lines.length > 0 ? lines : ['| - | - | - | - | - | Sin filas válidas |'],
    withDirectColorCount,
    withFallbackCount,
    missingRows,
    totalCombos: combos.length,
  };
}

function generateReport() {
  const availableKeys = loadAvailableProductKeys();

  const demoTable = buildModelColorTable(demoCsvPath, availableKeys, 'DEMO');
  const fullTable = buildModelColorTable(fullCsvPath, availableKeys, 'PAO');

  const hasHero = fs.existsSync(path.join(outputBrandDir, 'hero.webp'));
  const hasHeroMobile = fs.existsSync(path.join(outputBrandDir, 'hero-mobile.webp'));
  const hasAbout = fs.existsSync(path.join(outputBrandDir, 'about.webp'));
  const hasOg = fs.existsSync(path.join(outputBrandDir, 'og-image.png'));

  const missingSummaryList = (missing) =>
    missing.length === 0
      ? '- 🎉 Todas las combinaciones modelo + color tienen su propia foto cargada.'
      : missing
          .map(
            (m) =>
              `- **${m.nombre}** (\`${m.skuBase}\`) — Color **${m.color}** → guardar como \`images-source/products/${m.expectedFile}\``
          )
          .join('\n');

  const md = `# Reporte de Imágenes por Modelo y Color — Paola Calzados

Generado automáticamente mediante \`npm run images:report\`.

---

## Cómo Cargar Imágenes por Modelo y Color

1. Guardá las fotos originales en \`images-source/products/\` siguiendo esta convención:
   - **Foto por color (recomendada):** \`{sku_base}-{colorslug}.jpg\` — Ej: \`SAN01-negro.jpg\`, \`MUJ01-fucsia.jpg\`, \`HOM02-azul-marino.webp\`
   - **Galería adicional del mismo color:** \`{sku_base}-{colorslug}-2.jpg\`, \`{sku_base}-{colorslug}-3.jpg\` (hasta \`-12\`)
   - **Foto genérica de respaldo del modelo:** \`{sku_base}.jpg\` — Ej: \`SAN01.jpg\`
2. Orden de resolución automático en la tienda:
   1. Foto específica por SKU de variante (si existiera, compatibilidad)
   2. Foto del **color** elegido (\`{sku_base}-{colorslug}\`) — al cambiar de color en la ficha cambia la foto; los talles mantienen la misma foto
   3. Foto genérica del modelo (\`{sku_base}\`)
   4. \`ProductPlaceholder\` de Paola Calzados
3. Ejecutá en la terminal:
   \`\`\`bash
   npm run images:build
   npm run images:report
   \`\`\`

---

## 1. Imágenes de Marca (Opcionales y Principales)

| Archivo Destino | Fuente Opcional | Medidas Recomendadas | Estado Actual |
|-----------------|-----------------|----------------------|---------------|
| \`frontend/public/images/brand/hero.webp\` | \`images-source/brand/hero.jpg\` | \`1400 x 1050 px\` (4:3, WebP < 300 KB) | ${hasHero ? '✅ Con foto (Resuelta)' : '⏳ Sin foto (usa visual CSS/SVG)'} |
| \`frontend/public/images/brand/hero-mobile.webp\` | \`images-source/brand/hero-mobile.jpg\` | \`800 x 600 px\` (4:3, WebP < 150 KB) | ${hasHeroMobile ? '✅ Con foto (Resuelta)' : '⏳ Sin foto (usa visual CSS/SVG)'} |
| \`frontend/public/images/brand/about.webp\` | \`images-source/brand/about.jpg\` | \`1200 x 900 px\` (proporción 4:3, estética luminosa rosa/fucsia) | ${hasAbout ? '✅ Con foto' : '⏳ Sin foto (usa composición de marca en código)'} |
| \`frontend/public/images/brand/og-image.png\` | *(Generada por script)* | \`1200 x 630 px\` (Open Graph / Redes) | ${hasOg ? '✅ Generada (1200x630 PNG)' : '⏳ Pendiente'} |

---

## 2. Catálogo Principal (\`catalogo_paola.csv\`) — Combinaciones Modelo × Color

- **Total de combinaciones modelo/color:** ${fullTable.totalCombos}
- **Con foto propia del color:** ${fullTable.withDirectColorCount}
- **Con foto base de respaldo:** ${fullTable.withFallbackCount}
- **Sin foto propia del color (pendientes):** ${fullTable.missingRows.length}

| # | SKU Base | Modelo | Color (Talles) | Archivo Esperado | Estado |
|---|----------|--------|----------------|------------------|--------|
${fullTable.lines.join('\n')}

### Pendientes en \`catalogo_paola.csv\`
${missingSummaryList(fullTable.missingRows)}

---

## 3. Catálogo de Demostración (\`catalogo_demo.csv\`) — Combinaciones Modelo × Color

- **Total de combinaciones modelo/color:** ${demoTable.totalCombos}
- **Con foto propia del color:** ${demoTable.withDirectColorCount}
- **Con foto base de respaldo:** ${demoTable.withFallbackCount}
- **Sin foto propia del color (pendientes):** ${demoTable.missingRows.length}

| # | SKU Base | Modelo | Color (Talles) | Archivo Esperado | Estado |
|---|----------|--------|----------------|------------------|--------|
${demoTable.lines.join('\n')}

### Pendientes en \`catalogo_demo.csv\`
${missingSummaryList(demoTable.missingRows)}
`;

  fs.writeFileSync(reportPath, md, 'utf-8');
  console.log(
    `[images:report] Reporte generado en ${reportPath} — Principal: ${fullTable.withDirectColorCount}/${fullTable.totalCombos} | Demo: ${demoTable.withDirectColorCount}/${demoTable.totalCombos} combinaciones modelo/color con foto.`
  );
}

generateReport();
