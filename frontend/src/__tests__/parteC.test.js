import { describe, it, expect } from 'vitest';
import { formatOrderNumber, formatOrderLabel } from '../utils/orderNumber';
import { resolveEffectiveStoreSettings } from '../utils/storeSettings';
import { demoAxiosAdapter } from '../api/demo/demoAdapter';
import demoSeedData from '../api/demo/demo-data.json';
import { ARGENTINE_CAMPAIGN_PRESETS } from '../components/admin/campaigns/CampaignPresets';

describe('Parte C — Número de pedido secuencial, flags confirmed y campaña demo neutral', () => {
  it('formatea Pedido N° 0001..0005 y lo incluye en el enlace de WhatsApp', async () => {
    expect(formatOrderNumber({ id: 'demo_ord_0001' })).toBe('0001');
    expect(formatOrderLabel({ orderNumber: 5, id: 'abc123' })).toBe('Pedido N° 0005');

    const prod = demoSeedData.products.find((p) => Array.isArray(p.variants) && p.variants.some((v) => v.stock > 0));
    const variant = prod.variants.find((v) => v.stock > 0);

    const res = await demoAxiosAdapter({
      method: 'post',
      url: '/orders',
      data: {
        customerName: 'Carolina Test',
        customerPhone: '3704968908',
        customerEmail: '',
        deliveryMethod: 'DELIVERY',
        customerAddress: 'Av. 25 de Mayo 500, Formosa',
        customerCity: 'Formosa',
        customerProvince: 'Formosa',
        customerPostalCode: '3600',
        items: [{ productId: prod.id, variantId: variant.id, quantity: 1 }],
      },
    });

    expect(res.data.orderNumber).toBe(5);
    expect(formatOrderLabel(res.data)).toBe('Pedido N° 0005');
    expect(decodeURIComponent(res.data.whatsappLink)).toContain('Pedido N° 0005');
  });

  it('mantiene valores de ejemplo activos en Modo Demo y los desactiva sin confirmar en producción', () => {
    const unconfirmed = {
      shippingCost: 4500,
      shippingCostConfirmed: false,
      freeShippingThreshold: 45000,
      freeShippingThresholdConfirmed: false,
      transferDiscountPercent: 10,
      transferDiscountEnabled: true,
      transferDiscountConfirmed: false,
    };

    const demoResolved = resolveEffectiveStoreSettings(unconfirmed, { isDemo: true });
    expect(demoResolved.effectiveShippingCost).toBe(4500);
    expect(demoResolved.effectiveFreeShippingThreshold).toBe(45000);
    expect(demoResolved.effectiveTransferDiscountEnabled).toBe(true);
    expect(demoResolved.effectiveTransferDiscountPercent).toBe(10);

    const prodUnconfirmed = resolveEffectiveStoreSettings(unconfirmed, { isDemo: false });
    expect(prodUnconfirmed.effectiveShippingCost).toBeNull();
    expect(prodUnconfirmed.effectiveFreeShippingThreshold).toBe(0);
    expect(prodUnconfirmed.effectiveTransferDiscountEnabled).toBe(false);
    expect(prodUnconfirmed.effectiveTransferDiscountPercent).toBe(0);

    const prodConfirmed = resolveEffectiveStoreSettings(
      {
        ...unconfirmed,
        shippingCostConfirmed: true,
        freeShippingThresholdConfirmed: true,
        transferDiscountConfirmed: true,
      },
      { isDemo: false }
    );
    expect(prodConfirmed.effectiveShippingCost).toBe(4500);
    expect(prodConfirmed.effectiveFreeShippingThreshold).toBe(45000);
    expect(prodConfirmed.effectiveTransferDiscountEnabled).toBe(true);
    expect(prodConfirmed.effectiveTransferDiscountPercent).toBe(10);
  });

  it('usa campaña demo neutral "Nueva temporada" a 14 días y conserva Black Friday como preset', async () => {
    const res = await demoAxiosAdapter({ method: 'get', url: '/campaigns/active' });
    const camp = res.data;

    expect(camp).toBeTruthy();
    expect(camp.slug).toBe('nueva-temporada');
    expect(camp.name).toBe('Nueva temporada');

    const diffDays = (new Date(camp.endsAt).getTime() - Date.now()) / 86400000;
    expect(diffDays).toBeGreaterThan(13.5);
    expect(diffDays).toBeLessThanOrEqual(14.1);

    const bfPreset = ARGENTINE_CAMPAIGN_PRESETS.find((p) => p.id === 'black-friday');
    expect(bfPreset).toBeTruthy();
  });
});
