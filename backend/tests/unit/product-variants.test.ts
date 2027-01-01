import { describe, it, expect } from 'vitest';
import { createProductSchema, updateProductSchema } from '../../src/modules/products/admin.products.schema';
import { createReservationSchema, createOrderSchema } from '../../src/modules/orders/orders.schema';
import { toPublicProductDto, toPublicOrderDto } from '../../src/utils/serializers';

describe('Product Designs / Variants Schemas & Serializers', () => {
  it('validates createProductSchema with multiple sticker designs', () => {
    const parsed = createProductSchema.parse({
      slug: 'a4-normal-body-sticker-sheet',
      partNumber: 'ST-A4001',
      brandId: 'brand-1',
      categoryId: 'cat-stickers',
      condition: 'NEW',
      sellingPrice: 590,
      costPrice: 300,
      stockQty: 0,
      weightKg: 0.02,
      translations: [{ language: 'en', name: 'A4 Normal Body Sticker Sheet', description: 'Waterproof' }],
      variants: [
        { designCode: 'D-01', name: 'Repsol 93', imageUrl: '/api/v1/media/products/d1.jpg', stockQty: 8 },
        { designCode: 'D-02', name: 'Monster Red', imageUrl: '/api/v1/media/products/d2.jpg', stockQty: 5 },
      ],
    });

    expect(parsed.variants).toHaveLength(2);
    expect(parsed.variants![0].designCode).toBe('D-01');
    expect(parsed.variants![0].stockQty).toBe(8);
    expect(parsed.variants![1].priceOverride).toBeNull();
  });

  it('rejects empty designCode in updateProductSchema', () => {
    const res = updateProductSchema.safeParse({
      variants: [{ designCode: '   ', stockQty: 5 }],
    });
    expect(res.success).toBe(false);
  });

  it('accepts both legacy single-item and multi-design batch createReservationSchema payloads', () => {
    const single = createReservationSchema.parse({ productId: 'prod-1', qty: 2 });
    expect(single).toEqual({ productId: 'prod-1', qty: 2 });

    const batch = createReservationSchema.parse({
      items: [
        { productId: 'prod-1', variantId: 'var-1', qty: 2 },
        { productId: 'prod-1', variantId: 'var-2', qty: 3 },
      ],
    });
    expect('items' in batch && batch.items).toHaveLength(2);
  });

  it('accepts variantId per line item in createOrderSchema', () => {
    const parsed = createOrderSchema.parse({
      customerName: 'Kasun Bandara',
      phone: '0771234567',
      address: '53/1 Palagama Road, Polgasowita',
      district: 'Colombo',
      paymentSlipUrl: '/api/v1/media/slips/slip1.jpg',
      items: [
        { productId: 'prod-1', variantId: 'var-1', qty: 2 },
        { productId: 'prod-1', variantId: 'var-2', qty: 1 },
      ],
    });
    expect(parsed.items).toHaveLength(2);
    expect(parsed.items[0].variantId).toBe('var-1');
    expect(parsed.items[1].variantId).toBe('var-2');
  });

  it('serializes active variants cleanly in toPublicProductDto without exposing cost_price', () => {
    const dto = toPublicProductDto(
      {
        id: 'prod-1',
        slug: 'a4-stickers',
        partNumber: 'ST-A4001',
        brandId: 'b1',
        brand: { name: 'Universal' },
        categoryId: 'c1',
        category: { slug: 'body-stickers', translations: [{ language: 'en', name: 'Body Stickers' }] },
        condition: 'NEW',
        sellingPrice: 590,
        costPrice: 250,
        stockQty: 13,
        lowStockThreshold: 5,
        weightKg: 0.02,
        isActive: true,
        translations: [{ language: 'en', name: 'A4 Body Sticker', description: 'Test' }],
        images: [],
        compatibilities: [],
        variants: [
          {
            id: 'v2',
            designCode: 'D-02',
            name: 'Red Bull',
            imageUrl: '/api/v1/media/products/d2.jpg',
            stockQty: 5,
            priceOverride: 650,
            displayOrder: 1,
            isActive: true,
          },
          {
            id: 'v1',
            designCode: 'D-01',
            name: 'Repsol 93',
            imageUrl: '/api/v1/media/products/d1.jpg',
            stockQty: 8,
            priceOverride: null,
            displayOrder: 0,
            isActive: true,
          },
          {
            id: 'v3',
            designCode: 'D-03',
            name: 'Hidden',
            imageUrl: null,
            stockQty: 10,
            priceOverride: null,
            displayOrder: 2,
            isActive: false,
          },
        ],
      },
      'en'
    );

    expect((dto as any).cost_price).toBeUndefined();
    expect(dto.variants).toHaveLength(2);
    expect(dto.variants[0].design_code).toBe('D-01');
    expect(dto.variants[0].selling_price).toBe(590);
    expect(dto.variants[1].design_code).toBe('D-02');
    expect(dto.variants[1].selling_price).toBe(650);
    // Falls back to variant images when product gallery images are empty
    expect(dto.images).toEqual([
      '/api/v1/media/products/d1.jpg',
      '/api/v1/media/products/d2.jpg',
    ]);
  });

  it('includes designCode and designName in toPublicOrderDto items', () => {
    const orderDto = toPublicOrderDto({
      orderCode: 'SHK-00125',
      customerName: 'Kasun',
      phone: '+94771234567',
      address: 'Polgasowita',
      district: 'Colombo',
      deliveryCost: 220,
      subtotal: 1770,
      total: 1990,
      status: 'PENDING',
      customerLanguage: 'si',
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [
        {
          productId: 'prod-1',
          variantId: 'v1',
          designCode: 'D-01',
          designName: 'Repsol 93',
          qty: 3,
          unitPrice: 590,
          product: { slug: 'a4-stickers', partNumber: 'ST-A4001', translations: [{ name: 'A4 Stickers' }] },
        },
      ],
    });

    expect(orderDto.items[0].designCode).toBe('D-01');
    expect(orderDto.items[0].designName).toBe('Repsol 93');
    expect(orderDto.items[0].variantId).toBe('v1');
  });
});
