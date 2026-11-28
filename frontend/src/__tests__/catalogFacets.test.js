import { describe, it, expect } from 'vitest';
import { computeContextualFacets } from '../utils/catalogFacets';
import { isProductNew } from '../utils/productBadges';
import demoSeedData from '../api/demo/demo-data.json';
import { demoAxiosAdapter } from '../api/demo/demoAdapter';

describe('0.1 Facetas contextuales del catálogo', () => {
  it('en categoría Mujer excluye talles infantiles 25-28 y muestra solo talles con stock en Mujer', async () => {
    const res = await demoAxiosAdapter({
      method: 'get',
      url: '/products/filters?category=mujer',
    });
    const sizeValues = res.data.sizes.map((s) => s.value);

    expect(sizeValues.length).toBeGreaterThan(0);
    expect(sizeValues).not.toContain('25');
    expect(sizeValues).not.toContain('26');
    expect(sizeValues).not.toContain('27');
    expect(sizeValues).not.toContain('28');
    expect(sizeValues).toContain('37');
  });

  it('al combinar Mujer + color Negro calcula talles solo de variantes Negro con stock > 0', () => {
    const res = computeContextualFacets(demoSeedData.products, demoSeedData.categories, {
      category: 'mujer',
      color: 'Negro',
    });

    const sizeValues = res.sizes.map((s) => s.value);
    expect(sizeValues.length).toBeGreaterThan(0);
    expect(sizeValues).not.toContain('25');
    res.sizes.forEach((s) => {
      expect(s.count).toBeGreaterThan(0);
    });
  });

  it('al combinar Mujer + talle 37 devuelve solo colores disponibles en talle 37 dentro de Mujer', () => {
    const res = computeContextualFacets(demoSeedData.products, demoSeedData.categories, {
      category: 'mujer',
      size: '37',
    });

    expect(res.colors.length).toBeGreaterThan(0);
    res.colors.forEach((c) => {
      expect(c.count).toBeGreaterThan(0);
    });
  });

  it('oculta subcategorías sin resultados para el filtro activo', () => {
    const res = computeContextualFacets(demoSeedData.products, demoSeedData.categories, {
      category: 'mujer',
      search: 'Sandalia',
    });

    const mujerCat = res.categories.find((c) => c.slug === 'mujer');
    expect(mujerCat).toBeTruthy();
    expect(mujerCat.children.every((sub) => sub.count > 0)).toBe(true);
  });

  it('respecta onlyOffers=true en /products/filters', async () => {
    const allMujer = await demoAxiosAdapter({
      method: 'get',
      url: '/products/filters?category=mujer',
    });
    const offersMujer = await demoAxiosAdapter({
      method: 'get',
      url: '/products/filters?category=mujer&onlyOffers=true',
    });

    expect(offersMujer.data.colors.length).toBeLessThanOrEqual(allMujer.data.colors.length);
  });
});

describe('0.2 Etiqueta "Nuevo" basada en createdAt (demo-data.json)', () => {
  it('solo ~6 productos del catálogo demo son considerados nuevos (últimos 30 días)', () => {
    const now = Date.now();
    const newProducts = demoSeedData.products.filter((p) => isProductNew(p, 30, now));
    expect(newProducts.length).toBe(6);
  });

  it('devuelve false si el producto tiene más de 30 días o no tiene createdAt', () => {
    const now = Date.now();
    const oldDate = new Date(now - 45 * 24 * 60 * 60 * 1000).toISOString();
    expect(isProductNew({ createdAt: oldDate, badge: 'Nuevo' }, 30, now)).toBe(false);
    expect(isProductNew({ badge: 'Nuevo' }, 30, now)).toBe(false);
  });
});
