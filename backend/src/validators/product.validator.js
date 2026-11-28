import { z } from 'zod';

export const productVariantSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().min(1, 'El SKU de la variante es obligatorio'),
  size: z.string().trim().min(1, 'El talle de la variante es obligatorio'),
  color: z.string().trim().min(1, 'El color de la variante es obligatorio'),
  price: z
    .number({ required_error: 'El precio minorista de la variante es obligatorio' })
    .nonnegative('El precio no puede ser negativo'),
  wholesalePrice: z
    .number()
    .positive('El precio mayorista debe ser mayor a 0')
    .optional()
    .nullable(),
  stock: z.number().int().nonnegative('El stock no puede ser negativo').optional().default(0),
  active: z.boolean().optional().default(true),
});

const validateUniqueVariantCombinations = (data, ctx) => {
  if (!Array.isArray(data.variants) || data.variants.length === 0) return;
  const seen = new Set();
  data.variants.forEach((v, idx) => {
    const colorKey = String(v.color || '').trim().toLowerCase();
    const sizeKey = String(v.size || '').trim().toLowerCase();
    const comboKey = `${colorKey}::${sizeKey}`;
    if (seen.has(comboKey)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['variants', idx],
        message: `Ya existe una variante para Color: ${v.color} · Talle: ${v.size}`,
      });
    } else {
      seen.add(comboKey);
    }
  });
};

export const createProductSchema = z
  .object({
    name: z.string().trim().min(1, 'El nombre es obligatorio'),
    price: z
      .number({ required_error: 'El precio minorista es obligatorio' })
      .nonnegative('El precio no puede ser negativo'),
    wholesalePrice: z
      .number()
      .positive('El precio mayorista debe ser mayor a 0')
      .optional()
      .nullable(),
    transferPrice: z.number().positive().optional().nullable(),
    stock: z.number().int().nonnegative().optional().default(0),
    sku: z.string().trim().optional().nullable(),
    categoryId: z.string().trim().optional().nullable(),
    badge: z.string().trim().optional().nullable(),
    featured: z.boolean().optional(),
    brand: z.string().trim().optional().nullable(),
    imageUrl: z.string().trim().optional().nullable(),
    colorImages: z
      .record(z.union([z.string(), z.array(z.string())]))
      .optional()
      .nullable(),
    description: z.string().optional().nullable().default(''),
    active: z.boolean().optional().default(true),
    variants: z.array(productVariantSchema).optional(),
    tagIds: z.array(z.string()).optional(),
  })
  .superRefine(validateUniqueVariantCombinations);

export const updateProductSchema = createProductSchema
  .innerType()
  .partial()
  .superRefine(validateUniqueVariantCombinations);
