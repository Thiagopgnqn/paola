import React, { useState, useEffect, useRef, useMemo } from 'react';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import client from '../../api/client';
import { resolveProductImage } from '../../utils/productImages';
import {
  getColorSwatchBackground,
  isLightSwatch,
  normalizeColorSlug,
  sortSizes,
} from '../../utils/colorSwatches';
import {
  FiUploadCloud,
  FiTrash2,
  FiRefreshCw,
  FiLink,
  FiPlus,
  FiGrid,
  FiChevronDown,
  FiChevronUp,
} from 'react-icons/fi';

const COMMON_COLORS = [
  'Negro',
  'Blanco',
  'Nude',
  'Suela',
  'Beige',
  'Fucsia',
  'Rosa',
  'Rojo',
  'Azul Marino',
  'Gris',
  'Dorado',
  'Plateado',
];

const SIZE_PRESETS = [
  { label: 'Mujer (35–40)', spec: '35-40' },
  { label: 'Hombre (38–45)', spec: '38-45' },
  { label: 'Niños/as (25–34)', spec: '25-34' },
];

const parseGeneratorSizes = (spec) => {
  const raw = String(spec || '').trim();
  if (!raw) return [];
  const rangeMatch = raw.match(/^(\d+)\s*-\s*(\d+)$/);
  if (rangeMatch) {
    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);
    if (start <= end && end - start <= 30) {
      const list = [];
      for (let n = start; n <= end; n += 1) list.push(String(n));
      return list;
    }
  }
  const tokens = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set(tokens));
};

const buildAutoVariantSku = (baseSku, color, size) => {
  const cleanBase = String(baseSku || 'MOD')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-');
  const colorSlug = normalizeColorSlug(color || 'unico') || 'unico';
  const sizeSlug = String(size || 'U').trim().toUpperCase();
  return `${cleanBase}-${colorSlug}-${sizeSlug}`;
};

const flattenCategoriesList = (rawList = []) => {
  const map = new Map();
  for (const item of rawList) {
    if (!item || !item.id) continue;
    map.set(item.id, item);
    if (Array.isArray(item.children)) {
      for (const child of item.children) {
        if (child && child.id && !map.has(child.id)) {
          map.set(child.id, {
            ...child,
            parentId: child.parentId || item.id,
          });
        }
      }
    }
  }
  return Array.from(map.values());
};

const resolveCategoryIds = (initialData, categories) => {
  if (!initialData) return { parentCategoryId: '', subcategoryId: '' };

  const rawCatId = initialData.categoryId || initialData.category?.id || '';
  const rawParentId =
    initialData.category?.parentId || initialData.category?.parent?.id || '';

  if (rawParentId) {
    return {
      parentCategoryId: rawParentId,
      subcategoryId: rawCatId,
    };
  }

  const matchedCat = categories.find(
    (c) =>
      c.id === rawCatId ||
      (initialData.category?.slug && c.slug === initialData.category.slug)
  );

  if (matchedCat) {
    if (matchedCat.parentId) {
      return {
        parentCategoryId: matchedCat.parentId,
        subcategoryId: matchedCat.id,
      };
    }
    return {
      parentCategoryId: matchedCat.id,
      subcategoryId: '',
    };
  }

  return {
    parentCategoryId: rawCatId,
    subcategoryId: '',
  };
};

const ProductForm = ({ initialData, categories: propCategories = [], onSubmit, loading }) => {
  const [categories, setCategories] = useState(() =>
    flattenCategoriesList(propCategories)
  );
  const [availableTags, setAvailableTags] = useState([]);
  const [selectedTagIds, setSelectedTagIds] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    parentCategoryId: '',
    subcategoryId: '',
    categoryId: '',
    brand: '',
    badge: '',
    description: '',
    price: '',
    wholesalePrice: '',
    transferPrice: '',
    stock: 0,
    imageUrl: '',
    colorImages: {},
    active: true,
    variants: [],
  });

  // Estado del generador Color x Talle
  const [genColors, setGenColors] = useState(['Negro']);
  const [customColorInput, setCustomColorInput] = useState('');
  const [genSizesSpec, setGenSizesSpec] = useState('35-40');
  const [genInitialStock, setGenInitialStock] = useState(5);
  const [showDetailedVariants, setShowDetailedVariants] = useState(false);

  // Estado de imagen (modelo general o por color)
  const [selectedImageTarget, setSelectedImageTarget] = useState('__general__');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    client
      .get('/tags')
      .then((res) => {
        if (Array.isArray(res.data)) setAvailableTags(res.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (propCategories && propCategories.length > 0) {
      setCategories(flattenCategoriesList(propCategories));
    } else {
      client
        .get('/categories?includeInactive=true')
        .then((res) => {
          if (Array.isArray(res.data)) {
            setCategories(flattenCategoriesList(res.data));
          }
        })
        .catch(() => {});
    }
  }, [propCategories]);

  useEffect(() => {
    if (initialData) {
      const { parentCategoryId, subcategoryId } = resolveCategoryIds(
        initialData,
        categories
      );

      const currentTags = [];
      if (Array.isArray(initialData.tags)) {
        initialData.tags.forEach((t) => t?.id && currentTags.push(t.id));
      }
      if (Array.isArray(initialData.productTags)) {
        initialData.productTags.forEach((pt) => {
          if (pt.tagId) currentTags.push(pt.tagId);
          else if (pt.tag?.id) currentTags.push(pt.tag.id);
        });
      }
      setSelectedTagIds(Array.from(new Set(currentTags)));

      const mappedVariants = Array.isArray(initialData.variants)
        ? initialData.variants.map((v) => ({
            id: v.id,
            sku: v.sku || '',
            size: v.size || '',
            color: v.color || '',
            price: v.price ?? initialData.price ?? '',
            wholesalePrice: v.wholesalePrice ?? initialData.wholesalePrice ?? '',
            stock: v.stock ?? 0,
            active: v.active !== false,
          }))
        : [];

      const existingColors = Array.from(
        new Set(mappedVariants.map((v) => v.color).filter(Boolean))
      );
      if (existingColors.length > 0) {
        setGenColors(existingColors);
      }

      setFormData({
        name: initialData.name || '',
        sku: initialData.sku || '',
        parentCategoryId,
        subcategoryId,
        categoryId: subcategoryId || parentCategoryId || '',
        brand: initialData.brand || '',
        badge: initialData.badge || '',
        description: initialData.description || '',
        price: initialData.price ?? '',
        wholesalePrice: initialData.wholesalePrice ?? '',
        transferPrice: initialData.transferPrice ?? '',
        stock: initialData.stock ?? 0,
        imageUrl: initialData.imageUrl || initialData.image || '',
        colorImages:
          initialData.colorImages && typeof initialData.colorImages === 'object'
            ? { ...initialData.colorImages }
            : {},
        active: initialData.active !== false,
        variants: mappedVariants,
      });
      setSelectedImageTarget('__general__');
      setShowUrlInput(Boolean(initialData.imageUrl && initialData.imageUrl.startsWith('http')));
      setUploadError('');
    } else {
      setFormData({
        name: '',
        sku: '',
        parentCategoryId: '',
        subcategoryId: '',
        categoryId: '',
        brand: '',
        badge: '',
        description: '',
        price: '',
        wholesalePrice: '',
        transferPrice: '',
        stock: 0,
        imageUrl: '',
        colorImages: {},
        active: true,
        variants: [],
      });
      setGenColors(['Negro']);
      setGenSizesSpec('35-40');
      setSelectedImageTarget('__general__');
      setUploadError('');
      setShowUrlInput(false);
      setSelectedTagIds([]);
    }
  }, [initialData]);

  const toggleTag = (tagId) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  useEffect(() => {
    if (!initialData || categories.length === 0) return;
    setFormData((prev) => {
      const resolved = resolveCategoryIds(initialData, categories);
      if (
        (!prev.parentCategoryId && resolved.parentCategoryId) ||
        (prev.parentCategoryId === resolved.subcategoryId && resolved.parentCategoryId)
      ) {
        return {
          ...prev,
          parentCategoryId: resolved.parentCategoryId,
          subcategoryId: resolved.subcategoryId,
          categoryId: resolved.subcategoryId || resolved.parentCategoryId || '',
        };
      }
      return prev;
    });
  }, [categories, initialData]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === 'parentCategoryId') {
      setFormData((prev) => ({
        ...prev,
        parentCategoryId: value,
        subcategoryId: '',
        categoryId: value,
      }));
      return;
    }
    if (name === 'subcategoryId') {
      setFormData((prev) => ({
        ...prev,
        subcategoryId: value,
        categoryId: value || prev.parentCategoryId || '',
      }));
      return;
    }
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const derivedPairsCount = useMemo(
    () =>
      formData.variants
        .filter((v) => v.active !== false)
        .reduce((s, v) => s + Math.max(0, Number(v.stock || 0)), 0),
    [formData.variants]
  );

  // Grilla derivada Color x Talle
  const gridModel = useMemo(() => {
    const colorOrder = [];
    const seenColors = new Set();
    const sizeSet = new Set();
    const cellMap = new Map();

    formData.variants.forEach((v, idx) => {
      const color = String(v.color || '').trim() || 'Único';
      const size = String(v.size || '').trim() || 'Único';
      const key = `${color.toLowerCase()}::${size.toLowerCase()}`;
      if (!seenColors.has(color)) {
        seenColors.add(color);
        colorOrder.push(color);
      }
      sizeSet.add(size);
      cellMap.set(key, { variant: v, index: idx });
    });

    return {
      colors: colorOrder,
      sizes: sortSizes(Array.from(sizeSet)),
      cellMap,
    };
  }, [formData.variants]);

  const toggleGeneratorColor = (colorName) => {
    setGenColors((prev) =>
      prev.includes(colorName)
        ? prev.filter((c) => c !== colorName)
        : [...prev, colorName]
    );
  };

  const handleAddCustomColor = () => {
    const clean = customColorInput.trim();
    if (!clean) return;
    if (!genColors.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      setGenColors((prev) => [...prev, clean]);
    }
    setCustomColorInput('');
  };

  const handleGenerateVariants = () => {
    const parsedSizes = parseGeneratorSizes(genSizesSpec);
    if (genColors.length === 0 || parsedSizes.length === 0) return;

    const initialStockNum = Math.max(0, parseInt(genInitialStock, 10) || 0);
    const defaultRetail = formData.price !== '' ? Number(formData.price) : 0;
    const defaultWholesale =
      formData.wholesalePrice !== '' ? Number(formData.wholesalePrice) : '';

    setFormData((prev) => {
      const existingKeys = new Set(
        prev.variants.map(
          (v) =>
            `${String(v.color || '').trim().toLowerCase()}::${String(v.size || '')
              .trim()
              .toLowerCase()}`
        )
      );

      const newItems = [];
      for (const color of genColors) {
        for (const size of parsedSizes) {
          const pairKey = `${color.trim().toLowerCase()}::${String(size).trim().toLowerCase()}`;
          if (existingKeys.has(pairKey)) continue;
          existingKeys.add(pairKey);
          newItems.push({
            sku: buildAutoVariantSku(prev.sku, color, size),
            color: color.trim(),
            size: String(size).trim(),
            price: defaultRetail,
            wholesalePrice: defaultWholesale,
            stock: initialStockNum,
            active: true,
          });
        }
      }

      if (newItems.length === 0) return prev;
      return {
        ...prev,
        variants: [...prev.variants, ...newItems],
      };
    });
  };

  const handleCellStockChange = (color, size, rawVal) => {
    const numericStock = Math.max(0, parseInt(rawVal || '0', 10) || 0);
    const targetKey = `${color.toLowerCase()}::${size.toLowerCase()}`;

    setFormData((prev) => {
      const idx = prev.variants.findIndex(
        (v) =>
          `${String(v.color || '').trim().toLowerCase()}::${String(v.size || '')
            .trim()
            .toLowerCase()}` === targetKey
      );
      if (idx === -1) return prev;
      const next = [...prev.variants];
      next[idx] = { ...next[idx], stock: numericStock };
      return { ...prev, variants: next };
    });
  };

  const handleCreateSingleCell = (color, size) => {
    setFormData((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          sku: buildAutoVariantSku(prev.sku, color, size),
          color,
          size,
          price: prev.price !== '' ? Number(prev.price) : 0,
          wholesalePrice:
            prev.wholesalePrice !== '' ? Number(prev.wholesalePrice) : '',
          stock: Math.max(0, parseInt(genInitialStock, 10) || 0),
          active: true,
        },
      ],
    }));
  };

  const handleToggleCellActive = (index) => {
    setFormData((prev) => {
      const next = [...prev.variants];
      next[index] = { ...next[index], active: next[index].active === false };
      return { ...prev, variants: next };
    });
  };

  const handleRemoveColorFromGrid = (color) => {
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.filter(
        (v) => String(v.color || '').trim().toLowerCase() !== color.toLowerCase()
      ),
    }));
    if (selectedImageTarget === color) {
      setSelectedImageTarget('__general__');
    }
  };

  const handleVariantChange = (idx, field, value) => {
    setFormData((prev) => {
      const next = [...prev.variants];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, variants: next };
    });
  };

  const removeVariantRow = (idx) => {
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== idx),
    }));
  };

  const handleSyncPriceToAllVariants = () => {
    const baseRetail = parseFloat(formData.price || 0);
    const baseWholesale =
      formData.wholesalePrice !== '' ? parseFloat(formData.wholesalePrice) : '';
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.map((v) => ({
        ...v,
        price: Number.isNaN(baseRetail) ? v.price : baseRetail,
        wholesalePrice: baseWholesale !== '' ? baseWholesale : v.wholesalePrice,
      })),
    }));
  };

  const setTargetImageUrl = (url) => {
    setFormData((prev) => {
      if (selectedImageTarget === '__general__') {
        return { ...prev, imageUrl: url };
      }
      const nextMap = { ...(prev.colorImages || {}) };
      if (url) {
        nextMap[selectedImageTarget] = url;
      } else {
        delete nextMap[selectedImageTarget];
      }
      return { ...prev, colorImages: nextMap };
    });
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('La imagen no debe superar los 5MB.');
      return;
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setUploadError('Formato no válido. Usá JPG, PNG o WEBP.');
      return;
    }

    setUploadError('');
    setUploadingImage(true);

    try {
      const data = new FormData();
      data.append('image', file);

      const res = await client.post('/upload/image', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data?.url) {
        setTargetImageUrl(res.data.url);
      }
    } catch (err) {
      console.error('Upload error:', err);
      setUploadError(err.response?.data?.error || 'Error al subir la imagen.');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = () => {
    setTargetImageUrl('');
    setUploadError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const cleanedVariants = formData.variants
      .filter((v) => String(v.color || '').trim() && String(v.size || '').trim())
      .map((v) => ({
        ...(v.id ? { id: v.id } : {}),
        sku:
          String(v.sku || '').trim() ||
          buildAutoVariantSku(formData.sku, v.color, v.size),
        size: String(v.size).trim(),
        color: String(v.color).trim(),
        price: parseFloat(v.price || formData.price || 0),
        wholesalePrice:
          v.wholesalePrice !== '' && v.wholesalePrice != null
            ? parseFloat(v.wholesalePrice)
            : formData.wholesalePrice !== ''
            ? parseFloat(formData.wholesalePrice)
            : null,
        stock: Math.max(0, parseInt(v.stock || 0, 10) || 0),
        active: v.active !== false,
      }));

    const basePrice =
      cleanedVariants.length > 0
        ? Math.min(...cleanedVariants.map((v) => v.price))
        : parseFloat(formData.price || 0);

    const derivedStock =
      cleanedVariants.length > 0
        ? cleanedVariants
            .filter((v) => v.active !== false)
            .reduce((sum, v) => sum + v.stock, 0)
        : Math.max(0, parseInt(formData.stock || 0, 10) || 0);

    const finalCategoryId =
      formData.subcategoryId ||
      formData.parentCategoryId ||
      initialData?.categoryId ||
      initialData?.category?.id ||
      null;

    onSubmit({
      name: formData.name.trim(),
      sku: formData.sku.trim() || undefined,
      categoryId: finalCategoryId,
      brand: formData.brand.trim() || undefined,
      badge: formData.badge.trim() || null,
      description: formData.description.trim(),
      price: basePrice,
      wholesalePrice:
        formData.wholesalePrice !== ''
          ? parseFloat(formData.wholesalePrice)
          : null,
      transferPrice: formData.transferPrice
        ? parseFloat(formData.transferPrice)
        : null,
      stock: derivedStock,
      imageUrl: formData.imageUrl ? formData.imageUrl.trim() : null,
      colorImages:
        formData.colorImages && Object.keys(formData.colorImages).length > 0
          ? formData.colorImages
          : undefined,
      active: formData.active,
      tagIds: selectedTagIds,
      variants: cleanedVariants,
    });
  };

  const rootCategories = categories.filter((c) => !c.parentId);
  const availableSubcategories = formData.parentCategoryId
    ? categories.filter((c) => c.parentId === formData.parentCategoryId)
    : [];

  const parentCategoryOptions = [
    { value: '', label: 'Seleccionar categoría...' },
    ...rootCategories.map((c) => ({
      value: c.id,
      label: c.name,
    })),
  ];

  const subcategoryOptions = !formData.parentCategoryId
    ? [{ value: '', label: 'Primero elegí una categoría...' }]
    : availableSubcategories.length === 0
    ? [{ value: '', label: 'Sin subcategorías en esta categoría' }]
    : [
        { value: '', label: 'Seleccionar subcategoría (o dejar general)...' },
        ...availableSubcategories.map((sub) => ({
          value: sub.id,
          label: sub.name,
        })),
      ];

  // Imagen activa según selector ("Modelo general" o color puntual)
  const targetColorsForImages = Array.from(
    new Set([
      ...gridModel.colors,
      ...Object.keys(formData.colorImages || {}),
    ])
  ).filter(Boolean);

  const selectedTargetDirectUrl =
    selectedImageTarget === '__general__'
      ? formData.imageUrl
      : formData.colorImages?.[selectedImageTarget] || '';

  const fallbackResolvedImg = resolveProductImage(
    {
      sku: formData.sku,
      imageUrl: formData.imageUrl,
      colorImages: formData.colorImages,
      variants: formData.variants,
    },
    null,
    selectedImageTarget === '__general__' ? {} : { color: selectedImageTarget }
  );
  const activePreviewUrl =
    selectedTargetDirectUrl ||
    fallbackResolvedImg?.main ||
    fallbackResolvedImg?.thumb ||
    '';

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[78vh] overflow-y-auto px-1 pr-2">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="sm:col-span-2">
          <Input
            label="Nombre del Calzado *"
            name="name"
            required
            value={formData.name}
            onChange={handleChange}
            placeholder="Ej: Sandalia Faja Baja"
          />
        </div>
        <Input
          label="SKU Base *"
          name="sku"
          value={formData.sku}
          onChange={handleChange}
          placeholder="Ej: MUJ01"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Select
          label="Categoría (Público) *"
          name="parentCategoryId"
          required={!initialData}
          options={parentCategoryOptions}
          value={formData.parentCategoryId}
          onChange={handleChange}
        />
        <Select
          label="Subcategoría (Tipo de calzado)"
          name="subcategoryId"
          disabled={!formData.parentCategoryId || availableSubcategories.length === 0}
          options={subcategoryOptions}
          value={formData.subcategoryId}
          onChange={handleChange}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Input
          label="Línea / Colección (Opcional)"
          name="brand"
          value={formData.brand}
          onChange={handleChange}
          placeholder="Ej: Paola Calzados"
        />
        <Input
          label="Badge / Etiqueta (Opcional)"
          name="badge"
          value={formData.badge}
          onChange={handleChange}
          placeholder="Ej: Nuevo / Ingreso"
        />
      </div>

      {availableTags.length > 0 && (
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-content-secondary">
            Etiquetas del Catálogo (Tags)
          </label>
          <div className="flex flex-wrap gap-2 p-2.5 bg-surface-elevated rounded-md border border-border">
            {availableTags.map((tag) => {
              const isSelected = selectedTagIds.includes(tag.id);
              const tagColor = tag.color || '#E6007E';
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition-all inline-flex items-center space-x-1.5 ${
                    isSelected
                      ? 'border-brand text-content font-semibold ring-1 ring-brand/40'
                      : 'border-border-strong text-content-secondary hover:text-content opacity-80 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: isSelected ? `${tagColor}28` : `${tagColor}12`,
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: tagColor }}
                  />
                  <span>{tag.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Precios Minorista / Mayorista / Transferencia + Stock Derivado */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Input
          label="Precio Minorista ($) *"
          type="number"
          name="price"
          required
          value={formData.price}
          onChange={handleChange}
          min="0"
          step="any"
          placeholder="Ej: 45000"
        />
        <Input
          label="Precio Mayorista ($)"
          type="number"
          name="wholesalePrice"
          value={formData.wholesalePrice}
          onChange={handleChange}
          min="0"
          step="any"
          placeholder="Opcional (Fase 3)"
        />
        <Input
          label="Transferencia ($)"
          type="number"
          name="transferPrice"
          value={formData.transferPrice}
          onChange={handleChange}
          min="0"
          step="any"
          placeholder="Opcional"
        />
        <Input
          label={
            formData.variants.length > 0
              ? 'Total de pares (derivado)'
              : 'Pares en stock'
          }
          type="number"
          name="stock"
          value={formData.variants.length > 0 ? derivedPairsCount : formData.stock}
          onChange={handleChange}
          disabled={formData.variants.length > 0}
          readOnly={formData.variants.length > 0}
          min="0"
          placeholder="0"
        />
      </div>

      <label className="inline-flex items-center gap-2 text-xs text-content cursor-pointer font-medium">
        <input
          type="checkbox"
          name="active"
          checked={formData.active}
          onChange={handleChange}
          className="rounded border-border-strong bg-surface text-brand focus:ring-brand"
        />
        <span>Modelo activo y visible en el catálogo público</span>
      </label>

      {/* Generador + Grilla Color x Talle */}
      <div className="p-4 rounded-xl border border-border bg-canvas space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-display font-bold text-xs uppercase tracking-wider text-content flex items-center gap-1.5">
              <FiGrid className="text-brand-deep" />
              <span>Variantes Color × Talle ({formData.variants.length})</span>
            </h4>
            <p className="text-[11px] text-content-secondary">
              El total de pares ({derivedPairsCount}) se calcula automáticamente sumando las variantes activas.
            </p>
          </div>
          {formData.variants.length > 0 && (
            <button
              type="button"
              onClick={handleSyncPriceToAllVariants}
              className="text-[11px] px-2.5 py-1.5 rounded bg-surface-elevated hover:bg-brand text-content hover:text-white border border-border-strong transition-colors font-medium"
            >
              Igualar precios en todas
            </button>
          )}
        </div>

        {/* Generador de curva Color x Talle */}
        <div className="p-3.5 rounded-lg bg-surface border border-border space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-deep">
            Generador rápido Color × Talle
          </p>

          <div>
            <span className="block text-[11px] font-semibold text-content-secondary mb-1.5">
              1. Elegí uno o varios colores:
            </span>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {COMMON_COLORS.map((colorName) => {
                const selected = genColors.some(
                  (c) => c.toLowerCase() === colorName.toLowerCase()
                );
                return (
                  <button
                    key={colorName}
                    type="button"
                    onClick={() => toggleGeneratorColor(colorName)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-full text-xs border transition-colors inline-flex items-center gap-1.5 ${
                      selected
                        ? 'bg-brand text-white border-brand-deep font-semibold'
                        : 'bg-canvas text-content-secondary border-border-strong hover:border-brand'
                    }`}
                  >
                    <span
                      className={`w-3 h-3 rounded-full shrink-0 ${
                        isLightSwatch(colorName)
                          ? 'border border-border-strong'
                          : 'border border-black/20'
                      }`}
                      style={{ background: getColorSwatchBackground(colorName) }}
                    />
                    <span>{colorName}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 max-w-sm">
              <input
                type="text"
                value={customColorInput}
                onChange={(e) => setCustomColorInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomColor();
                  }
                }}
                placeholder="Otro color (ej: Animal Print, Suela...)"
                className="flex-1 text-xs rounded-md border border-border-strong bg-canvas px-2.5 py-1.5 text-content"
              />
              <button
                type="button"
                onClick={handleAddCustomColor}
                className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-surface-elevated hover:bg-brand text-content hover:text-white border border-border-strong transition-colors"
              >
                Agregar color
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                <label className="text-[11px] font-semibold text-content-secondary">
                  2. Talles (rango o lista):
                </label>
                <div className="flex flex-wrap gap-1">
                  {SIZE_PRESETS.map((preset) => (
                    <button
                      key={preset.spec}
                      type="button"
                      onClick={() => setGenSizesSpec(preset.spec)}
                      className="text-[10px] px-2 py-0.5 rounded bg-surface-elevated hover:bg-brand hover:text-white text-content-secondary border border-border transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={genSizesSpec}
                onChange={(e) => setGenSizesSpec(e.target.value)}
                placeholder="Ej: 35-40 o 35,36,38"
                className="w-full text-xs rounded-md border border-border-strong bg-canvas px-2.5 py-2 text-content font-mono"
              />
            </div>

            <div className="flex items-end gap-2">
              <div className="w-24">
                <label className="block text-[11px] font-semibold text-content-secondary mb-1">
                  Pares c/u
                </label>
                <input
                  type="number"
                  min="0"
                  value={genInitialStock}
                  onChange={(e) => setGenInitialStock(e.target.value)}
                  className="w-full text-xs rounded-md border border-border-strong bg-canvas px-2.5 py-2 text-content"
                />
              </div>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleGenerateVariants}
                className="flex-1 whitespace-nowrap min-h-[36px]"
              >
                <FiPlus className="mr-1" />
                Generar variantes
              </Button>
            </div>
          </div>
        </div>

        {/* Grilla editable Color x Talle */}
        {gridModel.colors.length > 0 && gridModel.sizes.length > 0 ? (
          <div className="space-y-2">
            <div
              tabIndex={0}
              role="region"
              aria-label="Grilla editable de stock por color y talle"
              className="overflow-x-auto bg-surface border border-border rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <table className="min-w-full border-collapse text-xs">
                <thead className="bg-surface-elevated">
                  <tr>
                    <th className="sticky left-0 z-10 bg-surface-elevated px-3 py-2 text-left font-bold text-content border-b border-r border-border whitespace-nowrap">
                      Color \ Talle
                    </th>
                    {gridModel.sizes.map((size) => (
                      <th
                        key={size}
                        className="px-2 py-2 text-center font-bold text-content border-b border-border min-w-[66px]"
                      >
                        {size}
                      </th>
                    ))}
                    <th className="px-2.5 py-2 text-right font-bold text-content border-b border-border whitespace-nowrap">
                      Subtotal
                    </th>
                    <th className="px-2 py-2 border-b border-border" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {gridModel.colors.map((color) => {
                    const colorRowTotal = gridModel.sizes.reduce((sum, size) => {
                      const found = gridModel.cellMap.get(
                        `${color.toLowerCase()}::${size.toLowerCase()}`
                      );
                      if (!found || found.variant.active === false) return sum;
                      return sum + Math.max(0, Number(found.variant.stock || 0));
                    }, 0);

                    return (
                      <tr key={color} className="hover:bg-surface-elevated/30">
                        <td className="sticky left-0 z-10 bg-surface px-3 py-2 font-semibold text-content border-r border-border whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <span
                              className={`w-3 h-3 rounded-full shrink-0 ${
                                isLightSwatch(color)
                                  ? 'border border-border-strong'
                                  : 'border border-black/20'
                              }`}
                              style={{ background: getColorSwatchBackground(color) }}
                            />
                            <span>{color}</span>
                          </div>
                        </td>
                        {gridModel.sizes.map((size) => {
                          const cell = gridModel.cellMap.get(
                            `${color.toLowerCase()}::${size.toLowerCase()}`
                          );
                          if (!cell) {
                            return (
                              <td key={size} className="px-1.5 py-1.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleCreateSingleCell(color, size)}
                                  className="w-12 h-8 rounded border border-dashed border-border-strong text-[11px] text-content-secondary hover:border-brand hover:text-brand-deep"
                                  title={`Agregar talle ${size} en color ${color}`}
                                >
                                  +
                                </button>
                              </td>
                            );
                          }
                          const isCellActive = cell.variant.active !== false;
                          return (
                            <td key={size} className="px-1.5 py-1.5 text-center">
                              <input
                                type="number"
                                min="0"
                                value={cell.variant.stock}
                                onChange={(e) =>
                                  handleCellStockChange(color, size, e.target.value)
                                }
                                disabled={!isCellActive}
                                aria-label={`Stock ${color} talle ${size}`}
                                className={`w-14 text-center rounded border px-1 py-1 text-xs font-mono ${
                                  isCellActive
                                    ? 'border-border-strong bg-canvas text-content focus:border-brand focus:outline-none'
                                    : 'border-border bg-surface-elevated/40 text-content-secondary line-through'
                                }`}
                              />
                            </td>
                          );
                        })}
                        <td className="px-2.5 py-2 text-right font-mono font-bold text-content">
                          {colorRowTotal}
                        </td>
                        <td className="px-2 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveColorFromGrid(color)}
                            className="p-1 text-content-secondary hover:text-status-error rounded"
                            title={`Eliminar todas las variantes de color ${color}`}
                          >
                            <FiTrash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={() => setShowDetailedVariants((prev) => !prev)}
              className="text-xs font-semibold text-brand-deep hover:underline inline-flex items-center gap-1"
            >
              {showDetailedVariants ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />}
              <span>
                {showDetailedVariants
                  ? 'Ocultar edición individual (SKU, precio por talle y pausa)'
                  : `Editar SKU / precio / activar-pausar por variante (${formData.variants.length})`}
              </span>
            </button>

            {showDetailedVariants && (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1 pt-1">
                {formData.variants.map((v, idx) => (
                  <div
                    key={v.id || `${v.color}-${v.size}-${idx}`}
                    className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center p-2 rounded border border-border bg-surface text-xs"
                  >
                    <div className="font-semibold text-content truncate">
                      {v.color} · {v.size}
                    </div>
                    <input
                      type="text"
                      value={v.sku}
                      onChange={(e) => handleVariantChange(idx, 'sku', e.target.value)}
                      placeholder="SKU variante"
                      className="rounded border border-border-strong bg-canvas px-2 py-1 font-mono text-[11px]"
                    />
                    <input
                      type="number"
                      min="0"
                      value={v.price}
                      onChange={(e) => handleVariantChange(idx, 'price', e.target.value)}
                      placeholder="Minorista $"
                      className="rounded border border-border-strong bg-canvas px-2 py-1 text-[11px]"
                    />
                    <input
                      type="number"
                      min="0"
                      value={v.wholesalePrice ?? ''}
                      onChange={(e) =>
                        handleVariantChange(idx, 'wholesalePrice', e.target.value)
                      }
                      placeholder="Mayorista $"
                      className="rounded border border-border-strong bg-canvas px-2 py-1 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => handleToggleCellActive(idx)}
                      className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                        v.active !== false
                          ? 'bg-status-success-bg text-status-success border-status-success-border'
                          : 'bg-surface-elevated text-content-secondary border-border'
                      }`}
                    >
                      {v.active !== false ? 'Activa' : 'Pausada'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeVariantRow(idx)}
                      className="text-status-error hover:underline text-[11px] text-right"
                    >
                      Quitar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-content-secondary text-center py-2">
            Elegí colores y un rango de talles arriba, luego tocá <strong>Generar variantes</strong> para armar la grilla.
          </p>
        )}
      </div>

      {/* Carga de Imagen (por modelo general o por color) */}
      <div className="p-4 rounded-xl border border-border bg-surface-elevated/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <label className="block text-xs font-semibold text-content">
              Foto del Calzado (General o por Color)
            </label>
            <p className="text-[11px] text-content-secondary">
              Convención CLI: <code>{formData.sku || 'SKU'}-colorslug.jpg</code> o carga directa acá.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="image-target-select" className="text-xs font-medium text-content-secondary">
              Asociar a:
            </label>
            <select
              id="image-target-select"
              value={selectedImageTarget}
              onChange={(e) => setSelectedImageTarget(e.target.value)}
              className="text-xs rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-content font-semibold"
            >
              <option value="__general__">Modelo general ({formData.sku || 'SKU'})</option>
              {targetColorsForImages.map((c) => (
                <option key={c} value={c}>
                  Color: {c} {formData.colorImages?.[c] ? '✓' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileSelect}
          className="hidden"
        />

        {activePreviewUrl ? (
          <div className="flex items-center space-x-4 bg-surface p-3 rounded-lg border border-border">
            <img
              src={activePreviewUrl}
              alt="Vista previa"
              className="w-20 h-20 object-cover rounded border border-border"
              onError={(e) => {
                e.target.src = 'https://via.placeholder.com/80?text=Error';
              }}
            />
            <div className="flex-1 min-w-0 space-y-2">
              <p className="text-xs text-content-secondary truncate">
                {selectedTargetDirectUrl
                  ? selectedTargetDirectUrl.startsWith('data:')
                    ? `Imagen cargada para ${
                        selectedImageTarget === '__general__'
                          ? 'modelo general'
                          : `color ${selectedImageTarget}`
                      }`
                    : selectedTargetDirectUrl
                  : `Resuelta automáticamente (${activePreviewUrl})`}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                  className="text-xs bg-surface-elevated hover:bg-brand text-content hover:text-white px-2.5 py-1 rounded transition-colors flex items-center border border-border-strong font-medium"
                >
                  <FiRefreshCw className="mr-1 text-xs" /> Reemplazar foto
                </button>
                {selectedTargetDirectUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="text-xs bg-status-error-bg hover:bg-rose-600 text-status-error hover:text-white px-2.5 py-1 rounded transition-colors flex items-center border border-status-error-border font-medium"
                  >
                    <FiTrash2 className="mr-1 text-xs" /> Quitar
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingImage}
            className="w-full border border-dashed border-border-strong hover:border-brand rounded-lg p-5 text-center transition-colors cursor-pointer flex flex-col items-center justify-center group bg-surface"
          >
            <div className="w-10 h-10 rounded-full bg-surface-elevated text-brand-deep flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
              <FiUploadCloud size={20} />
            </div>
            <span className="text-xs font-semibold text-content">
              {uploadingImage
                ? 'Subiendo imagen...'
                : selectedImageTarget === '__general__'
                ? 'Subir foto general del modelo'
                : `Subir foto para color ${selectedImageTarget}`}
            </span>
            <span className="text-[11px] text-content-secondary mt-1">
              JPG, PNG o WEBP (Máx. 5MB)
            </span>
          </button>
        )}

        {uploadError && (
          <p className="text-xs text-status-error mt-2 bg-status-error-bg p-2 rounded border border-status-error-border font-medium">
            {uploadError}
          </p>
        )}

        <div className="mt-2.5 text-right">
          <button
            type="button"
            onClick={() => setShowUrlInput(!showUrlInput)}
            className="text-xs text-brand-deep hover:underline inline-flex items-center transition-colors font-semibold"
          >
            <FiLink className="mr-1 text-xs" />
            {showUrlInput ? 'Ocultar URL directa' : 'Ingresar URL de imagen'}
          </button>
        </div>

        {showUrlInput && (
          <div className="mt-2">
            <Input
              label={
                selectedImageTarget === '__general__'
                  ? 'URL directa del modelo'
                  : `URL directa para color ${selectedImageTarget}`
              }
              value={selectedTargetDirectUrl}
              onChange={(e) => setTargetImageUrl(e.target.value)}
              placeholder="https://ejemplo.com/foto.jpg"
            />
          </div>
        )}
      </div>

      <div>
        <label className="block text-xs font-semibold text-content-secondary mb-1.5">
          Descripción
        </label>
        <textarea
          name="description"
          rows="3"
          value={formData.description}
          onChange={handleChange}
          className="block w-full rounded-md border border-border-strong bg-surface text-content text-xs sm:text-sm p-3 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 placeholder:text-content-secondary/65"
          placeholder="Descripción de materiales, capellada, base y detalles..."
        />
      </div>

      <div className="sticky bottom-0 z-10 bg-surface/95 backdrop-blur-md border-t border-border pt-3 pb-1 -mx-1 px-1 flex items-center justify-between gap-3">
        <span className="text-xs text-content-secondary">
          Revisá talle y color antes de guardar
        </span>
        <Button
          type="submit"
          variant="primary"
          loading={loading || uploadingImage}
          disabled={uploadingImage}
          className="px-6 min-h-[44px]"
        >
          {initialData && (initialData.id || initialData._id)
            ? 'Guardar'
            : 'Guardar producto'}
        </Button>
      </div>
    </form>
  );
};

export default ProductForm;
