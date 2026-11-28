// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import themeConfig, {
  formatArgentinePhone,
  buildWhatsAppUrl,
  buildWhatsAppLineUrl,
} from '../config/theme';
import { getPendingPlaceholdersReport } from '../utils/placeholders';
import FilterSidebar from '../components/catalog/FilterSidebar';
import Footer from '../components/layout/Footer';
import CheckoutForm from '../components/checkout/CheckoutForm';
import AnnouncementBar, { DEFAULT_ANNOUNCEMENT } from '../components/layout/AnnouncementBar';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import client from '../api/client';
import { demoAxiosAdapter } from '../api/demo/demoAdapter';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('Parte F — Filtros con scroll propio, Hero/Barra y datos reales de Formosa', () => {
  let container = null;
  let root = null;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    window.matchMedia =
      window.matchMedia ||
      function () {
        return {
          matches: false,
          addListener: function () {},
          removeListener: function () {},
          addEventListener: function () {},
          removeEventListener: function () {},
          dispatchEvent: function () {
            return false;
          },
        };
      };
    sessionStorage.clear();
    localStorage.clear();
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  it('centraliza los datos reales de Formosa, líneas de WhatsApp, wholesale y heroFocus en theme.js', () => {
    expect(themeConfig.store.city).toBe('Formosa');
    expect(themeConfig.store.province).toBe('Formosa');
    expect(themeConfig.store.address).toContain('Barrio Los Inmigrantes');
    expect(themeConfig.store.sourceNote).toContain('confirmar con Paola');
    expect(themeConfig.store.wholesale.minPairs).toBe(6);
    expect(themeConfig.store.wholesale.text).toBe(
      'Mayorista a partir de 6 pares, surtidos o iguales'
    );
    expect(themeConfig.store.whatsappLines).toHaveLength(3);
    expect(formatArgentinePhone('5493704968908')).toBe('+54 9 370 496-8908');
    expect(formatArgentinePhone('5493705108450')).toBe('+54 9 370 510-8450');
    expect(formatArgentinePhone('5493704093629')).toBe('+54 9 370 409-3629');
    expect(themeConfig.ui.heroFocus).toEqual({ mobile: '72% 50%', desktop: '65% 50%' });
    expect(buildWhatsAppLineUrl('5493704968908', 'Hola')).toContain('wa.me/5493704968908');
    // buildWhatsAppUrl nunca devuelve enlace vacío
    expect(buildWhatsAppUrl('Hola')).toMatch(/^https:\/\/wa\.me\/\d+/);
  });

  it('elimina placeholders ya resueltos en Formosa e incluye las confirmaciones pendientes', () => {
    const report = getPendingPlaceholdersReport(themeConfig, null);
    const tokens = report.map((r) => r.token);
    const labels = report.map((r) => r.label);

    expect(tokens).not.toContain('[DIRECCIÓN DEL LOCAL]');
    expect(tokens).not.toContain('[ZONA DE ENVÍO]');
    expect(tokens).not.toContain('[WHATSAPP]');
    expect(labels).toContain('Línea de WhatsApp que recibe los pedidos');
    expect(labels).toContain('Condiciones mayoristas (descuento, mínimo, combinaciones)');
  });

  it('FilterSidebar abre Categoría, Talle y Color por defecto, cierra Precio, muestra Limpiar filtros arriba cuando hay filtros y muestra Ver N productos en móvil', async () => {
    vi.spyOn(client, 'get').mockImplementation((url, cfg) =>
      demoAxiosAdapter({ method: 'get', url, params: cfg?.params })
    );

    const setFilters = vi.fn();
    await act(async () => {
      root.render(
        <FilterSidebar
          filters={{ category: 'mujer' }}
          setFilters={setFilters}
          isOpen={false}
          onClose={() => {}}
          totalCount={18}
        />
      );
    });

    const buttons = Array.from(container.querySelectorAll('aside button'));
    const findGroupBtn = (name) => buttons.find((b) => b.textContent.trim() === name);

    expect(findGroupBtn('Categoría')?.getAttribute('aria-expanded')).toBe('true');
    expect(findGroupBtn('Talle')?.getAttribute('aria-expanded')).toBe('true');
    expect(findGroupBtn('Color')?.getAttribute('aria-expanded')).toBe('true');
    expect(findGroupBtn('Precio')?.getAttribute('aria-expanded')).toBe('false');

    // "Limpiar filtros" arriba cuando hay filtros activos
    const asideClearBtn = buttons.find((b) => b.textContent.includes('Limpiar filtros'));
    expect(asideClearBtn).toBeTruthy();

    // Botón móvil muestra conteo exacto
    const dialog = container.querySelector('dialog');
    expect(dialog).toBeTruthy();
    expect(dialog.textContent).toContain('Ver 18 productos');
  });

  it('Footer muestra la dirección en Formosa y las 3 líneas de WhatsApp con enlace directo', async () => {
    await act(async () => {
      root.render(
        <MemoryRouter>
          <AuthProvider>
            <Footer />
          </AuthProvider>
        </MemoryRouter>
      );
    });

    expect(container.textContent).toContain('Barrio Los Inmigrantes, Mz 35, Cs 25 (Circuito 5), Formosa');
    expect(container.textContent).toContain('Pedidos para otras provincias');
    expect(container.textContent).toContain('+54 9 370 496-8908');
    expect(container.textContent).toContain('Ruta 81');
    expect(container.textContent).toContain('+54 9 370 510-8450');
    expect(container.textContent).toContain('Ruta 11');
    expect(container.textContent).toContain('+54 9 370 409-3629');
    expect(container.textContent).toContain('Formosa');

    const waLinks = Array.from(container.querySelectorAll('a[href^="https://wa.me/"]')).map((a) =>
      a.getAttribute('href')
    );
    expect(waLinks.some((h) => h.startsWith('https://wa.me/5493704968908'))).toBe(true);
    expect(waLinks.some((h) => h.startsWith('https://wa.me/5493705108450'))).toBe(true);
    expect(waLinks.some((h) => h.startsWith('https://wa.me/5493704093629'))).toBe(true);
  });

  it('CheckoutForm usa Formosa como provincia por defecto y muestra la dirección real en Retiro en local', async () => {
    vi.spyOn(client, 'get').mockImplementation((url) => demoAxiosAdapter({ method: 'get', url }));

    await act(async () => {
      root.render(
        <MemoryRouter>
          <AuthProvider>
            <CartProvider>
              <CheckoutForm />
            </CartProvider>
          </AuthProvider>
        </MemoryRouter>
      );
    });

    const provinceSelect = container.querySelector('select[name="customerProvince"]');
    expect(provinceSelect?.value).toBe('Formosa');
    expect(container.textContent).toContain('Coordinamos por WhatsApp (todo el país)');
    expect(container.textContent).toContain('Barrio Los Inmigrantes, Mz 35, Cs 25 (Circuito 5), Formosa');
    expect(container.querySelector('input[name="customerCity"]')?.getAttribute('placeholder')).toBe(
      'Ej: Formosa Capital'
    );
    expect(
      container.querySelector('input[name="customerPostalCode"]')?.getAttribute('placeholder')
    ).toBe('Ej: 3600');
  });

  it('AnnouncementBar muestra fallback "Mayorista desde 6 pares · Envíos a todo el país" sin campaña activa y versión compacta <400px', async () => {
    vi.spyOn(client, 'get').mockResolvedValue({ data: null });

    await act(async () => {
      root.render(
        <MemoryRouter>
          <AnnouncementBar />
        </MemoryRouter>
      );
    });

    expect(container.textContent).toContain(DEFAULT_ANNOUNCEMENT.announcementText);
    expect(container.textContent).toContain(DEFAULT_ANNOUNCEMENT.compactText);
    expect(document.documentElement.style.getPropertyValue('--announcement-height')).toBe('36px');
  });
});
