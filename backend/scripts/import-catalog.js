import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  slugify,
  parseCSV,
  parseCSVLine,
  buildVariantSku,
  parseTallesSpec,
  processCatalogRows,
} from './catalogParser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export {
  slugify,
  parseCSV,
  parseCSVLine,
  buildVariantSku,
  parseTallesSpec,
  processCatalogRows,
};

export function buildRevisarMarkdown(csvFilename, parsed) {
  const { stats, reports } = parsed;
  const {
    reviewRowsReport,
    missingPriceReport,
    invalidTallesReport,
    missingColorReport,
    conflictingSkuBaseReport,
    generatedSkusReport,
    notesReport,
  } = reports;

  const lines = [
    '# REVISAR — Observaciones del Catálogo Paola Calzados',
    '',
    `Este documento fue generado automáticamente por \`npm run import:catalog\` a partir de \`${csvFilename}\`.`,
    '',
    '## Resumen General de Importación',
    '',
    `- **Filas procesadas en el CSV (modelo + color):** ${stats.totalRows}`,
    `- **Modelos únicos (agrupados por \`sku_base\`):** ${stats.totalProducts}`,
    `- **Variantes expandidas (color × talle):** ${stats.totalVariants}`,
    `- **Filas con \`estado = revisar\`:** ${reviewRowsReport.length}`,
    `- **Filas sin \`precio_minorista_ars\` válido:** ${missingPriceReport.length}`,
    `- **Filas con \`talles\` o \`stock_por_talle\` inválidos:** ${invalidTallesReport.length}`,
    `- **Filas con \`color\` vacío:** ${missingColorReport.length}`,
    `- **\`sku_base\` duplicados con distinto \`nombre\`:** ${conflictingSkuBaseReport.length}`,
    `- **\`sku_base\` vacíos completados automáticamente (\`PAO-XXXX\`):** ${generatedSkusReport.length}`,
    '',
    '---',
    '',
    '## 1. Filas con `estado = revisar`',
    '',
    reviewRowsReport.length === 0
      ? '_Sin filas marcadas como `revisar`._'
      : [
          '| Fila | SKU Base | Nombre | Categoría | Color | Precio Minorista | Nota |',
          '|------|----------|--------|-----------|-------|------------------|------|',
          ...reviewRowsReport.map(
            (r) =>
              `| ${r.rowNumber} | \`${r.sku_base}\` | ${r.nombre} | ${r.categoria}${
                r.subcategoria ? ` > ${r.subcategoria}` : ''
              } | ${r.color} | ${r.precio_minorista_ars} | ${r.nota} |`
          ),
        ].join('\n'),
    '',
    '---',
    '',
    '## 2. Filas sin Precio Minorista (`precio_minorista_ars` vacío o inválido)',
    '',
    missingPriceReport.length === 0
      ? '_Todas las filas tienen `precio_minorista_ars` válido._'
      : [
          '| Fila | SKU Base | Nombre | Color | Categoría | Estado | Nota |',
          '|------|----------|--------|-------|-----------|--------|------|',
          ...missingPriceReport.map(
            (r) =>
              `| ${r.rowNumber} | \`${r.sku_base}\` | ${r.nombre} | ${r.color} | ${r.categoria}${
                r.subcategoria ? ` > ${r.subcategoria}` : ''
              } | ${r.estado} | ${r.nota} |`
          ),
        ].join('\n'),
    '',
    '---',
    '',
    '## 3. Filas con Talles o Stock Inválidos',
    '',
    invalidTallesReport.length === 0
      ? '_Sin errores en columnas `talles` ni `stock_por_talle`._'
      : [
          '| Fila | SKU Base | Nombre | Color | Talles | Stock/Talle | Error |',
          '|------|----------|--------|-------|--------|-------------|-------|',
          ...invalidTallesReport.map(
            (r) =>
              `| ${r.rowNumber} | \`${r.sku_base}\` | ${r.nombre} | ${r.color} | \`${r.talles}\` | \`${r.stock_por_talle}\` | ${r.error} |`
          ),
        ].join('\n'),
    '',
    '---',
    '',
    '## 4. Filas con Color Vacío',
    '',
    missingColorReport.length === 0
      ? '_Todas las filas tienen `color` definido._'
      : [
          '| Fila | SKU Base | Nombre | Categoría | Nota |',
          '|------|----------|--------|-----------|------|',
          ...missingColorReport.map(
            (r) =>
              `| ${r.rowNumber} | \`${r.sku_base}\` | ${r.nombre} | ${r.categoria}${
                r.subcategoria ? ` > ${r.subcategoria}` : ''
              } | ${r.nota} |`
          ),
        ].join('\n'),
    '',
    '---',
    '',
    '## 5. `sku_base` Duplicado con Nombre Distinto',
    '',
    conflictingSkuBaseReport.length === 0
      ? '_No se detectaron conflictos de nombre dentro de un mismo `sku_base`._'
      : [
          '| SKU Base | Filas CSV | Nombres encontrados |',
          '|----------|-----------|---------------------|',
          ...conflictingSkuBaseReport.map(
            (c) => `| \`${c.sku_base}\` | ${c.rows.join(', ')} | ${c.nombres.join(' / ')} |`
          ),
        ].join('\n'),
    '',
    '---',
    '',
    '## 6. Notas en Filas Activas',
    '',
    notesReport.length === 0
      ? '_Sin notas adicionales._'
      : [
          '| Fila | SKU Base | Nombre | Color | Nota |',
          '|------|----------|--------|-------|------|',
          ...notesReport.map(
            (n) => `| ${n.rowNumber} | \`${n.sku_base}\` | ${n.nombre} | ${n.color} | ${n.nota} |`
          ),
        ].join('\n'),
    '',
  ];

  return lines.join('\n');
}

export async function syncCatalogToDatabase(prisma, parsed) {
  const parentCategoriesMap = new Map();
  const childCategoriesMap = new Map();

  for (const cat of parsed.categories) {
    if (!cat.parentId) {
      const savedParent = await prisma.category.upsert({
        where: { slug: cat.slug },
        update: { name: cat.name, order: cat.order },
        create: {
          name: cat.name,
          slug: cat.slug,
          parentId: null,
          order: cat.order,
        },
      });
      parentCategoriesMap.set(cat.slug, savedParent);
    }
  }

  for (const cat of parsed.categories) {
    if (cat.parentId) {
      const parentSlug = cat.parent?.slug;
      const dbParent = parentSlug ? parentCategoriesMap.get(parentSlug) : null;
      if (!dbParent) continue;

      const savedSub = await prisma.category.upsert({
        where: { slug: cat.slug },
        update: {
          name: cat.name,
          parentId: dbParent.id,
          order: cat.order,
        },
        create: {
          name: cat.name,
          slug: cat.slug,
          parentId: dbParent.id,
          order: cat.order,
        },
      });
      childCategoriesMap.set(cat.slug, savedSub);
    }
  }

  let importedProductsCount = 0;
  let importedVariantsCount = 0;

  for (const prod of parsed.products) {
    const targetSlug = prod.category?.slug;
    const dbCategory = targetSlug
      ? childCategoriesMap.get(targetSlug) || parentCategoriesMap.get(targetSlug) || null
      : null;

    const existingProduct = await prisma.product.findFirst({
      where: {
        OR: [{ sku: prod.sku }, { name: prod.name }],
      },
      include: { variants: true },
    });

    let savedProduct;
    if (existingProduct) {
      if (Number(existingProduct.price) !== Number(prod.price)) {
        await prisma.priceHistory
          .create({
            data: {
              productId: existingProduct.id,
              oldPrice: existingProduct.price,
              newPrice: prod.price,
              reason: 'CATALOG_IMPORT_PRICE_UPDATE',
              changedBy: 'IMPORT',
            },
          })
          .catch(() => {});
      }

      savedProduct = await prisma.product.update({
        where: { id: existingProduct.id },
        data: {
          name: prod.name,
          description: prod.description,
          sku: prod.sku,
          price: prod.price,
          wholesalePrice: prod.wholesalePrice ?? null,
          stock: prod.stock,
          brand: prod.brand || 'Paola Calzados',
          categoryId: dbCategory?.id || null,
          active: prod.active,
        },
      });
    } else {
      savedProduct = await prisma.product.create({
        data: {
          name: prod.name,
          description: prod.description,
          sku: prod.sku,
          price: prod.price,
          wholesalePrice: prod.wholesalePrice ?? null,
          stock: prod.stock,
          imageUrl: null,
          brand: prod.brand || 'Paola Calzados',
          categoryId: dbCategory?.id || null,
          active: prod.active,
        },
      });

      await prisma.priceHistory
        .create({
          data: {
            productId: savedProduct.id,
            oldPrice: prod.price,
            newPrice: prod.price,
            reason: 'CATALOG_IMPORT_INITIAL',
            changedBy: 'IMPORT',
          },
        })
        .catch(() => {});
    }
    importedProductsCount += 1;

    const existingVariants = existingProduct?.variants || [];
    const byCombo = new Map(
      existingVariants.map((ev) => [
        `${String(ev.color).trim().toLowerCase()}::${String(ev.size).trim().toLowerCase()}`,
        ev,
      ])
    );
    const bySku = new Map(existingVariants.map((ev) => [ev.sku, ev]));
    const activeStockSumVariants = [];

    for (const v of prod.variants) {
      const comboKey = `${String(v.color).trim().toLowerCase()}::${String(v.size).trim().toLowerCase()}`;
      const existingVar =
        byCombo.get(comboKey) ||
        bySku.get(v.sku) ||
        (await prisma.productVariant.findUnique({ where: { sku: v.sku } }));

      let savedVariant;
      if (existingVar) {
        if (Number(existingVar.price) !== Number(v.price)) {
          await prisma.priceHistory
            .create({
              data: {
                productId: savedProduct.id,
                variantId: existingVar.id,
                oldPrice: existingVar.price,
                newPrice: v.price,
                reason: 'CATALOG_IMPORT_VARIANT_PRICE_UPDATE',
                changedBy: 'IMPORT',
              },
            })
            .catch(() => {});
        }
        savedVariant = await prisma.productVariant.update({
          where: { id: existingVar.id },
          data: {
            productId: savedProduct.id,
            sku: v.sku,
            color: v.color,
            size: v.size,
            price: v.price,
            wholesalePrice: v.wholesalePrice ?? null,
            stock: v.stock,
            active: v.active,
          },
        });
      } else {
        savedVariant = await prisma.productVariant.create({
          data: {
            productId: savedProduct.id,
            sku: v.sku,
            color: v.color,
            size: v.size,
            price: v.price,
            wholesalePrice: v.wholesalePrice ?? null,
            stock: v.stock,
            active: v.active,
          },
        });
        await prisma.priceHistory
          .create({
            data: {
              productId: savedProduct.id,
              variantId: savedVariant.id,
              oldPrice: v.price,
              newPrice: v.price,
              reason: 'CATALOG_IMPORT_VARIANT_INITIAL',
              changedBy: 'IMPORT',
            },
          })
          .catch(() => {});
      }

      if (savedVariant.active !== false) {
        activeStockSumVariants.push(Number(savedVariant.stock || 0));
      }
      importedVariantsCount += 1;
    }

    if (prod.variants.length > 0) {
      const derivedStock = activeStockSumVariants.reduce((sum, s) => sum + Math.max(0, s), 0);
      await prisma.product.update({
        where: { id: savedProduct.id },
        data: { stock: derivedStock },
      });
    }
  }

  return { importedProductsCount, importedVariantsCount };
}

export async function runImport(customCsvPath = null) {
  await import('dotenv/config').catch(() => {});
  const rootDir = path.resolve(__dirname, '../..');
  const csvCandidates = customCsvPath
    ? [path.resolve(customCsvPath)]
    : [
        path.join(rootDir, 'catalogo_paola.csv'),
        path.resolve(__dirname, '../prisma/catalogo_paola.csv'),
      ];
  const csvPath = csvCandidates.find((p) => fs.existsSync(p));

  if (!csvPath) {
    throw new Error('No se encontró el archivo catalogo_paola.csv');
  }

  const rawCSV = fs.readFileSync(csvPath, 'utf-8');
  const rows = parseCSV(rawCSV);
  const parsed = processCatalogRows(rows, {
    autoPrefix: 'PAO',
    brand: 'Paola Calzados',
    defaultProductStock: 0,
  });

  const snapshotPriceHistory = [];
  const nowIso = new Date().toISOString();
  for (const prod of parsed.products) {
    snapshotPriceHistory.push({
      id: `ph_${prod.id}_base`,
      productId: prod.id,
      variantId: null,
      oldPrice: prod.price,
      newPrice: prod.price,
      changedAt: nowIso,
      changedBy: 'CATALOG_SNAPSHOT',
      reason: 'CATALOG_SNAPSHOT_INITIAL',
    });
    for (const v of prod.variants || []) {
      snapshotPriceHistory.push({
        id: `ph_${v.id}`,
        productId: prod.id,
        variantId: v.id,
        oldPrice: v.price,
        newPrice: v.price,
        changedAt: nowIso,
        changedBy: 'CATALOG_SNAPSHOT',
        reason: 'CATALOG_SNAPSHOT_VARIANT_INITIAL',
      });
    }
  }

  const snapshotPath = path.resolve(__dirname, '../prisma/catalog-snapshot.json');
  fs.writeFileSync(
    snapshotPath,
    JSON.stringify(
      {
        categories: parsed.categories,
        products: parsed.products,
        priceHistory: snapshotPriceHistory,
      },
      null,
      2
    ),
    'utf-8'
  );

  const revisarPath = path.join(rootDir, 'REVISAR.md');
  fs.writeFileSync(
    revisarPath,
    buildRevisarMarkdown(path.basename(csvPath), parsed),
    'utf-8'
  );
  console.log(`✔ Archivo REVISAR.md generado en: ${revisarPath}`);

  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  try {
    await prisma.$connect();
    const res = await syncCatalogToDatabase(prisma, parsed);
    console.log(
      `✔ Catálogo importado en base de datos: ${res.importedProductsCount} modelos y ${res.importedVariantsCount} variantes.`
    );
  } catch (dbErr) {
    console.warn(
      `⚠ Nota: REVISAR.md y el snapshot de catálogo fueron generados correctamente. No se pudo conectar a PostgreSQL local (${dbErr.message.split('\n')[0]}). Cuando la base PostgreSQL esté activa, volvé a correr "npm run import:catalog".`
    );
  } finally {
    await prisma.$disconnect();
  }
}

const isMain =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMain) {
  runImport().catch((err) => {
    console.error('Error en import:catalog:', err);
    process.exit(1);
  });
}
