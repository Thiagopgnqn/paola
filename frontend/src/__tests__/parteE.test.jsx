// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  hasManifestProductPhoto,
  prioritizeProductsWithPhotos,
  getCategoryTileImage,
} from '../utils/productImages';
import ProductsPage from '../pages/admin/ProductsPage';
import client from '../api/client';
import { demoAxiosAdapter } from '../api/demo/demoAdapter';
import demoSeedData from '../api/demo/demo-data.json';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('Parte E — Prioridad de fotos, mosaicos de categorías y aviso en /admin/productos', () => {
  it('prioriza productos con foto en images-manifest.json manteniendo orden relativo', () => {
    const manifest = {
      'HOM01-negro': { main: '/images/products/HOM01-negro.webp', thumb: '/images/products/HOM01-negro-thumb.webp' },
      'MUJ01-negro': { main: '/images/products/MUJ01-negro.webp', thumb: '/images/products/MUJ01-negro-thumb.webp' },
    };

    const items = [
      { id: '1', sku: 'MUJ04', variants: [{ color: 'Rojo', active: true }] },
      { id: '2', sku: 'MUJ01', variants: [{ color: 'Negro', active: true }] },
      { id: '3', sku: 'HOM02', variants: [{ color: 'Azul', active: true }] },
      { id: '4', sku: 'HOM01', variants: [{ color: 'Negro', active: true }] },
    ];

    expect(hasManifestProductPhoto(items[0], manifest)).toBe(false);
    expect(hasManifestProductPhoto(items[1], manifest)).toBe(true);

    const sorted = prioritizeProductsWithPhotos(items, {
      enabled: true,
      manifestOverride: manifest,
    });
    expect(sorted.map((p) => p.id)).toEqual(['2', '4', '1', '3']);

    const untouched = prioritizeProductsWithPhotos(items, {
      enabled: false,
      manifestOverride: manifest,
    });
    expect(untouched.map((p) => p.id)).toEqual(['1', '2', '3', '4']);
  });

  it('elige foto de producto destacado o más vendido para el mosaico de categoría', () => {
    const sampleProducts = demoSeedData.products;
    const mujerUrl = getCategoryTileImage('mujer', sampleProducts);
    const hombreUrl = getCategoryTileImage('hombre', sampleProducts);
    const ninasUrl = getCategoryTileImage('ninas', sampleProducts);
    const ninosRealUrl = getCategoryTileImage('ninos', sampleProducts);

    expect(mujerUrl).toMatch(/^\/images\/products\//);
    expect(hombreUrl).toMatch(/^\/images\/products\//);
    expect(ninasUrl).toMatch(/^\/images\/products\//);
    // NIN01 solo tiene variante Negro en catalogo_demo.csv y el manifiesto actual tiene NIN01-azul
    expect(ninosRealUrl).toBeNull();

    // Si la categoría sí tiene un producto con foto coincidente, prioriza destacado o más vendido
    const ninosWithOverride = getCategoryTileImage('ninos', sampleProducts, {
      'NIN01-negro': { main: '/images/products/NIN01-negro.webp', thumb: '/images/products/NIN01-negro-thumb.webp' },
    });
    expect(ninosWithOverride).toBe('/images/products/NIN01-negro.webp');

    // Si no hay fotos para esa categoría, devuelve null para conservar ícono
    expect(getCategoryTileImage('otra-inexistente', sampleProducts)).toBeNull();
  });

  describe('Aviso descartable de guía de talles en ProductsPage', () => {
    let container = null;
    let root = null;

    beforeEach(() => {
      sessionStorage.clear();
      container = document.createElement('div');
      document.body.appendChild(container);
      root = createRoot(container);
      vi.spyOn(client, 'get').mockImplementation((url) => demoAxiosAdapter({ method: 'get', url }));
    });

    afterEach(() => {
      vi.restoreAllMocks();
      if (root) {
        act(() => {
          root.unmount();
        });
      }
      if (container && container.parentNode) {
        container.parentNode.removeChild(container);
      }
      container = null;
      root = null;
    });

    it('muestra aviso compacto con link "Ver detalle" y recuerda el cierre en sessionStorage', async () => {
      await act(async () => {
        root.render(
          <MemoryRouter>
            <ProductsPage />
          </MemoryRouter>
        );
      });

      expect(container.textContent).toContain('Guía de talles pendiente de confirmación.');
      const detailLink = Array.from(container.querySelectorAll('a')).find((a) =>
        a.textContent.includes('Ver detalle')
      );
      expect(detailLink).toBeTruthy();
      expect(detailLink.getAttribute('href')).toBe('/admin/configuracion');

      const closeBtn = container.querySelector('button[aria-label="Cerrar aviso de guía de talles"]');
      expect(closeBtn).toBeTruthy();

      await act(async () => {
        closeBtn.click();
      });

      expect(container.textContent).not.toContain('Guía de talles pendiente de confirmación.');
      expect(sessionStorage.getItem('paola_dismissed_size_guide_notice')).toBe('1');

      // Al volver a montar dentro de la misma sesión, el aviso permanece oculto
      await act(async () => {
        root.unmount();
        root = createRoot(container);
        root.render(
          <MemoryRouter>
            <ProductsPage />
          </MemoryRouter>
        );
      });

      expect(container.textContent).not.toContain('Guía de talles pendiente de confirmación.');
    });
  });
});
