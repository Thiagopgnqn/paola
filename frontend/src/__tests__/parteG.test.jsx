// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  computeCenterCrop4x5,
  computeOutputDimensions,
  processProductPhoto,
  DEFAULT_PROD_MAX_LONG_EDGE,
  DEFAULT_DEMO_MAX_LONG_EDGE,
  DEFAULT_MAX_BYTES,
} from '../utils/imageProcessor';
import {
  normalizeColorImagesMap,
  resolveProductImage,
} from '../utils/productImages';
import ProductForm from '../components/admin/ProductForm';
import DynamicSection from '../components/home/DynamicSection';
import Header from '../components/layout/Header';
import WhatsAppFab from '../components/layout/WhatsAppFab';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import client from '../api/client';
import demoSeedData from '../api/demo/demo-data.json';
import { demoAxiosAdapter, DEMO_STORAGE_QUOTA_ERROR } from '../api/demo/demoAdapter';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('Parte G — Hero mobile inmersivo, Header 320px y Captura de fotos con cámara en Admin', () => {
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
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  it('imageProcessor calcula recorte centrado 4:5 y respeta el límite de dimensiones', () => {
    // Horizontal 4000x3000 -> recorte centrado 2400x3000 (4:5)
    const landscapeCrop = computeCenterCrop4x5(4000, 3000);
    expect(landscapeCrop).toEqual({ sx: 800, sy: 0, sw: 2400, sh: 3000 });
    expect(landscapeCrop.sw / landscapeCrop.sh).toBeCloseTo(0.8, 3);

    // Vertical 2000x4000 -> recorte centrado 2000x2500 (4:5)
    const portraitCrop = computeCenterCrop4x5(2000, 4000);
    expect(portraitCrop).toEqual({ sx: 0, sy: 750, sw: 2000, sh: 2500 });
    expect(portraitCrop.sw / portraitCrop.sh).toBeCloseTo(0.8, 3);

    // Dimensiones finales producción <= 1600 y relación 4:5
    const prodOut = computeOutputDimensions(2400, 3000, DEFAULT_PROD_MAX_LONG_EDGE);
    expect(prodOut).toEqual({ width: 1280, height: 1600 });
    expect(Math.max(prodOut.width, prodOut.height)).toBeLessThanOrEqual(1600);
    expect(prodOut.width / prodOut.height).toBeCloseTo(0.8, 3);

    // Dimensiones finales demo <= 800 y relación 4:5
    const demoOut = computeOutputDimensions(2400, 3000, DEFAULT_DEMO_MAX_LONG_EDGE);
    expect(demoOut).toEqual({ width: 640, height: 800 });
    expect(Math.max(demoOut.width, demoOut.height)).toBeLessThanOrEqual(800);

    // No agranda fotos chicas
    const smallOut = computeOutputDimensions(600, 750, DEFAULT_PROD_MAX_LONG_EDGE);
    expect(smallOut).toEqual({ width: 600, height: 750 });
  });

  it('processProductPhoto corrige orientación EXIF, fuerza 4:5 y reduce compresión por debajo de ~400KB', async () => {
    const bitmapSpy = vi.fn().mockResolvedValue({
      width: 4000,
      height: 3000,
      close: vi.fn(),
    });
    vi.stubGlobal('createImageBitmap', bitmapSpy);

    const drawImageSpy = vi.fn();
    let blobCallCount = 0;
    const origCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tagName) => {
      const el = origCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        el.getContext = () => ({
          drawImage: drawImageSpy,
          imageSmoothingEnabled: true,
          imageSmoothingQuality: 'high',
        });
        el.toDataURL = (mime) =>
          mime === 'image/webp' ? 'data:image/webp;base64,AAAA' : 'data:image/jpeg;base64,AAAA';
        el.toBlob = (cb, mime, quality) => {
          blobCallCount += 1;
          // Primer intento supera 400KB para comprobar la reducción automática
          const sizeBytes = quality > 0.75 ? 520 * 1024 : 210 * 1024;
          const payload = new Uint8Array(sizeBytes);
          cb(new Blob([payload], { type: mime }));
        };
      }
      return el;
    });

    const inputFile = new File([new Uint8Array(1024)], 'camara.jpg', { type: 'image/jpeg' });
    const result = await processProductPhoto(inputFile, { isDemo: false });

    expect(bitmapSpy).toHaveBeenCalledWith(inputFile, { imageOrientation: 'from-image' });
    expect(drawImageSpy).toHaveBeenCalled();
    expect(blobCallCount).toBeGreaterThanOrEqual(2);
    expect(result.width).toBe(1280);
    expect(result.height).toBe(1600);
    expect(result.width / result.height).toBeCloseTo(0.8, 3);
    expect(result.sizeBytes).toBeLessThanOrEqual(DEFAULT_MAX_BYTES);
    expect(result.dataUrl).toMatch(/^data:image\//);
    expect(result.file).toBeInstanceOf(File);

    vi.unstubAllGlobals();
  });

  it('ProductForm muestra sección Fotos arriba, abre diálogo al elegir archivo, asocia miniatura al color y permite reordenar/eliminar', async () => {
    vi.spyOn(client, 'get').mockImplementation((url) => demoAxiosAdapter({ method: 'get', url }));
    const mockPost = vi.spyOn(client, 'post').mockResolvedValue({
      data: { url: 'data:image/webp;base64,MOCKFOTO1' },
    });

    // Mock canvas & bitmap para el flujo en jsdom
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({ width: 1200, height: 1500, close: vi.fn() })
    );
    const origCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tagName) => {
      const el = origCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        el.getContext = () => ({
          drawImage: vi.fn(),
          imageSmoothingEnabled: true,
          imageSmoothingQuality: 'high',
        });
        el.toDataURL = (mime) =>
          mime === 'image/webp' ? 'data:image/webp;base64,MOCK' : 'data:image/jpeg;base64,MOCK';
        el.toBlob = (cb, mime) => cb(new Blob([new Uint8Array(12000)], { type: mime }));
      }
      return el;
    });

    await act(async () => {
      root.render(
        <ProductForm
          categories={demoSeedData.categories}
          onSubmit={() => {}}
          loading={false}
        />
      );
    });

    // Sección Fotos arriba con botones Cámara y Galería
    const cameraBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Sacar foto')
    );
    const galleryBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Elegir de la galería')
    );
    expect(cameraBtn).toBeTruthy();
    expect(galleryBtn).toBeTruthy();

    const firstHeading = container.querySelector('form h3');
    expect(firstHeading?.textContent).toBe('Fotos');

    const cameraInput = container.querySelector('input[type="file"][capture="environment"]');
    const galleryInput = container.querySelector('input[type="file"][multiple]');
    expect(cameraInput?.getAttribute('accept')).toBe('image/*');
    expect(galleryInput?.getAttribute('accept')).toBe('image/*');

    // Simular selección de foto desde cámara
    const fakeFile = new File([new Uint8Array(2048)], 'zapato.jpg', { type: 'image/jpeg' });
    Object.defineProperty(cameraInput, 'files', {
      value: [fakeFile],
      configurable: true,
    });

    await act(async () => {
      cameraInput.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 40));
    });

    // Aparece diálogo nativo de confirmación con vista previa y botones
    const confirmDialog = container.querySelector('dialog');
    expect(confirmDialog?.hasAttribute('open')).toBe(true);
    expect(confirmDialog?.textContent).toContain('Confirmar foto');
    expect(confirmDialog?.textContent).toContain('Para: Negro');
    expect(confirmDialog?.textContent).toContain('Usar foto');
    expect(confirmDialog?.textContent).toContain('Repetir');
    expect(confirmDialog?.textContent).toContain('Cancelar');

    // Confirmar "Usar foto"
    const usePhotoBtn = Array.from(confirmDialog.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Usar foto')
    );
    await act(async () => {
      usePhotoBtn.click();
      await new Promise((r) => setTimeout(r, 40));
    });

    expect(mockPost).toHaveBeenCalled();
    expect(mockPost.mock.calls[0][0]).toBe('/upload/image');
    expect(mockPost.mock.calls[0][1]).toBeInstanceOf(FormData);
    // Aparece la miniatura asociada al color Negro con etiqueta Principal
    expect(container.textContent).toContain('Negro(1)');
    expect(container.textContent).toContain('Principal');

    // Agregar una segunda foto y promoverla a Principal
    mockPost.mockResolvedValueOnce({ data: { url: 'data:image/webp;base64,MOCKFOTO2' } });
    const fakeFile2 = new File([new Uint8Array(2048)], 'zapato2.jpg', { type: 'image/jpeg' });
    Object.defineProperty(cameraInput, 'files', {
      value: [fakeFile2],
      configurable: true,
    });
    await act(async () => {
      cameraInput.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 40));
    });
    const usePhotoBtn2 = Array.from(container.querySelectorAll('dialog button')).find((b) =>
      b.textContent.includes('Usar foto')
    );
    await act(async () => {
      usePhotoBtn2.click();
      await new Promise((r) => setTimeout(r, 40));
    });

    expect(container.textContent).toContain('Negro(2)');
    const promoteBtn = container.querySelector(
      'button[aria-label="Hacer principal foto 2 de Negro"]'
    );
    expect(promoteBtn).toBeTruthy();

    await act(async () => {
      promoteBtn.click();
    });

    const thumbs = Array.from(container.querySelectorAll('img[alt^="Negro — foto"]'));
    expect(thumbs[0]?.getAttribute('src')).toBe('data:image/webp;base64,MOCKFOTO2');

    vi.unstubAllGlobals();
  });

  it('muestra mensaje claro ante QuotaExceededError en Modo Demo sin romper el formulario', async () => {
    vi.spyOn(client, 'get').mockImplementation((url) => demoAxiosAdapter({ method: 'get', url }));
    vi.spyOn(client, 'post').mockRejectedValue({
      response: {
        status: 507,
        data: { error: DEMO_STORAGE_QUOTA_ERROR, code: 'QUOTA_EXCEEDED' },
      },
    });
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({ width: 1000, height: 1250, close: vi.fn() })
    );
    const origCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tagName) => {
      const el = origCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        el.getContext = () => ({ drawImage: vi.fn() });
        el.toDataURL = () => 'data:image/jpeg;base64,MOCK';
        el.toBlob = (cb, mime) => cb(new Blob([new Uint8Array(8000)], { type: mime }));
      }
      return el;
    });

    await act(async () => {
      root.render(
        <ProductForm
          categories={demoSeedData.categories}
          onSubmit={() => {}}
          loading={false}
        />
      );
    });

    const input = container.querySelector('input[type="file"][capture="environment"]');
    Object.defineProperty(input, 'files', {
      value: [new File([new Uint8Array(1024)], 'pesada.jpg', { type: 'image/jpeg' })],
      configurable: true,
    });
    await act(async () => {
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 40));
    });
    const useBtn = Array.from(container.querySelectorAll('dialog button')).find((b) =>
      b.textContent.includes('Usar foto')
    );
    await act(async () => {
      useBtn.click();
      await new Promise((r) => setTimeout(r, 40));
    });

    expect(container.textContent).toContain(
      'Ya no hay espacio para más fotos en esta demo; usá Restablecer demo'
    );
    vi.unstubAllGlobals();
  });

  it('normalizeColorImagesMap y resolveProductImage priorizan las fotos subidas de color para tarjetas y ficha', () => {
    const normalized = normalizeColorImagesMap({
      Negro: ['data:image/webp;base64,N1', 'data:image/webp;base64,N2'],
      Blanco: 'https://res.cloudinary.com/demo/b1.webp',
    });
    expect(normalized.Negro).toHaveLength(2);
    expect(normalized.Blanco).toEqual(['https://res.cloudinary.com/demo/b1.webp']);

    const resolved = resolveProductImage(
      {
        sku: 'MUJ01',
        colorImages: normalized,
        variants: [{ sku: 'MUJ01-negro-37', color: 'Negro', size: '37', stock: 3 }],
      },
      { sku: 'MUJ01-negro-37', color: 'Negro', size: '37' }
    );
    expect(resolved.main).toBe('data:image/webp;base64,N1');
    expect(resolved.gallery).toHaveLength(2);
  });

  it('HeroSection mobile renderiza tarjeta inmersiva, chips rápidos y Header oculta cuenta en <340px', async () => {
    await act(async () => {
      root.render(
        <MemoryRouter>
          <AuthProvider>
            <CartProvider>
              <Header />
              <DynamicSection
                section={{
                  type: 'HERO',
                  enabled: true,
                  config: {
                    headline: 'Nueva temporada en Paola Calzados',
                    subheadline: 'Calzado por mayor y por menor desde Formosa.',
                    ctaText: 'Ver novedades',
                    ctaLink: '/ofertas',
                  },
                }}
                activeCampaign={{ name: 'Nueva temporada', slug: 'nueva-temporada' }}
              />
              <WhatsAppFab />
            </CartProvider>
          </AuthProvider>
        </MemoryRouter>
      );
    });

    const mobileHero = container.querySelector('[data-hero-mobile="true"]');
    expect(mobileHero).toBeTruthy();
    expect(mobileHero.textContent).toContain('Nueva temporada');
    expect(mobileHero.textContent).toContain('Ver novedades');
    expect(mobileHero.textContent).not.toContain('Ver detalles de campaña');

    const mobileHeroImg = mobileHero.querySelector('img');
    expect(mobileHeroImg?.getAttribute('fetchpriority')).toBe('high');
    expect(mobileHeroImg?.getAttribute('loading')).toBeNull();

    const quickChips = container.querySelector('nav[aria-label="Accesos rápidos de categorías"]');
    expect(quickChips).toBeTruthy();
    ['Mujer', 'Hombre', 'Niñas', 'Niños', 'Ofertas'].forEach((label) => {
      expect(quickChips.textContent).toContain(label);
    });

    // Cuenta oculta por debajo de 340px para evitar desborde a 320px
    const accountWrapper = container.querySelector('header .hidden.min-\\[340px\\]\\:block');
    expect(accountWrapper).toBeTruthy();
  });
});
