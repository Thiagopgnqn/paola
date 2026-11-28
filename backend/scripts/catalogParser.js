export const slugify = (text = '') =>
  text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseCSV(content) {
  const cleanContent = String(content || '').replace(/^\uFEFF/, '');
  const lines = cleanContent
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];
  const headers = parseCSVLine(lines[0]);

  return lines.slice(1).map((line, index) => {
    const values = parseCSVLine(line);
    const row = { _rowNumber: index + 2 };
    headers.forEach((header, idx) => {
      row[header] = values[idx] !== undefined ? values[idx] : '';
    });
    return row;
  });
}

export function buildVariantSku(skuBase, color, size) {
  const base = String(skuBase || '').trim();
  const colorSlug = slugify(color || 'unico');
  const sizeSlug = slugify(String(size || 'unico'));
  return `${base}-${colorSlug}-${sizeSlug}`;
}

export function parseTallesSpec(tallesRaw, stockPorTalleRaw = '') {
  const stockStr = String(stockPorTalleRaw ?? '').trim();
  let defaultStock = 0;

  if (stockStr !== '') {
    if (!/^\d+$/.test(stockStr)) {
      return {
        valid: false,
        error: `stock_por_talle inválido ("${stockStr}")`,
        items: [],
      };
    }
    defaultStock = Number(stockStr);
  }

  const raw = String(tallesRaw || '').trim();
  if (!raw) {
    return {
      valid: false,
      error: 'Columna talles vacía',
      items: [],
    };
  }

  // Formato 1: rango simple "35-40" (sin comas ni dos puntos)
  const rangeMatch = raw.match(/^(\d{1,2})\s*-\s*(\d{1,2})$/);
  if (rangeMatch) {
    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 15 || end > 55 || start > end) {
      return {
        valid: false,
        error: `Rango de talles inválido ("${raw}")`,
        items: [],
      };
    }
    const items = [];
    for (let s = start; s <= end; s += 1) {
      items.push({ size: String(s), stock: defaultStock });
    }
    return { valid: true, error: null, items };
  }

  // Formato 2 y 3: lista "35,36,38" o con stock "35:3,36:5,37:2"
  const tokens = raw.split(',').map((t) => t.trim()).filter(Boolean);
  if (tokens.length === 0) {
    return {
      valid: false,
      error: `Lista de talles vacía ("${raw}")`,
      items: [],
    };
  }

  const bySizeMap = new Map();
  for (const token of tokens) {
    if (token.includes(':')) {
      const parts = token.split(':').map((p) => p.trim());
      if (parts.length !== 2 || !/^\d{1,2}(\.\d)?$/.test(parts[0]) || !/^\d+$/.test(parts[1])) {
        return {
          valid: false,
          error: `Token talle:stock inválido ("${token}")`,
          items: [],
        };
      }
      const sizeNum = Number(parts[0]);
      if (sizeNum < 15 || sizeNum > 55) {
        return {
          valid: false,
          error: `Talle fuera de rango ("${parts[0]}")`,
          items: [],
        };
      }
      bySizeMap.set(parts[0], Number(parts[1]));
    } else {
      if (!/^\d{1,2}(\.\d)?$/.test(token)) {
        return {
          valid: false,
          error: `Talle inválido ("${token}")`,
          items: [],
        };
      }
      const sizeNum = Number(token);
      if (sizeNum < 15 || sizeNum > 55) {
        return {
          valid: false,
          error: `Talle fuera de rango ("${token}")`,
          items: [],
        };
      }
      bySizeMap.set(token, defaultStock);
    }
  }

  const items = Array.from(bySizeMap.entries()).map(([size, stock]) => ({ size, stock }));
  return { valid: true, error: null, items };
}

export function processCatalogRows(rows = [], options = {}) {
  const autoPrefix = options.autoPrefix || 'PAO';
  const defaultProductBrand = options.brand || 'Paola Calzados';
  const defaultProductStockIfNoVariants = options.defaultProductStock ?? 0;

  let autoSkuCounter = 1;
  const reviewRowsReport = [];
  const missingPriceReport = [];
  const invalidTallesReport = [];
  const missingColorReport = [];
  const conflictingSkuBaseReport = [];
  const generatedSkusReport = [];
  const notesReport = [];

  // Paso A: normalizar filas y detectar errores por fila
  const normalizedRows = rows.map((row) => {
    let skuBase = String(row.sku_base || '').trim();
    if (!skuBase) {
      skuBase = `${autoPrefix}-${String(autoSkuCounter++).padStart(4, '0')}`;
      generatedSkusReport.push({
        rowNumber: row._rowNumber,
        nombre: row.nombre || '(Sin nombre)',
        categoria: row.categoria || '',
        subcategoria: row.subcategoria || '',
        generatedSku: skuBase,
        nota: row.nota || 'Sin sku_base en el CSV',
      });
    }

    const color = String(row.color || '').trim();
    const rawEstado = String(row.estado || '').trim().toLowerCase();
    const isRevisar = rawEstado === 'revisar';

    const rawRetail = String(row.precio_minorista_ars || '').trim();
    const retailPrice = rawRetail !== '' ? Number(rawRetail) : NaN;
    const hasValidRetail = Number.isFinite(retailPrice) && retailPrice > 0;

    const rawWholesale = String(row.precio_mayorista_ars || '').trim();
    const wholesaleNum = rawWholesale !== '' ? Number(rawWholesale) : NaN;
    const wholesalePrice = Number.isFinite(wholesaleNum) && wholesaleNum > 0 ? wholesaleNum : null;

    const tallesResult = parseTallesSpec(row.talles, row.stock_por_talle);

    if (!color) {
      missingColorReport.push({
        rowNumber: row._rowNumber,
        sku_base: skuBase,
        nombre: row.nombre || '',
        categoria: row.categoria || '',
        subcategoria: row.subcategoria || '',
        nota: row.nota || 'Color vacío en la fila',
      });
    }

    if (!tallesResult.valid) {
      invalidTallesReport.push({
        rowNumber: row._rowNumber,
        sku_base: skuBase,
        nombre: row.nombre || '',
        color: color || '(vacío)',
        talles: row.talles || '',
        stock_por_talle: row.stock_por_talle || '',
        error: tallesResult.error,
        nota: row.nota || '',
      });
    }

    if (!hasValidRetail) {
      missingPriceReport.push({
        rowNumber: row._rowNumber,
        sku_base: skuBase,
        nombre: row.nombre || '',
        categoria: row.categoria || '',
        subcategoria: row.subcategoria || '',
        color: color || '(vacío)',
        estado: row.estado || '',
        nota: row.nota || 'precio_minorista_ars vacío o inválido',
      });
    }

    if (isRevisar) {
      reviewRowsReport.push({
        rowNumber: row._rowNumber,
        sku_base: skuBase,
        nombre: row.nombre || '',
        categoria: row.categoria || '',
        subcategoria: row.subcategoria || '',
        color: color || '(vacío)',
        precio_minorista_ars: hasValidRetail ? `$${retailPrice.toLocaleString('es-AR')}` : 'SIN PRECIO',
        estado: row.estado,
        nota: row.nota || 'Marcado como revisar',
      });
    }

    if (row.nota && !isRevisar && hasValidRetail && color && tallesResult.valid) {
      notesReport.push({
        rowNumber: row._rowNumber,
        sku_base: skuBase,
        nombre: row.nombre || '',
        color,
        nota: row.nota,
      });
    }

    const rowValidForActive = Boolean(color && tallesResult.valid && hasValidRetail && !isRevisar);
    const canBuildVariants = Boolean(color && tallesResult.valid);

    return {
      ...row,
      resolvedSkuBase: skuBase,
      resolvedColor: color,
      retailPrice: hasValidRetail ? retailPrice : 0,
      hasValidRetail,
      wholesalePrice,
      tallesResult,
      isRevisar,
      rowValidForActive,
      canBuildVariants,
    };
  });

  // Paso B: construir árbol de categorías padre / hija
  const categories = [];
  const parentByKey = new Map();
  const childByKey = new Map();
  let parentOrder = 1;
  let childOrder = 1;

  for (const row of normalizedRows) {
    const catName = String(row.categoria || '').trim() || 'General';
    const subName = String(row.subcategoria || '').trim();
    const catKey = catName.toLowerCase();

    let parentCat = parentByKey.get(catKey);
    if (!parentCat) {
      const parentSlug = slugify(catName);
      parentCat = {
        id: `cat_${parentSlug}`,
        name: catName,
        slug: parentSlug,
        parentId: null,
        order: parentOrder++,
        children: [],
      };
      parentByKey.set(catKey, parentCat);
      categories.push(parentCat);
    }

    if (subName) {
      const subKey = `${catKey}::${subName.toLowerCase()}`;
      if (!childByKey.has(subKey)) {
        const subSlug = `${parentCat.slug}-${slugify(subName)}`;
        const subCat = {
          id: `sub_${subSlug}`,
          name: subName,
          slug: subSlug,
          parentId: parentCat.id,
          order: childOrder++,
          parent: {
            id: parentCat.id,
            name: parentCat.name,
            slug: parentCat.slug,
          },
          children: [],
        };
        childByKey.set(subKey, subCat);
        parentCat.children.push({
          id: subCat.id,
          name: subCat.name,
          slug: subCat.slug,
          parentId: parentCat.id,
          order: subCat.order,
          parent: {
            id: parentCat.id,
            name: parentCat.name,
            slug: parentCat.slug,
          },
          children: [],
        });
        categories.push(subCat);
      }
    }
  }

  // Paso C: agrupar filas por sku_base y expandir variantes color x talle
  const groupsMap = new Map();
  for (const row of normalizedRows) {
    const key = row.resolvedSkuBase.toLowerCase();
    if (!groupsMap.has(key)) {
      groupsMap.set(key, []);
    }
    groupsMap.get(key).push(row);
  }

  const products = [];
  let prodIdx = 1;
  let varIdx = 1;

  for (const [, groupRows] of groupsMap.entries()) {
    const skuBase = groupRows[0].resolvedSkuBase;

    const nonEmptyNames = Array.from(
      new Set(groupRows.map((r) => String(r.nombre || '').trim()).filter(Boolean))
    );
    if (nonEmptyNames.length > 1) {
      conflictingSkuBaseReport.push({
        sku_base: skuBase,
        nombres: nonEmptyNames,
        rows: groupRows.map((r) => r._rowNumber),
      });
    }

    const productName = nonEmptyNames[0] || `Modelo ${skuBase}`;
    const productDescription =
      groupRows.map((r) => String(r.descripcion || '').trim()).find(Boolean) || '';

    const firstCatRow =
      groupRows.find((r) => String(r.categoria || '').trim()) || groupRows[0];
    const catKey = (String(firstCatRow.categoria || '').trim() || 'General').toLowerCase();
    const subName = String(firstCatRow.subcategoria || '').trim().toLowerCase();
    const parentCat = parentByKey.get(catKey);
    const targetCategory = subName ? childByKey.get(`${catKey}::${subName}`) || parentCat : parentCat;

    const productId = `prod_${String(prodIdx).padStart(4, '0')}_${slugify(skuBase)}`;
    const variantsMap = new Map(); // Evita duplicados (color, size) dentro del mismo sku_base
    const usedVariantSkus = new Set();

    for (const r of groupRows) {
      if (!r.canBuildVariants) continue;
      for (const item of r.tallesResult.items) {
        const comboKey = `${r.resolvedColor.toLowerCase()}::${item.size.toLowerCase()}`;
        let variantSku = buildVariantSku(skuBase, r.resolvedColor, item.size);
        if (usedVariantSkus.has(variantSku.toLowerCase()) && !variantsMap.has(comboKey)) {
          let suffix = 2;
          while (usedVariantSkus.has(`${variantSku}-${suffix}`.toLowerCase())) {
            suffix += 1;
          }
          variantSku = `${variantSku}-${suffix}`;
        }
        usedVariantSkus.add(variantSku.toLowerCase());

        variantsMap.set(comboKey, {
          id: variantsMap.has(comboKey)
            ? variantsMap.get(comboKey).id
            : `var_${String(varIdx++).padStart(4, '0')}`,
          productId,
          sku: variantSku,
          color: r.resolvedColor,
          size: item.size,
          price: r.retailPrice,
          wholesalePrice: r.wholesalePrice,
          stock: item.stock,
          active: r.rowValidForActive,
        });
      }
    }

    const variants = Array.from(variantsMap.values());
    const validRetailPrices = variants
      .filter((v) => Number(v.price) > 0)
      .map((v) => Number(v.price));
    const fallbackRetailPrices = groupRows
      .filter((r) => r.hasValidRetail)
      .map((r) => r.retailPrice);
    const priceCandidates = validRetailPrices.length > 0 ? validRetailPrices : fallbackRetailPrices;
    const basePrice = priceCandidates.length > 0 ? Math.min(...priceCandidates) : 0;

    const wholesaleCandidates = variants
      .filter((v) => Number(v.wholesalePrice) > 0)
      .map((v) => Number(v.wholesalePrice));
    const productWholesalePrice =
      wholesaleCandidates.length > 0 ? Math.min(...wholesaleCandidates) : null;

    const activeVariants = variants.filter((v) => v.active !== false);
    const derivedStock =
      variants.length > 0
        ? activeVariants.reduce((sum, v) => sum + Math.max(0, Number(v.stock || 0)), 0)
        : defaultProductStockIfNoVariants;

    const hasActiveRow = groupRows.some((r) => r.rowValidForActive);
    const productActive = variants.length > 0 ? activeVariants.length > 0 : hasActiveRow;

    products.push({
      id: productId,
      name: productName,
      description: productDescription,
      sku: skuBase,
      price: basePrice,
      wholesalePrice: productWholesalePrice,
      transferPrice: basePrice > 0 ? Math.round(basePrice * 0.9) : null,
      stock: derivedStock,
      imageUrl: null,
      badge: null,
      brand: defaultProductBrand,
      categoryId: targetCategory?.id || null,
      active: productActive,
      soldCount: 0,
      createdAt: new Date(Date.now() - prodIdx * 3600 * 1000).toISOString(),
      updatedAt: new Date().toISOString(),
      category: targetCategory
        ? {
            id: targetCategory.id,
            name: targetCategory.name,
            slug: targetCategory.slug,
            parentId: targetCategory.parentId,
            parent: targetCategory.parent || null,
          }
        : null,
      variants,
    });

    prodIdx += 1;
  }

  return {
    categories,
    products,
    stats: {
      totalRows: normalizedRows.length,
      totalProducts: products.length,
      totalVariants: products.reduce((sum, p) => sum + p.variants.length, 0),
    },
    reports: {
      reviewRowsReport,
      missingPriceReport,
      invalidTallesReport,
      missingColorReport,
      conflictingSkuBaseReport,
      generatedSkusReport,
      notesReport,
    },
  };
}
