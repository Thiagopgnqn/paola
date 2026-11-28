import React, { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import Toast from '../components/ui/Toast';
import client from '../api/client';
import { trackAddToCart } from '../utils/metaPixel';
import { isDemoMode, loadDemoState, saveDemoState } from '../api/demo/demoAdapter';
import { resolveProductImage } from '../utils/productImages';
import { resolveEffectiveStoreSettings } from '../utils/storeSettings';

export const CartContext = createContext();

export const formatVariantDescription = (variant) => {
  if (!variant) return '';
  return [
    variant.color ? `Color: ${variant.color}` : null,
    variant.size ? `Talle: ${variant.size}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
};

export const getCartItemKey = (productId, variantId = null) =>
  variantId ? `${productId}__${variantId}` : `${productId}`;

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      if (isDemoMode()) {
        const demoState = loadDemoState();
        if (Array.isArray(demoState?.cart) && demoState.cart.length > 0) {
          return demoState.cart;
        }
      }
      const saved = localStorage.getItem('paola_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [couponCode, setCouponCode] = useState(() => {
    try {
      return localStorage.getItem('paola_coupon') || '';
    } catch {
      return '';
    }
  });

  const [paymentMethod, setPaymentMethod] = useState('TRANSFER');
  const [deliveryMethod, setDeliveryMethod] = useState('DELIVERY');
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [couponError, setCouponError] = useState(null);
  const [couponSuccess, setCouponSuccess] = useState(null);
  const [storeSettings, setStoreSettings] = useState(null);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  const openCartDrawer = useCallback(() => setIsCartDrawerOpen(true), []);
  const closeCartDrawer = useCallback(() => setIsCartDrawerOpen(false), []);

  useEffect(() => {
    client
      .get('/settings')
      .then((res) => {
        if (res.data) setStoreSettings(res.data);
      })
      .catch((err) => {
        console.warn('No se pudo cargar settings en CartContext:', err.message);
      });

    const handleSettingsUpdated = (event) => {
      if (event?.detail) {
        setStoreSettings(event.detail);
      } else {
        client
          .get('/settings')
          .then((res) => {
            if (res.data) setStoreSettings(res.data);
          })
          .catch(() => {});
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('paola:settings-updated', handleSettingsUpdated);
      return () => window.removeEventListener('paola:settings-updated', handleSettingsUpdated);
    }
    return undefined;
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('paola_cart', JSON.stringify(items));
      if (isDemoMode()) {
        const demoState = loadDemoState();
        demoState.cart = items;
        saveDemoState(demoState);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const effectiveSettings = useMemo(
    () => resolveEffectiveStoreSettings(storeSettings, { isDemo: isDemoMode() }),
    [storeSettings]
  );

  const fetchQuote = useCallback(
    async (
      currentItems,
      code,
      payMethod,
      delMethod,
      effSettings = effectiveSettings
    ) => {
      if (!Array.isArray(currentItems) || currentItems.length === 0) {
        setQuote(null);
        setCouponError(null);
        return;
      }
      setQuoteLoading(true);
      try {
        const effectivePayMethod = effSettings.isTransferDiscountConfirmedOrDemo
          ? payMethod || 'TRANSFER'
          : 'OTHER';
        const effectiveDelMethod = effSettings.isShippingCostConfirmedOrDemo
          ? delMethod || 'DELIVERY'
          : 'PICKUP';

        const payload = {
          items: currentItems.map((it) => ({
            productId: it.product.id || it.product._id,
            variantId: it.variant?.id || null,
            quantity: it.quantity,
          })),
          couponCode: code ? code.trim() : null,
          paymentMethod: effectivePayMethod,
          shippingContext: {
            deliveryMethod: effectiveDelMethod,
          },
        };
        const res = await client.post('/cart/quote', payload);
        setQuote(res.data);
        if (code && code.trim()) {
          if (res.data?.couponError) {
            setCouponError(res.data.couponError);
            setCouponSuccess(null);
          } else if (res.data?.coupon) {
            setCouponError(null);
            setCouponSuccess(`Cupón ${res.data.coupon.code} aplicado.`);
          }
        } else {
          setCouponError(null);
          setCouponSuccess(null);
        }
      } catch (err) {
        console.error('Error al cotizar carrito:', err);
      } finally {
        setQuoteLoading(false);
      }
    },
    [effectiveSettings]
  );

  useEffect(() => {
    fetchQuote(items, couponCode, paymentMethod, deliveryMethod, effectiveSettings);
  }, [items, couponCode, paymentMethod, deliveryMethod, effectiveSettings, fetchQuote]);

  const applyCoupon = async (code) => {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) {
      setCouponError('Ingresá un código de cupón.');
      return;
    }
    setCouponCode(clean);
    try {
      localStorage.setItem('paola_coupon', clean);
    } catch {
      // ignore
    }
    fetchQuote(items, clean, paymentMethod, deliveryMethod);
  };

  const removeCoupon = () => {
    setCouponCode('');
    setCouponError(null);
    setCouponSuccess(null);
    try {
      localStorage.removeItem('paola_coupon');
    } catch {
      // ignore
    }
    fetchQuote(items, '', paymentMethod, deliveryMethod);
  };

  const [notification, setNotification] = useState({ show: false, message: '', product: null });

  const closeNotification = useCallback(() => {
    setNotification({ show: false, message: '', product: null });
  }, []);

  const addToCart = (product, quantity = 1, variant = null) => {
    const productId = product.id || product._id;
    const variantId = variant?.id || null;
    const key = getCartItemKey(productId, variantId);
    const maxStock = variant ? Number(variant.stock ?? 0) : Number(product.stock ?? 0);
    const unitPrice =
      variant?.pricing?.finalPrice != null
        ? Number(variant.pricing.finalPrice)
        : variant?.price != null
        ? Number(variant.price)
        : product?.pricing?.finalPrice != null
        ? Number(product.pricing.finalPrice)
        : Number(product.price || 0);
    const variantDescription = formatVariantDescription(variant);

    if (maxStock <= 0) return;

    setItems((prev) => {
      const existing = prev.find((item) => {
        const itemProdId = item.product.id || item.product._id;
        const itemVarId = item.variant?.id || null;
        return getCartItemKey(itemProdId, itemVarId) === key;
      });

      if (existing) {
        return prev.map((item) => {
          const itemProdId = item.product.id || item.product._id;
          const itemVarId = item.variant?.id || null;
          if (getCartItemKey(itemProdId, itemVarId) === key) {
            return {
              ...item,
              quantity: Math.min(item.quantity + quantity, maxStock),
            };
          }
          return item;
        });
      }

      return [
        ...prev,
        {
          key,
          product,
          variant: variant || null,
          variantDescription,
          quantity: Math.min(quantity, maxStock),
        },
      ];
    });

    trackAddToCart({
      id: variant?.sku || product.sku || productId,
      price: unitPrice,
      quantity,
    });

    const resolvedImg = resolveProductImage(product, variant);
    setNotification({
      show: true,
      message: `${product.name} agregado al carrito`,
      product: {
        name: product.name,
        price: unitPrice,
        imageUrl: resolvedImg?.thumb || resolvedImg?.main || product.imageUrl || product.image,
        variantDescription,
      },
    });
  };

  const removeFromCart = (productId, variantId = null) => {
    const targetKey = getCartItemKey(productId, variantId);
    setItems((prev) =>
      prev.filter((item) => {
        const itemProdId = item.product.id || item.product._id;
        const itemVarId = item.variant?.id || null;
        return getCartItemKey(itemProdId, itemVarId) !== targetKey;
      })
    );
  };

  const updateQuantity = (productId, quantity, variantId = null) => {
    const targetKey = getCartItemKey(productId, variantId);
    setItems((prev) =>
      prev.map((item) => {
        const itemProdId = item.product.id || item.product._id;
        const itemVarId = item.variant?.id || null;
        if (getCartItemKey(itemProdId, itemVarId) === targetKey) {
          const maxStock = item.variant
            ? Number(item.variant.stock ?? 0)
            : Number(item.product.stock ?? 0);
          const safeMax = Math.max(1, maxStock);
          return { ...item, quantity: Math.max(1, Math.min(quantity, safeMax)) };
        }
        return item;
      })
    );
  };

  const adjustItemToAvailableStock = (productId, variantId = null, availableStock = 0) => {
    const avail = Math.max(0, Number(availableStock || 0));
    if (avail <= 0) {
      removeFromCart(productId, variantId);
      return;
    }
    const targetKey = getCartItemKey(productId, variantId);
    setItems((prev) =>
      prev.map((item) => {
        const itemProdId = item.product.id || item.product._id;
        const itemVarId = item.variant?.id || null;
        if (getCartItemKey(itemProdId, itemVarId) === targetKey) {
          return { ...item, quantity: avail };
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setItems([]);
    setQuote(null);
    setCouponCode('');
    setCouponError(null);
    setCouponSuccess(null);
    try {
      localStorage.removeItem('paola_coupon');
    } catch {
      // ignore
    }
  };

  // Detecta discrepancias de stock respecto a cada ítem
  const stockIssues = useMemo(() => {
    const map = {};
    for (const item of items) {
      const productId = item.product.id || item.product._id;
      const variantId = item.variant?.id || null;
      const key = item.key || getCartItemKey(productId, variantId);
      const maxStock = item.variant
        ? Number(item.variant.stock ?? 0)
        : Number(item.product.stock ?? 0);
      if (maxStock <= 0 || item.quantity > maxStock) {
        map[key] = {
          available: Math.max(0, maxStock),
          requested: item.quantity,
          outOfStock: maxStock <= 0,
          exceedsStock: maxStock > 0 && item.quantity > maxStock,
        };
      }
    }
    return map;
  }, [items]);

  const cartCount = items.reduce((acc, item) => acc + item.quantity, 0);

  const fallbackSubtotal = items.reduce((acc, item) => {
    const unitPrice =
      item.variant?.price != null ? Number(item.variant.price) : Number(item.product.price || 0);
    return acc + unitPrice * item.quantity;
  }, 0);

  const cartSubtotal = quote?.subtotal != null ? quote.subtotal : fallbackSubtotal;
  const cartTotal = quote?.total != null ? quote.total : fallbackSubtotal;
  const totalSavings = quote?.totalSavings ?? 0;

  // Solo mostrar envío gratis si existe umbral positivo confirmado (o en Modo Demo)
  const freeShippingThreshold = effectiveSettings.effectiveFreeShippingThreshold;
  const transferDiscountPercent = effectiveSettings.effectiveTransferDiscountPercent;
  const transferDiscountEnabled = effectiveSettings.effectiveTransferDiscountEnabled;

  const subtotalForShipping = quote?.subtotalAfterPromotions ?? cartSubtotal;
  const isFreeShipping = freeShippingThreshold > 0 && Boolean(quote?.shipping?.isFree);
  const shippingCostEffective =
    deliveryMethod === 'PICKUP'
      ? 0
      : isFreeShipping
      ? 0
      : effectiveSettings.isShippingCostConfirmedOrDemo
      ? quote?.shipping?.finalCost != null
        ? Number(quote.shipping.finalCost)
        : effectiveSettings.effectiveShippingCost
      : null;
  const isShippingCoordinated =
    deliveryMethod !== 'PICKUP' && !isFreeShipping && shippingCostEffective == null;

  const remainingForFreeShipping =
    freeShippingThreshold > 0
      ? Math.max(0, freeShippingThreshold - subtotalForShipping)
      : 0;
  const freeShippingProgress =
    freeShippingThreshold > 0
      ? Math.min(100, Math.round((subtotalForShipping / freeShippingThreshold) * 100))
      : 0;

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        adjustItemToAvailableStock,
        clearCart,
        stockIssues,
        hasStockIssues: Object.keys(stockIssues).length > 0,
        cartCount,
        cartSubtotal,
        cartTotal,
        totalSavings,
        quote,
        quoteLoading,
        couponCode,
        couponError,
        couponSuccess,
        applyCoupon,
        removeCoupon,
        paymentMethod,
        setPaymentMethod,
        deliveryMethod,
        setDeliveryMethod,
        freeShippingThreshold,
        remainingForFreeShipping,
        freeShippingProgress,
        isFreeShipping,
        shippingCostEffective,
        isShippingCoordinated,
        storeSettings,
        effectiveStoreSettings: effectiveSettings,
        transferDiscountPercent,
        transferDiscountEnabled,
        isCartDrawerOpen,
        openCartDrawer,
        closeCartDrawer,
      }}
    >
      {children}
      <Toast
        show={notification.show}
        message={notification.message}
        product={notification.product}
        onClose={closeNotification}
      />
    </CartContext.Provider>
  );
};
