// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import {
  parseJpegHeader,
  computeSafeDecodeDimensions,
  processProductPhoto,
  MAX_INPUT_FILE_BYTES,
} from '../utils/imageProcessor';
import {
  saveProductDraft,
  loadProductDraft,
  clearProductDraft,
  markPhotoFlowPending,
  consumePhotoFlowPending,
} from '../utils/productDraft';
import { computeDisplaySavings } from '../utils/wholesale';
import ProductForm from '../components/admin/ProductForm';
import InPageCameraDialog from '../components/admin/InPageCameraDialog';
import SettingsPage from '../pages/admin/SettingsPage';
import OrderConfirmationPage from '../pages/OrderConfirmationPage';
import DynamicSection from '../components/home/DynamicSection';
import CartSummary from '../components/cart/CartSummary';
import { CartContext, CartProvider } from '../context/CartContext';
import { AuthProvider } from '../context/AuthContext';
import client from '../api/client';
import demoSeedData from '../api/demo/demo-data.json';
import { demoAxiosAdapter } from '../api/demo/demoAdapter';
import themeConfig from '../config/theme';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/**
 * Construye un encabezado JPEG mínimo válido (SOI + opcional APP1 EXIF + SOF0) en Uint8Array.
 */
function buildSyntheticJpegHeader(width, height, exifOrientation = null) {
  const chunks = [0xff, 0xd8];

  if (exifOrientation != null) {
    // APP1 EXIF minimal TIFF little-endian con 1 entry tag 0x0112 (Orientation)
    const app1Payload = [
      0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // "Exif\0\0"
      0x49, 0x49, // Little-endian "II"
      0x2a, 0x00, // TIFF magic 42
      0x08, 0x00, 0x00, 0x00, // IFD0 offset = 8
      0x01, 0x00, // 1 entry
      0x12, 0x01, // Tag 0x0112 (Orientation)
      0x03, 0x00, // Type SHORT (3)
      0x01, 0x00, 0x00, 0x00, // Count = 1
      exifOrientation & 0xff, 0x00, 0x00, 0x00, // Value
      0x00, 0x00, 0x00, 0x00, // Next IFD = 0
    ];
    const segLen = app1Payload.length + 2;
    chunks.push(0xff, 0xe1, (segLen >> 8) & 0xff, segLen & 0xff, ...app1Payload);
  }

  // SOF0 (0xFFC0)
  chunks.push(
    0xff, 0xc0,
    0x00, 0x0b, // length 11
    0x08, // 8-bit precision
    (height >> 8) & 0xff, height & 0xff,
    (width >> 8) & 0xff, width & 0xff,
    0x01, // 1 component
    0x01, 0x11, 0x00
  );

  // EOI
  chunks.push(0xff, 0xd9);
  return new Uint8Array(chunks);
}

describe('PARTE H — modal móvil, cámara segura, ahorro real y pulido admin/hero', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  it('parseJpegHeader lee dimensiones de JPEG gigante (8160x6120) y aplica orientación EXIF 6/8', () => {
    const bufNormal = buildSyntheticJpegHeader(8160, 6120, 1);
    const info1 = parseJpegHeader(bufNormal);
    expect(info1).toMatchObject({
      rawWidth: 8160,
      rawHeight: 6120,
      orientation: 1,
      orientedWidth: 8160,
      orientedHeight: 6120,
    });

    const bufRot6 = buildSyntheticJpegHeader(8160, 6120, 6);
    const info6 = parseJpegHeader(bufRot6);
    expect(info6).toMatchObject({
      orientation: 6,
      orientedWidth: 6120,
      orientedHeight: 8160,
    });

    const bufRot8 = buildSyntheticJpegHeader(8160, 6120, 8);
    const info8 = parseJpegHeader(bufRot8);
    expect(info8).toMatchObject({
      orientation: 8,
      orientedWidth: 6120,
      orientedHeight: 8160,
    });

    const safe = computeSafeDecodeDimensions(8160, 6120, 1600);
    expect(safe.shouldResizeOnDecode).toBe(true);
    expect(safe.resizeHeight).toBe(1600);
    expect(safe.resizeWidth).toBe(2133);
  });

  it('processProductPhoto usa resizeWidth/resizeHeight al decodificar 8160x6120 y rechaza >40 MB', async () => {
    const closeSpy = vi.fn();
    const hadCreateImageBitmap = 'createImageBitmap' in globalThis;
    const origCreateImageBitmap = globalThis.createImageBitmap;
    const bitmapSpy = vi.fn().mockResolvedValue({
      width: 2133,
      height: 1600,
      close: closeSpy,
    });
    globalThis.createImageBitmap = bitmapSpy;

    try {
      const origCreateElement = document.createElement.bind(document);
      vi.spyOn(document, 'createElement').mockImplementation((tag) => {
        const el = origCreateElement(tag);
        if (tag === 'canvas') {
          el.getContext = () => ({ drawImage: vi.fn() });
          el.toDataURL = (mime) =>
            mime === 'image/webp' ? 'data:image/webp;base64,OK' : 'data:image/jpeg;base64,OK';
          el.toBlob = (cb, mime) => cb(new Blob([new Uint8Array(8000)], { type: mime }));
        }
        return el;
      });

      const headerBytes = buildSyntheticJpegHeader(8160, 6120, 1);
      const bigResFile = new File([headerBytes], '50mp.jpg', { type: 'image/jpeg' });
      const res = await processProductPhoto(bigResFile, { isDemo: false, maxLongEdge: 1600 });

      expect(bitmapSpy).toHaveBeenCalledWith(bigResFile, {
        imageOrientation: 'from-image',
        resizeWidth: 2133,
        resizeHeight: 1600,
        resizeQuality: 'medium',
      });
      expect(closeSpy).toHaveBeenCalled();
      expect(res.diagnostics.detectedDimensions).toBe('8160x6120 (exif:1)');

      const hugeFile = {
        name: 'raw.jpg',
        type: 'image/jpeg',
        size: MAX_INPUT_FILE_BYTES + 1024,
      };
      await expect(processProductPhoto(hugeFile)).rejects.toThrow(/40 MB/i);
    } finally {
      if (hadCreateImageBitmap) {
        globalThis.createImageBitmap = origCreateImageBitmap;
      } else {
        delete globalThis.createImageBitmap;
      }
    }
  });

  it('ProductForm mantiene diálogos fuera del <form>, botones type="button" y borrador recuperable', async () => {
    vi.spyOn(client, 'get').mockImplementation((url) => demoAxiosAdapter({ method: 'get', url }));

    await saveProductDraft({
      productId: null,
      formData: { name: 'Bota Recuperada', sku: 'BOT-99', price: '45000', wholesalePrice: '32000', variants: [], colorImages: {} },
      genColors: ['Negro'],
      genSizesSpec: '35-38',
      selectedTagIds: [],
      selectedImageTarget: 'Negro',
    });
    markPhotoFlowPending({ source: 'native-camera', targetKey: 'Negro' });
    const pending = consumePhotoFlowPending();
    expect(pending?.pending).toBe(true);
    const loaded = await loadProductDraft();
    expect(loaded?.formData?.name).toBe('Bota Recuperada');

    await act(async () => {
      root.render(
        <MemoryRouter>
          <ProductForm
            categories={demoSeedData.categories}
            onSubmit={() => {}}
            loading={false}
            recoveredDraft={loaded}
            recoveredFromReload={true}
            onDiscardDraft={() => {}}
          />
        </MemoryRouter>
      );
    });

    expect(container.textContent).toContain('Recuperamos tu borrador');
    expect(container.querySelector('input[name="name"]')?.value).toBe('Bota Recuperada');

    const formEl = container.querySelector('form');
    const dialogEl = container.querySelector('dialog');
    expect(formEl).toBeTruthy();
    expect(dialogEl).toBeTruthy();
    expect(formEl.contains(dialogEl)).toBe(false);

    // Todos los botones salvo el submit final tienen type="button" explícito
    const missingTypeButtons = Array.from(formEl.querySelectorAll('button')).filter(
      (btn) => !btn.getAttribute('type')
    );
    expect(missingTypeButtons).toHaveLength(0);

    await clearProductDraft();
  });

  it('InPageCameraDialog detiene tracks al cerrar/ocultar y traduce permiso denegado', async () => {
    const stopSpy = vi.fn();
    const mockStream = {
      getTracks: () => [{ stop: stopSpy }],
    };
    const origMediaDevices = navigator.mediaDevices;
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue(mockStream),
      },
    });

    await act(async () => {
      root.render(
        <InPageCameraDialog
          isOpen={true}
          targetLabel="Negro"
          isDemo={true}
          onClose={() => {}}
        />
      );
      await new Promise((r) => setTimeout(r, 20));
    });

    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1440 },
        height: { ideal: 1800 },
      },
      audio: false,
    });

    // Simular visibilitychange hidden
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(stopSpy).toHaveBeenCalled();

    // Simular NotAllowedError
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    navigator.mediaDevices.getUserMedia = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' }));

    await act(async () => {
      root.render(
        <InPageCameraDialog
          key="err-cam"
          isOpen={true}
          targetLabel="Negro"
          isDemo={true}
          onClose={() => {}}
        />
      );
      await new Promise((r) => setTimeout(r, 20));
    });

    expect(container.textContent).toContain('Permiso de cámara denegado');
    expect(container.textContent).toContain('Detalle técnico');
    expect(errSpy).toHaveBeenCalled();

    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: origMediaDevices });
  });

  it('computeDisplaySavings excluye envío bonificado y calcula ahorro real mayorista/minorista', () => {
    const retailWithFreeShip = computeDisplaySavings({
      items: [{ pricingSource: 'LIST', unitPrice: 50000, listUnitPrice: 50000, quantity: 1 }],
      itemDiscountsTotal: 0,
      cartDiscountsTotal: 0,
      couponDiscount: 0,
      paymentMethodDiscount: 0,
      shipping: { baseCost: 4500, discount: 4500, finalCost: 0 },
    });
    expect(retailWithFreeShip.amount).toBe(0);

    const wholesaleQuote = computeDisplaySavings({
      items: [{ pricingSource: 'WHOLESALE', unitPrice: 30000, listUnitPrice: 40000, quantity: 6 }],
      itemDiscountsTotal: 0,
      cartDiscountsTotal: 0,
      couponDiscount: 0,
      paymentMethodDiscount: 0,
      shipping: { baseCost: 4500, discount: 4500, finalCost: 0 },
    });
    expect(wholesaleQuote.hasWholesaleLines).toBe(true);
    expect(wholesaleQuote.wholesaleSavings).toBe(60000);
    expect(wholesaleQuote.amount).toBe(60000);
  });

  it('CartSummary oculta -10% en transferencia si hay mayorista y muestra Ahorro vs. precio minorista', async () => {
    const mockCtx = {
      items: [{ product: { id: 'p1', price: 40000, wholesalePrice: 30000 }, quantity: 6 }],
      cartCount: 6,
      cartSubtotal: 180000,
      cartTotal: 180000,
      totalSavings: 4500,
      quote: {
        items: [{ productId: 'p1', variantId: null, pricingSource: 'WHOLESALE', unitPrice: 30000, listUnitPrice: 40000, originalUnitPrice: 40000, discountAmount: 0, quantity: 6 }],
        subtotal: 180000,
        itemDiscountsTotal: 0,
        cartDiscountsTotal: 0,
        couponDiscount: 0,
        paymentMethodDiscount: 0,
        total: 180000,
        shipping: { deliveryMethod: 'DELIVERY', baseCost: 4500, discount: 4500, finalCost: 0, isFree: true },
        wholesale: { applied: true, minPairs: 6, totalPairs: 6, pairsMissing: 0 },
      },
      quoteLoading: false,
      couponCode: '',
      couponError: '',
      couponSuccess: '',
      applyCoupon: vi.fn(),
      removeCoupon: vi.fn(),
      paymentMethod: 'TRANSFER',
      setPaymentMethod: vi.fn(),
      deliveryMethod: 'DELIVERY',
      freeShippingThreshold: 45000,
      remainingForFreeShipping: 0,
      freeShippingProgress: 100,
      isFreeShipping: true,
      shippingCostEffective: 0,
      isShippingCoordinated: false,
      transferDiscountPercent: 10,
      transferDiscountEnabled: true,
      effectiveStoreSettings: { wholesale: { minPairs: 6, stackWithPaymentDiscount: false } },
      hasStockIssues: false,
    };

    await act(async () => {
      root.render(
        <MemoryRouter>
          <CartContext.Provider value={mockCtx}>
            <CartSummary />
          </CartContext.Provider>
        </MemoryRouter>
      );
    });

    expect(container.textContent).toContain('No aplica a precios mayoristas');
    expect(container.textContent).not.toContain('-10%');
    expect(container.textContent).toContain('Ahorro vs. precio minorista: $60.000');
  });

  it('OrderConfirmationPage pone Compra mayorista en su propia fila con whitespace-nowrap', async () => {
    await act(async () => {
      root.render(
        <MemoryRouter
          initialEntries={[
            {
              pathname: '/pedido-confirmado',
              state: {
                order: {
                  orderNumber: 'PAO-101',
                  total: 180000,
                  wholesale: { applied: true, totalPairs: 6 },
                  items: [
                    { id: 'i1', quantity: 6, unitPrice: 30000, originalUnitPrice: 40000, discountAmount: 0, pricingSource: 'WHOLESALE', product: { name: 'Sandalia Luna' } },
                  ],
                },
              },
            },
          ]}
        >
          <OrderConfirmationPage />
        </MemoryRouter>
      );
    });

    const badge = Array.from(container.querySelectorAll('span')).find((s) =>
      s.textContent.includes('Compra mayorista (6 pares)')
    );
    expect(badge).toBeTruthy();
    expect(badge.className).toContain('whitespace-nowrap');
  });

  it('Hero mobile reemplaza chip duplicado por shortText mayorista y agrega scrollPaddingInline', async () => {
    await act(async () => {
      root.render(
        <MemoryRouter>
          <AuthProvider>
            <CartProvider>
              <DynamicSection
                section={{
                  type: 'HERO',
                  enabled: true,
                  config: {
                    headline: 'Nueva temporada en Paola Calzados',
                    subheadline: 'Envíos a todo el país',
                    ctaText: 'Ver novedades',
                    ctaLink: '/ofertas',
                  },
                }}
                activeCampaign={{ name: 'Nueva temporada', slug: 'nueva-temporada' }}
              />
            </CartProvider>
          </AuthProvider>
        </MemoryRouter>
      );
    });

    const mobileHero = container.querySelector('[data-hero-mobile="true"]');
    expect(mobileHero?.textContent).toContain(themeConfig.store.wholesale.shortText);
    const nav = container.querySelector('nav[aria-label="Accesos rápidos de categorías"] > div');
    expect(nav?.style.scrollPaddingInline).toBe('16px');
  });

  it('SettingsPage no expone [TOKENS] ni rutas de archivo y colapsa checklist en móvil (<768px)', async () => {
    const origWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    vi.spyOn(client, 'get').mockImplementation((url) => demoAxiosAdapter({ method: 'get', url }));

    await act(async () => {
      root.render(
        <MemoryRouter>
          <SettingsPage />
        </MemoryRouter>
      );
    });

    const checklist = container.querySelector('section[aria-labelledby="pending-placeholders-heading"]');
    expect(checklist).toBeTruthy();
    expect(checklist.textContent).toContain('datos por confirmar');
    expect(checklist.textContent).not.toContain('frontend/src/config/theme.js');
    expect(checklist.textContent).not.toContain('[COSTOS Y PLAZOS DE ENVÍO]');

    const toggleBtn = Array.from(checklist.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Ver detalle')
    );
    expect(toggleBtn).toBeTruthy();

    await act(async () => {
      toggleBtn.click();
    });

    expect(checklist.textContent).toContain('Datos del negocio');
    expect(checklist.textContent).toContain('Políticas');
    expect(checklist.textContent).toContain('Valores de ejemplo');
    expect(checklist.textContent).not.toContain('frontend/src/');
    expect(checklist.textContent).not.toMatch(/\[[A-ZÁÉÍÓÚÑ\s/]+\]/);

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: origWidth });
  });
});
