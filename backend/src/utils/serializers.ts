import { normalizeStoredImageUrl } from '../lib/r2';
import { prisma } from '../lib/prisma';

export async function shouldHideProfitForUser(userRole?: string): Promise<boolean> {
  if (userRole !== 'STAFF') return false;
  const setting = await prisma.systemSetting.findUnique({
    where: { id: 'default' },
  });
  return Boolean(setting?.hideProfitFromStaff);
}

/**
 * Escapes a value for CSV output and neutralizes spreadsheet formula injection (=, +, -, @, \t, \r)
 */
export function csvCell(v: unknown): string {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return `"${s.replace(/"/g, '""')}"`;
}

export interface PublicProductVariantDto {
  id: string;
  design_code: string;
  name: string | null;
  image_url: string | null;
  stock_qty: number;
  selling_price: number;
  display_order: number;
}

export interface PublicProductDto {
  id: string;
  slug: string;
  part_number: string;
  brand: string;
  brand_id: string;
  category_id: string;
  category_slug?: string;
  category_name: string;
  category: {
    id: string;
    slug: string;
    name: string;
  };
  condition: string;
  selling_price: number;
  stock_qty: number;
  low_stock_threshold: number;
  weight_kg: number;
  is_active: boolean;
  images: string[];
  variants: PublicProductVariantDto[];
  name: string;
  description: string;
  compatibility: Array<{
    id: string;
    make: string;
    model: string;
    year_from: number;
    year_to: number | null;
    chassis_code: string | null;
  }>;
  translations: {
    en: { name: string; description: string };
    si: { name: string; description: string };
    ta: { name: string; description: string };
  };
}

export function toPublicProductDto(product: any, locale: string = 'en'): PublicProductDto {
  const transMap: Record<string, { name: string; description: string }> = {
    en: { name: '', description: '' },
    si: { name: '', description: '' },
    ta: { name: '', description: '' },
  };

  if (Array.isArray(product.translations)) {
    product.translations.forEach((t: any) => {
      transMap[t.language] = {
        name: t.name || '',
        description: t.description || '',
      };
    });
  }

  // Selected locale translation with English fallback
  const activeTrans = transMap[locale] || transMap.en;
  const displayName = activeTrans.name || transMap.en.name || product.slug;
  const displayDesc = activeTrans.description || transMap.en.description || '';

  // Category name localization
  let catName = 'Spare Parts';
  if (product.category) {
    if (Array.isArray(product.category.translations)) {
      const catTrans =
        product.category.translations.find((t: any) => t.language === locale) ||
        product.category.translations.find((t: any) => t.language === 'en');
      if (catTrans && catTrans.name) {
        catName = catTrans.name;
      }
    }
  }

  // Sorted product images
  const images = Array.isArray(product.images)
    ? [...product.images]
        .sort((a: any, b: any) => (a.displayOrder || 0) - (b.displayOrder || 0))
        .map((img: any) => normalizeStoredImageUrl(img.imageUrl))
    : [];

  // Compatibility array
  const compatibility = Array.isArray(product.compatibilities)
    ? product.compatibilities.map((c: any) => ({
        id: c.id,
        make: c.make,
        model: c.model,
        year_from: c.yearFrom,
        year_to: c.yearTo,
        chassis_code: c.chassisCode,
      }))
    : [];

  const baseSellingPrice = Number(product.sellingPrice);
  const variants: PublicProductVariantDto[] = Array.isArray(product.variants)
    ? [...product.variants]
        .filter((v: any) => v.isActive !== false)
        .sort((a: any, b: any) => (a.displayOrder || 0) - (b.displayOrder || 0))
        .map((v: any) => ({
          id: v.id,
          design_code: v.designCode,
          name: v.name || null,
          image_url: v.imageUrl ? normalizeStoredImageUrl(v.imageUrl) : null,
          stock_qty: v.stockQty,
          selling_price:
            v.priceOverride !== null && v.priceOverride !== undefined
              ? Number(v.priceOverride)
              : baseSellingPrice,
          display_order: v.displayOrder || 0,
        }))
    : [];

  // If product has no primary gallery images yet, fall back to variant images for display
  const finalImages =
    images.length > 0
      ? images
      : variants.map((v) => v.image_url).filter((url): url is string => Boolean(url));

  const catSlug = product.category ? product.category.slug : '';

  // NOTICE: cost_price and internal fields are completely excluded!
  return {
    id: product.id,
    slug: product.slug,
    part_number: product.partNumber,
    brand: product.brand ? product.brand.name : '',
    brand_id: product.brandId,
    category_id: product.categoryId,
    category_slug: catSlug || undefined,
    category_name: catName,
    category: {
      id: product.categoryId,
      slug: catSlug,
      name: catName,
    },
    condition: product.condition ? product.condition.toLowerCase() : 'new',
    selling_price: baseSellingPrice,
    stock_qty: product.stockQty,
    low_stock_threshold: product.lowStockThreshold ?? 5,
    weight_kg: Number(product.weightKg),
    is_active: product.isActive,
    images: finalImages,
    variants,
    name: displayName,
    description: displayDesc,
    compatibility,
    translations: {
      en: transMap.en,
      si: transMap.si,
      ta: transMap.ta,
    },
  };
}

export function toPublicOrderDto(order: any) {
  return {
    orderCode: order.orderCode,
    customerName: order.customerName,
    phone: order.phone,
    secondaryPhone: order.secondaryPhone || null,
    whatsappPhone: order.whatsappPhone || null,
    address: order.address,
    district: order.district,
    deliveryCost: Number(order.deliveryCost),
    subtotal: Number(order.subtotal),
    total: Number(order.total),
    status: order.status,
    courierTrackingNo: order.courierTrackingNo || null,
    customerLanguage: order.customerLanguage,
    notes: order.notes,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: Array.isArray(order.items)
      ? order.items.map((item: any) => ({
          productId: item.productId,
          variantId: item.variantId || null,
          designCode: item.designCode || item.variant?.designCode || null,
          designName: item.designName || item.variant?.name || null,
          designImageUrl: item.variant?.imageUrl
            ? normalizeStoredImageUrl(item.variant.imageUrl)
            : null,
          qty: item.qty,
          unitPrice: Number(item.unitPrice),
          productName: item.product?.translations?.[0]?.name || item.product?.slug || '',
          partNumber: item.product?.partNumber || '',
          slug: item.product?.slug || '',
        }))
      : [],
  };
}
