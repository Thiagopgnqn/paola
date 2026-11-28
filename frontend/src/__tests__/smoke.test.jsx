// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import App from '../App';
import SizeGuidePage from '../pages/SizeGuidePage';
import ProductPage from '../pages/ProductPage';
import ProductCard from '../components/catalog/ProductCard';
import ProductForm from '../components/admin/ProductForm';
import HomePage from '../pages/HomePage';
import Footer from '../components/layout/Footer';
import LegalPage from '../pages/LegalPage';
import SettingsPage from '../pages/admin/SettingsPage';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import client from '../api/client';
import { demoAxiosAdapter } from '../api/demo/demoAdapter';
import demoSeedData from '../api/demo/demo-data.json';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('App smoke test - verifies all routes and components render without ReferenceError', () => {
  let container = null;
  let root = null;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    // Mock matchMedia
    window.matchMedia = window.matchMedia || function () {
      return {
        matches: false,
        addListener: function () {},
        removeListener: function () {},
        addEventListener: function () {},
        removeEventListener: function () {},
        dispatchEvent: function () {},
      };
    };
    // Mock scrollTo
    window.scrollTo = function () {};
  });

  afterEach(() => {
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

  const routesToTest = [
    '/',
    '/catalogo',
    '/ofertas',
    '/campanas/nueva-temporada',
    '/carrito',
    '/checkout',
    '/guia-de-talles',
    '/legal',
    '/login',
    '/registro',
    '/admin',
    '/admin/productos',
    '/admin/categorias',
    '/admin/pedidos',
    '/admin/campanas',
    '/admin/cupones',
    '/admin/colecciones',
    '/admin/portada',
    '/admin/marketing',
    '/admin/usuarios',
    '/admin/configuracion'
  ];

  routesToTest.forEach((route) => {
    it(`renders route "${route}" without ReferenceError or throwing`, async () => {
      window.history.pushState({}, 'Test Route', route);
      await act(async () => {
        root.render(<App />);
      });
      expect(container.innerHTML).not.toBe('');
    });
  });
});

describe('Phase 2 UI interactions (ProductPage, SizeGuidePage, ProductCard, ProductForm)', () => {
  let container = null;
  let root = null;

  beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    window.scrollTo = function () {};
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

  it('SizeGuidePage hides equivalence tables and omits bracketed placeholders in public UI', async () => {
    await act(async () => {
      root.render(
        <MemoryRouter>
          <SizeGuidePage />
        </MemoryRouter>
      );
    });

    expect(container.textContent).toContain('Cómo medir tu pie en casa');
    expect(container.textContent).toContain('Tabla oficial de medidas en preparación');
    expect(container.textContent).not.toContain('[MEDIDAS A CONFIRMAR CON PAOLA]');
    expect(container.querySelectorAll('table').length).toBe(0);
  });

  it('ProductCard renders clean minimal layout with single link, price tabular-nums and +1 swatch overflow for MUJ01', async () => {
    const muj01 = demoSeedData.products.find((p) => p.sku === 'MUJ01');
    vi.spyOn(client, 'get').mockImplementation((url) => demoAxiosAdapter({ method: 'get', url }));

    await act(async () => {
      root.render(
        <MemoryRouter>
          <CartProvider>
            <ProductCard product={muj01} />
          </CartProvider>
        </MemoryRouter>
      );
    });

    const links = container.querySelectorAll('a');
    expect(links.length).toBe(1);
    expect(links[0].getAttribute('href')).toBe(`/producto/${muj01.id}`);
    expect(container.textContent).toContain(muj01.name);
    expect(container.textContent).toContain('+1');
    expect(container.textContent).not.toContain('Ver opciones');
    expect(container.textContent).not.toContain('con transferencia');
  });

  it('Public HomePage, Footer and LegalPage hide bracketed placeholders', async () => {
    vi.spyOn(client, 'get').mockImplementation((url) => demoAxiosAdapter({ method: 'get', url }));

    await act(async () => {
      root.render(
        <MemoryRouter>
          <AuthProvider>
            <CartProvider>
              <HomePage />
              <LegalPage />
              <Footer />
            </CartProvider>
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(container.textContent).not.toMatch(/\[(ZONA DE ENVÍO|HORARIOS|DIRECCIÓN DEL LOCAL|WHATSAPP|EMAIL|RAZÓN SOCIAL)/);
    expect(container.textContent).toContain('Lo nuevo');
    expect(container.textContent).toContain('¿Comprás por mayor?');
    expect(container.textContent).toContain('Cómo comprar');
  });

  it('Admin SettingsPage displays Datos pendientes de completar checklist', async () => {
    vi.spyOn(client, 'get').mockImplementation((url) => demoAxiosAdapter({ method: 'get', url }));

    await act(async () => {
      root.render(
        <MemoryRouter>
          <SettingsPage />
        </MemoryRouter>
      );
    });

    expect(container.textContent).toContain('Datos pendientes de completar');
    expect(container.textContent).not.toContain('[ZONA DE ENVÍO]');
    expect(container.textContent).not.toContain('[DIRECCIÓN DEL LOCAL]');
    expect(container.textContent).toContain('Línea de WhatsApp que recibe los pedidos');
    expect(container.textContent).toContain('Condiciones mayoristas (descuento, mínimo, combinaciones)');
    expect(container.textContent).toContain('Valor de ejemplo — confirmar con Paola');
    expect(container.textContent).toContain('Valor de ejemplo ($4.500)');
  });

  it('ProductForm renders retail/wholesale fields and generates Color x Talle grid', async () => {
    vi.spyOn(client, 'get').mockImplementation((url) => demoAxiosAdapter({ method: 'get', url }));

    await act(async () => {
      root.render(
        <MemoryRouter>
          <ProductForm categories={demoSeedData.categories} onSubmit={() => {}} loading={false} />
        </MemoryRouter>
      );
    });

    expect(container.textContent).toContain('Precio Minorista ($)');
    expect(container.textContent).toContain('Precio Mayorista ($)');

    const genBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Generar variantes')
    );
    expect(genBtn).toBeTruthy();

    await act(async () => {
      genBtn.click();
    });

    const gridRegion = container.querySelector('[role="region"][tabindex="0"]');
    expect(gridRegion).toBeTruthy();
    expect(gridRegion.querySelector('table')).toBeTruthy();

    const stockInput = container.querySelector('input[name="stock"]');
    expect(stockInput).toBeTruthy();
    expect(stockInput.disabled).toBe(true);
    expect(stockInput.value).toBe('30');

    const imgTargetGroup = container.querySelector(
      '[role="radiogroup"][aria-label="Seleccionar color para asociar la foto"]'
    );
    expect(imgTargetGroup).toBeTruthy();
    expect(imgTargetGroup.textContent).toContain('Negro');
  });

  it('ProductPage enforces Color + Talle selection, out-of-stock Blanco state and low-stock-only indicator', async () => {
    const muj01 = demoSeedData.products.find((p) => p.sku === 'MUJ01');
    vi.spyOn(client, 'get').mockImplementation((url) => demoAxiosAdapter({ method: 'get', url }));

    await act(async () => {
      root.render(
        <MemoryRouter initialEntries={[`/producto/${muj01.id}`]}>
          <CartProvider>
            <Routes>
              <Route path="/producto/:id" element={<ProductPage />} />
            </Routes>
          </CartProvider>
        </MemoryRouter>
      );
    });

    const getAddBtn = () =>
      Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Sumar al carrito')
      );

    // No deshabilitar sin explicación: al tocar sin talle muestra error inline "Elegí un talle"
    expect(getAddBtn()?.disabled).toBe(false);
    await act(async () => {
      getAddBtn().click();
    });
    expect(container.textContent).toContain('Elegí un talle');

    // Elegir color Blanco (stock 0 en todos los talles)
    const blancoBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Blanco')
    );
    expect(blancoBtn).toBeTruthy();
    await act(async () => {
      blancoBtn.click();
    });

    expect(container.textContent).toContain('Sin stock en este color');
    const sizeBtnsBlanco = Array.from(container.querySelectorAll('[aria-label^="Talle "]'));
    expect(sizeBtnsBlanco.length).toBe(6);
    sizeBtnsBlanco.forEach((btn) => {
      expect(btn.disabled).toBe(true);
      expect(btn.className).toContain('line-through');
    });

    // Elegir color Negro y probar talle 40 (stock = 1) vs talle 36 (stock = 4)
    const negroBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Negro')
    );
    await act(async () => {
      negroBtn.click();
    });

    const size40Btn = container.querySelector('button[aria-label="Talle 40"]');
    expect(size40Btn).toBeTruthy();
    await act(async () => {
      size40Btn.click();
    });

    expect(container.textContent).toContain('Queda 1 par');
    expect(getAddBtn()?.disabled).toBe(false);

    const size36Btn = container.querySelector('button[aria-label="Talle 36"]');
    await act(async () => {
      size36Btn.click();
    });

    expect(container.textContent).toContain('Disponible');
    expect(container.textContent).not.toContain('4 pares');
    expect(container.textContent).not.toContain('4 un.');
  });
});
