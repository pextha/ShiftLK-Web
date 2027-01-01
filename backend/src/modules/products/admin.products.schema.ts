import { z } from 'zod';

const generateFallbackPartNumber = () =>
  `SLK-PRT-${Math.floor(1000 + Math.random() * 9000)}`;

const productVariantInputSchema = z.object({
  id: z.string().max(100).optional(),
  designCode: z.string().trim().min(1, 'Design ID is required').max(60),
  name: z.preprocess(
    (val) => (val === '' || val === undefined ? null : val),
    z.string().trim().max(191).nullable().optional()
  ),
  imageUrl: z.preprocess(
    (val) => (val === '' || val === undefined ? null : val),
    z.string().trim().max(1000).nullable().optional()
  ),
  stockQty: z.coerce.number().int().min(0, 'Design stock cannot be negative').default(0),
  priceOverride: z.preprocess(
    (val) => (val === '' || val === undefined || val === null ? null : val),
    z.coerce.number().positive('Design price must be positive').nullable().optional()
  ),
  displayOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

export const createProductSchema = z.object({
  slug: z.string().min(2).max(191),
  partNumber: z
    .string()
    .optional()
    .default('')
    .transform((val) => (val && val.trim()) || generateFallbackPartNumber()),
  brandId: z.string().min(1, 'Please select a brand'),
  categoryId: z.string().min(1, 'Please select a category'),
  condition: z.enum(['NEW', 'RECONDITIONED', 'USED']).default('NEW'),
  sellingPrice: z.coerce.number().positive('Selling price must be positive'),
  costPrice: z.coerce.number().min(0, 'Cost price cannot be negative').default(0),
  stockQty: z.coerce.number().int().min(0, 'Stock cannot be negative').default(0),
  lowStockThreshold: z.coerce.number().int().min(1, 'Threshold must be at least 1').default(5),
  weightKg: z.coerce.number().positive().default(1.0),
  isActive: z.boolean().default(true),
  translations: z
    .array(
      z.object({
        language: z.enum(['en', 'si', 'ta']),
        name: z.string().min(1, 'Product name is required'),
        description: z.string().default(''),
      })
    )
    .min(1, 'At least one translation is required'),
  images: z
    .array(
      z.object({
        imageUrl: z.string().min(1, 'Image URL cannot be empty'),
        displayOrder: z.coerce.number().default(0),
        isPrimary: z.boolean().default(false),
      })
    )
    .optional(),
  compatibilities: z
    .array(
      z.object({
        make: z.string().min(1),
        model: z.string().min(1),
        yearFrom: z.coerce.number().int(),
        yearTo: z.preprocess(
          (val) => (val === '' || val === undefined ? null : val),
          z.coerce.number().int().nullable().optional()
        ),
        chassisCode: z.preprocess(
          (val) => (val === '' || val === undefined ? null : val),
          z.string().nullable().optional()
        ),
      })
    )
    .optional(),
  variants: z.array(productVariantInputSchema).max(200).optional(),
});

export const updateProductSchema = z.object({
  slug: z.string().min(2).max(191).optional(),
  partNumber: z
    .string()
    .optional()
    .transform((val) =>
      val === undefined ? undefined : val.trim() || generateFallbackPartNumber()
    ),
  brandId: z.string().min(1, 'Please select a brand').optional(),
  categoryId: z.string().min(1, 'Please select a category').optional(),
  condition: z.enum(['NEW', 'RECONDITIONED', 'USED']).optional(),
  sellingPrice: z.coerce.number().positive('Selling price must be positive').optional(),
  costPrice: z.coerce.number().min(0, 'Cost price cannot be negative').optional(),
  stockQty: z.coerce.number().int().min(0, 'Stock cannot be negative').optional(),
  lowStockThreshold: z.coerce.number().int().min(1, 'Threshold must be at least 1').optional(),
  weightKg: z.coerce.number().positive().optional(),
  isActive: z.boolean().optional(),
  translations: z
    .array(
      z.object({
        language: z.enum(['en', 'si', 'ta']),
        name: z.string().min(1, 'Product name is required'),
        description: z.string().default(''),
      })
    )
    .min(1, 'At least one translation is required')
    .optional(),
  images: z
    .array(
      z.object({
        imageUrl: z.string().min(1, 'Image URL cannot be empty'),
        displayOrder: z.coerce.number().default(0),
        isPrimary: z.boolean().default(false),
      })
    )
    .optional(),
  compatibilities: z
    .array(
      z.object({
        make: z.string().min(1),
        model: z.string().min(1),
        yearFrom: z.coerce.number().int(),
        yearTo: z.preprocess(
          (val) => (val === '' || val === undefined ? null : val),
          z.coerce.number().int().nullable().optional()
        ),
        chassisCode: z.preprocess(
          (val) => (val === '' || val === undefined ? null : val),
          z.string().nullable().optional()
        ),
      })
    )
    .optional(),
  variants: z.array(productVariantInputSchema).max(200).optional(),
});

export const stockAdjustmentSchema = z.object({
  quantityChange: z.coerce.number().int().min(-100000).max(100000),
  reason: z.enum(['RESTOCK', 'DAMAGE', 'RETURN', 'AUDIT_CORRECTION', 'OTHER']),
  note: z.string().max(300).optional(),
});

export const restockProductSchema = z.object({
  quantity: z.coerce.number().int().min(1, 'Restock quantity must be at least 1').max(100000),
  newCostPrice: z.coerce.number().min(0, 'Cost price cannot be negative').max(10000000).optional().nullable(),
  note: z.string().max(300).optional(),
});

export const inlineStockSchema = z.object({
  newQty: z.coerce.number().int().min(0).max(1000000).optional(),
  delta: z.coerce.number().int().min(-100000).max(100000).optional(),
  note: z.string().max(300).optional(),
});

export const bulkProductsSchema = z.object({
  action: z.enum(['ACTIVATE', 'DEACTIVATE', 'UPDATE_STOCK']),
  productIds: z.array(z.string().min(1).max(100)).min(1).max(500),
  stockAdjustment: z.coerce.number().int().min(-100000).max(100000).optional(),
});
