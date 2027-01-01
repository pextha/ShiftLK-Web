import crypto from 'crypto';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../middlewares/errorHandler';
import { validateSriLankanPhone } from '../../utils/phoneValidator';
import { buildWhatsAppOrderMessage, getWhatsAppUrl } from '../../utils/whatsapp';
import { sendCustomerOrderConfirmationWhatsApp } from '../../utils/whatsappCloud';
import { formatLKR } from '../../utils/currency';
import { deliveryService } from '../delivery/delivery.service';
import { generateNextOrderCode } from '../../utils/orderCode';
import { toPublicOrderDto } from '../../utils/serializers';
import { normalizeStoredImageUrl } from '../../lib/r2';
import { z } from 'zod';
import { createOrderSchema } from './orders.schema';

type CreateOrderInput = z.infer<typeof createOrderSchema>;

export interface ReservationItemInput {
  productId: string;
  variantId?: string;
  qty: number;
}

const RESERVATION_DURATION_MS = 10 * 60 * 1000; // 10 minutes
const RESERVATION_EXTENSION_MS = 5 * 60 * 1000; // +5 minutes

function itemKey(productId: string, variantId?: string | null): string {
  return `${productId}::${variantId || ''}`;
}

export class OrdersService {
  constructor() {
    // Periodic background sweep every 30s to release expired stock reservations
    const timer = setInterval(() => {
      this.releaseExpiredReservations().catch(() => {});
    }, 30_000);
    if (typeof timer.unref === 'function') {
      timer.unref();
    }
  }

  /**
   * Finds all ACTIVE reservations past expiresAt, marks them EXPIRED, and restores stockQty (product + variant)
   */
  async releaseExpiredReservations(): Promise<number> {
    const now = new Date();
    const expiredList = await prisma.stockReservation.findMany({
      where: {
        status: 'ACTIVE',
        expiresAt: { lte: now },
      },
    });

    if (expiredList.length === 0) return 0;

    let releasedCount = 0;
    for (const resItem of expiredList) {
      await prisma.$transaction(async (tx) => {
        const claimed = await tx.stockReservation.updateMany({
          where: { id: resItem.id, status: 'ACTIVE' },
          data: { status: 'EXPIRED' },
        });

        if (claimed.count > 0) {
          if (resItem.variantId) {
            await tx.$executeRawUnsafe(
              'UPDATE product_variants SET stock_qty = stock_qty + ?, updated_at = NOW() WHERE id = ?',
              resItem.qty,
              resItem.variantId
            );
          }
          await tx.$executeRawUnsafe(
            'UPDATE products SET stock_qty = stock_qty + ?, updated_at = NOW() WHERE id = ?',
            resItem.qty,
            resItem.productId
          );
          releasedCount++;
        }
      });
    }

    return releasedCount;
  }

  /**
   * Temporarily deducts stock for 10 minutes when a customer enters the Direct Buy form.
   * Supports both single product and multiple selected designs (variants) in one atomic group!
   */
  async createReservation(
    inputOrProductId: string | ReservationItemInput[],
    legacyQty?: number
  ) {
    await this.releaseExpiredReservations();

    const rawItems: ReservationItemInput[] = Array.isArray(inputOrProductId)
      ? inputOrProductId
      : [{ productId: inputOrProductId, qty: Number(legacyQty || 1) }];

    if (rawItems.length === 0) {
      throw new AppError('ITEMS_REQUIRED', 'At least one item is required for reservation', 400);
    }

    // Merge duplicate (productId, variantId) pairs
    const mergedMap = new Map<string, ReservationItemInput>();
    for (const item of rawItems) {
      const k = itemKey(item.productId, item.variantId);
      const existing = mergedMap.get(k);
      if (existing) {
        existing.qty += item.qty;
      } else {
        mergedMap.set(k, {
          productId: item.productId,
          variantId: item.variantId || undefined,
          qty: item.qty,
        });
      }
    }
    const mergedItems = Array.from(mergedMap.values());

    return prisma.$transaction(async (tx) => {
      const groupId = `rsv_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
      const expiresAt = new Date(Date.now() + RESERVATION_DURATION_MS);

      const variantRemainingStocks: Record<string, number> = {};
      const productRemainingStocks: Record<string, number> = {};
      let totalQty = 0;

      for (const item of mergedItems) {
        const [lockedProd] = (await tx.$queryRawUnsafe(
          'SELECT id, slug, stock_qty, is_active FROM products WHERE id = ? FOR UPDATE',
          item.productId
        )) as Array<{ id: string; slug: string; stock_qty: number; is_active: number | boolean }>;

        if (!lockedProd || !lockedProd.is_active) {
          throw new AppError('PRODUCT_NOT_AVAILABLE', 'This product is no longer available', 400);
        }

        if (item.variantId) {
          const [lockedVar] = (await tx.$queryRawUnsafe(
            'SELECT id, product_id, design_code, stock_qty, is_active FROM product_variants WHERE id = ? FOR UPDATE',
            item.variantId
          )) as Array<{
            id: string;
            product_id: string;
            design_code: string;
            stock_qty: number;
            is_active: number | boolean;
          }>;

          if (!lockedVar || !lockedVar.is_active || lockedVar.product_id !== item.productId) {
            throw new AppError(
              'VARIANT_NOT_AVAILABLE',
              'One of the selected designs is no longer available',
              400
            );
          }

          if (Number(lockedVar.stock_qty) < item.qty) {
            throw new AppError(
              'INSUFFICIENT_STOCK',
              `Insufficient stock for Design ${lockedVar.design_code}. Available: ${lockedVar.stock_qty}, Requested: ${item.qty}`,
              400
            );
          }

          await tx.$executeRawUnsafe(
            'UPDATE product_variants SET stock_qty = stock_qty - ?, updated_at = NOW() WHERE id = ?',
            item.qty,
            item.variantId
          );
          variantRemainingStocks[item.variantId] = Number(lockedVar.stock_qty) - item.qty;
        }

        if (Number(lockedProd.stock_qty) < item.qty) {
          throw new AppError(
            'INSUFFICIENT_STOCK',
            `Insufficient stock available. Available: ${lockedProd.stock_qty}, Requested: ${item.qty}`,
            400
          );
        }

        await tx.$executeRawUnsafe(
          'UPDATE products SET stock_qty = stock_qty - ?, updated_at = NOW() WHERE id = ?',
          item.qty,
          item.productId
        );
        productRemainingStocks[item.productId] = Number(lockedProd.stock_qty) - item.qty;

        await tx.stockReservation.create({
          data: {
            groupId,
            productId: item.productId,
            variantId: item.variantId || null,
            qty: item.qty,
            status: 'ACTIVE',
            expiresAt,
          },
        });

        totalQty += item.qty;
      }

      const primaryProductId = mergedItems[0].productId;

      return {
        reservationId: groupId,
        productId: primaryProductId,
        qty: totalQty,
        remainingStock: productRemainingStocks[primaryProductId] ?? 0,
        variantRemainingStocks,
        expiresAt: expiresAt.toISOString(),
        serverTime: new Date().toISOString(),
        durationSeconds: Math.floor(RESERVATION_DURATION_MS / 1000),
      };
    });
  }

  /**
   * Extends an active stock reservation (single or multi-design group) by +5 minutes
   */
  async extendReservation(reservationId: string) {
    await this.releaseExpiredReservations();

    return prisma.$transaction(async (tx) => {
      const rows = await tx.stockReservation.findMany({
        where: {
          OR: [{ id: reservationId }, { groupId: reservationId }],
          status: 'ACTIVE',
        },
      });

      if (rows.length === 0) {
        throw new AppError(
          'RESERVATION_EXPIRED',
          'Your stock reservation has already expired. Please re-open the order form.',
          400
        );
      }

      const maxExtended = Math.max(...rows.map((r) => r.extendedCount));
      if (maxExtended >= 3) {
        throw new AppError(
          'MAX_EXTENSIONS_REACHED',
          'Maximum time extensions reached for this reservation.',
          400
        );
      }

      const latestExpiry = Math.max(...rows.map((r) => r.expiresAt.getTime()), Date.now());
      const newExpiresAt = new Date(latestExpiry + RESERVATION_EXTENSION_MS);

      await tx.stockReservation.updateMany({
        where: {
          id: { in: rows.map((r) => r.id) },
          status: 'ACTIVE',
        },
        data: {
          expiresAt: newExpiresAt,
          extendedCount: maxExtended + 1,
        },
      });

      return {
        reservationId,
        expiresAt: newExpiresAt.toISOString(),
        extendedCount: maxExtended + 1,
        serverTime: new Date().toISOString(),
      };
    });
  }

  /**
   * Releases an active stock reservation (single or multi-design group) immediately
   */
  async releaseReservation(reservationId: string) {
    return prisma.$transaction(async (tx) => {
      const rows = await tx.stockReservation.findMany({
        where: {
          OR: [{ id: reservationId }, { groupId: reservationId }],
          status: 'ACTIVE',
        },
      });

      if (rows.length === 0) {
        return { released: false, productId: undefined };
      }

      let totalRestored = 0;
      const affectedProductIds = new Set<string>();
      const affectedVariantIds = new Set<string>();

      for (const row of rows) {
        const claimed = await tx.stockReservation.updateMany({
          where: { id: row.id, status: 'ACTIVE' },
          data: { status: 'RELEASED' },
        });

        if (claimed.count > 0) {
          if (row.variantId) {
            await tx.$executeRawUnsafe(
              'UPDATE product_variants SET stock_qty = stock_qty + ?, updated_at = NOW() WHERE id = ?',
              row.qty,
              row.variantId
            );
            affectedVariantIds.add(row.variantId);
          }
          await tx.$executeRawUnsafe(
            'UPDATE products SET stock_qty = stock_qty + ?, updated_at = NOW() WHERE id = ?',
            row.qty,
            row.productId
          );
          affectedProductIds.add(row.productId);
          totalRestored += row.qty;
        }
      }

      const primaryProductId = rows[0].productId;
      const updatedProd = await tx.product.findUnique({
        where: { id: primaryProductId },
        select: { stockQty: true },
      });

      const variantStocks: Record<string, number> = {};
      if (affectedVariantIds.size > 0) {
        const refreshedVariants = await tx.productVariant.findMany({
          where: { id: { in: Array.from(affectedVariantIds) } },
          select: { id: true, stockQty: true },
        });
        for (const v of refreshedVariants) {
          variantStocks[v.id] = v.stockQty;
        }
      }

      return {
        released: totalRestored > 0,
        productId: primaryProductId,
        restoredQty: totalRestored,
        currentStock: updatedProd?.stockQty ?? 0,
        variantStocks,
      };
    });
  }

  async createOrder(input: CreateOrderInput) {
    // 0. Clean up any expired reservations first
    await this.releaseExpiredReservations();

    // 1. Honeypot check
    if (input._hp && input._hp.trim().length > 0) {
      throw new AppError('SPAM_DETECTED', 'Invalid request', 400);
    }

    // 2. Validate Sri Lankan Phone (Primary + Optional Secondary)
    const phoneValidation = validateSriLankanPhone(input.phone);
    if (!phoneValidation.isValid) {
      throw new AppError('INVALID_PHONE', phoneValidation.error || 'Invalid phone number', 400);
    }

    let formattedSecondaryPhone: string | null = null;
    let localSecondaryPhone: string | null = null;
    if (input.secondaryPhone && input.secondaryPhone.trim().length > 0) {
      const secValidation = validateSriLankanPhone(input.secondaryPhone.trim());
      if (!secValidation.isValid) {
        throw new AppError(
          'INVALID_SECONDARY_PHONE',
          secValidation.error || 'Invalid secondary phone number',
          400
        );
      }
      formattedSecondaryPhone = secValidation.formattedInternational;
      localSecondaryPhone = secValidation.formattedLocal;
    }

    let formattedWhatsAppPhone: string = phoneValidation.formattedInternational;
    if (input.whatsappPhone && input.whatsappPhone.trim().length > 0) {
      const waValidation = validateSriLankanPhone(input.whatsappPhone.trim());
      if (!waValidation.isValid) {
        throw new AppError(
          'INVALID_WHATSAPP_PHONE',
          waValidation.error || 'Invalid WhatsApp phone number',
          400
        );
      }
      formattedWhatsAppPhone = waValidation.formattedInternational;
    }

    // 3. Find and validate district
    const zone = await prisma.deliveryZone.findUnique({
      where: { district: input.district },
    });

    if (!zone || !zone.isActive) {
      throw new AppError(
        'INVALID_DISTRICT',
        `District "${input.district}" is not a recognized delivery destination`,
        400
      );
    }

    // Check active reservations (single or batch group) if provided
    const activeReservations = input.reservationId
      ? await prisma.stockReservation.findMany({
          where: {
            OR: [{ id: input.reservationId }, { groupId: input.reservationId }],
            status: 'ACTIVE',
            expiresAt: { gt: new Date() },
          },
        })
      : [];

    const reservedByKey = new Map<string, number>();
    for (const r of activeReservations) {
      const k = itemKey(r.productId, r.variantId);
      reservedByKey.set(k, (reservedByKey.get(k) || 0) + r.qty);
    }

    // 4. Merge duplicate (productId, variantId) items and batch-fetch products with variants
    const mergedItemsMap = new Map<string, { productId: string; variantId?: string; qty: number }>();
    for (const item of input.items) {
      const vId = item.variantId && item.variantId.trim() ? item.variantId.trim() : undefined;
      const k = itemKey(item.productId, vId);
      const existing = mergedItemsMap.get(k);
      if (existing) {
        existing.qty += item.qty;
      } else {
        mergedItemsMap.set(k, {
          productId: item.productId,
          variantId: vId,
          qty: item.qty,
        });
      }
    }
    const mergedItems = Array.from(mergedItemsMap.values());

    const uniqueProductIds = Array.from(new Set(mergedItems.map((i) => i.productId)));
    const dbProducts = await prisma.product.findMany({
      where: { id: { in: uniqueProductIds } },
      include: {
        category: true,
        brand: true,
        translations: true,
        variants: { where: { isActive: true } },
      },
    });
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    let subtotal = 0;
    let totalWeightKg = 0;
    let allItemsAreStickers = mergedItems.length > 0;

    const validatedItems: Array<{
      productId: string;
      variantId: string | null;
      designCode: string | null;
      designName: string | null;
      qty: number;
      unitPrice: number;
      unitCost: number;
      productName: string;
      partNumber: string;
      brandName: string;
      condition: string;
    }> = [];

    for (const item of mergedItems) {
      const product = productMap.get(item.productId);

      if (!product || !product.isActive) {
        throw new AppError(
          'PRODUCT_NOT_AVAILABLE',
          `Product ${item.productId} is no longer available`,
          400
        );
      }

      const trans =
        product.translations.find((t) => t.language === input.locale) ||
        product.translations.find((t) => t.language === 'en') ||
        product.translations[0];
      const productName = trans ? trans.name : product.slug;

      const k = itemKey(item.productId, item.variantId);
      const reservedQty = reservedByKey.get(k) || 0;

      let chosenVariant: (typeof product.variants)[number] | null = null;

      if (item.variantId) {
        chosenVariant = product.variants.find((v) => v.id === item.variantId) || null;
        if (!chosenVariant) {
          throw new AppError(
            'VARIANT_NOT_AVAILABLE',
            `Selected design is no longer available for "${productName}"`,
            400
          );
        }
        if (chosenVariant.stockQty + reservedQty < item.qty) {
          throw new AppError(
            'INSUFFICIENT_STOCK',
            `Insufficient stock for "${productName}" (Design ${chosenVariant.designCode}). Available: ${chosenVariant.stockQty + reservedQty}, Requested: ${item.qty}`,
            400
          );
        }
      } else if (product.variants.length > 0) {
        throw new AppError(
          'VARIANT_REQUIRED',
          `Please select at least one design for "${productName}"`,
          400
        );
      } else {
        if (product.stockQty + reservedQty < item.qty) {
          throw new AppError(
            'INSUFFICIENT_STOCK',
            `Insufficient stock for "${productName}". Available: ${product.stockQty + reservedQty}, Requested: ${item.qty}`,
            400
          );
        }
      }

      if (product.category?.slug !== 'body-stickers') {
        allItemsAreStickers = false;
      }

      const unitPrice =
        chosenVariant && chosenVariant.priceOverride !== null
          ? Number(chosenVariant.priceOverride)
          : Number(product.sellingPrice);
      const unitCost = Number(product.costPrice);
      const itemWeight = Number(product.weightKg || 1.0) * item.qty;

      subtotal += unitPrice * item.qty;
      totalWeightKg += itemWeight;

      validatedItems.push({
        productId: product.id,
        variantId: chosenVariant ? chosenVariant.id : null,
        designCode: chosenVariant ? chosenVariant.designCode : null,
        designName: chosenVariant ? chosenVariant.name : null,
        qty: item.qty,
        unitPrice,
        unitCost,
        productName,
        partNumber: product.partNumber,
        brandName: product.brand ? product.brand.name : '',
        condition: product.condition,
      });
    }

    // 5. Compute server-side shipping fee (respecting admin sticker courier setting)
    const sysSetting = await prisma.systemSetting.findUnique({
      where: { id: 'default' },
    });
    const useStickerSpeedPost =
      allItemsAreStickers && !Boolean(sysSetting?.enableDistrictCourierForStickers);

    const deliveryCost = deliveryService.calculateShipping(
      zone,
      totalWeightKg,
      useStickerSpeedPost
    );
    const grandTotal = subtotal + deliveryCost;
    const normalizedSlipUrl = normalizeStoredImageUrl(input.paymentSlipUrl);
    const transferRemark = (input.transferRemark || input.customerName).trim();

    // 6. Atomic Transaction: consume reservation (or deduct stock), create StockMovement, and insert Order + Items
    const createdOrder = await prisma.$transaction(async (tx) => {
      const orderCode = await generateNextOrderCode(tx);

      const activeResRows = input.reservationId
        ? await tx.stockReservation.findMany({
            where: {
              OR: [{ id: input.reservationId }, { groupId: input.reservationId }],
              status: 'ACTIVE',
            },
          })
        : [];

      const consumedResIds = new Set<string>();

      for (const item of validatedItems) {
        let consumedFromReservation = false;

        const matchingRow = activeResRows.find(
          (r) =>
            !consumedResIds.has(r.id) &&
            r.productId === item.productId &&
            (r.variantId || null) === (item.variantId || null)
        );

        if (matchingRow) {
          const claimed = await tx.stockReservation.updateMany({
            where: { id: matchingRow.id, status: 'ACTIVE' },
            data: { status: 'CONSUMED' },
          });

          if (claimed.count > 0) {
            consumedResIds.add(matchingRow.id);
            consumedFromReservation = true;

            const diff = item.qty - matchingRow.qty;
            if (diff > 0) {
              if (item.variantId) {
                const [lockedVar] = (await tx.$queryRawUnsafe(
                  'SELECT id, stock_qty FROM product_variants WHERE id = ? FOR UPDATE',
                  item.variantId
                )) as Array<{ id: string; stock_qty: number }>;
                if (!lockedVar || Number(lockedVar.stock_qty) < diff) {
                  throw new AppError(
                    'INSUFFICIENT_STOCK',
                    `Insufficient stock for additional quantity of Design ${item.designCode}`,
                    400
                  );
                }
                await tx.$executeRawUnsafe(
                  'UPDATE product_variants SET stock_qty = stock_qty - ?, updated_at = NOW() WHERE id = ?',
                  diff,
                  item.variantId
                );
              }
              const [lockedProd] = (await tx.$queryRawUnsafe(
                'SELECT id, stock_qty FROM products WHERE id = ? FOR UPDATE',
                item.productId
              )) as Array<{ id: string; stock_qty: number }>;
              if (!lockedProd || Number(lockedProd.stock_qty) < diff) {
                throw new AppError(
                  'INSUFFICIENT_STOCK',
                  'Insufficient stock for additional quantity',
                  400
                );
              }
              await tx.$executeRawUnsafe(
                'UPDATE products SET stock_qty = stock_qty - ?, updated_at = NOW() WHERE id = ?',
                diff,
                item.productId
              );
            } else if (diff < 0) {
              const restoreQty = Math.abs(diff);
              if (item.variantId) {
                await tx.$executeRawUnsafe(
                  'UPDATE product_variants SET stock_qty = stock_qty + ?, updated_at = NOW() WHERE id = ?',
                  restoreQty,
                  item.variantId
                );
              }
              await tx.$executeRawUnsafe(
                'UPDATE products SET stock_qty = stock_qty + ?, updated_at = NOW() WHERE id = ?',
                restoreQty,
                item.productId
              );
            }
          }
        }

        if (!consumedFromReservation) {
          if (item.variantId) {
            const [lockedVar] = (await tx.$queryRawUnsafe(
              'SELECT id, stock_qty FROM product_variants WHERE id = ? FOR UPDATE',
              item.variantId
            )) as Array<{ id: string; stock_qty: number }>;
            if (!lockedVar || Number(lockedVar.stock_qty) < item.qty) {
              throw new AppError(
                'INSUFFICIENT_STOCK',
                `Reservation expired and stock is no longer sufficient for ${item.productName} (Design ${item.designCode})`,
                400
              );
            }
            await tx.$executeRawUnsafe(
              'UPDATE product_variants SET stock_qty = stock_qty - ?, updated_at = NOW() WHERE id = ?',
              item.qty,
              item.variantId
            );
          }

          const [lockedProd] = (await tx.$queryRawUnsafe(
            'SELECT id, stock_qty FROM products WHERE id = ? FOR UPDATE',
            item.productId
          )) as Array<{ id: string; stock_qty: number }>;

          if (!lockedProd || Number(lockedProd.stock_qty) < item.qty) {
            throw new AppError(
              'INSUFFICIENT_STOCK',
              `Reservation expired and stock is no longer sufficient for ${item.productName}`,
              400
            );
          }

          await tx.$executeRawUnsafe(
            'UPDATE products SET stock_qty = stock_qty - ?, updated_at = NOW() WHERE id = ?',
            item.qty,
            item.productId
          );
        }

        // Permanent stock movement audit record
        const designNote = item.designCode ? ` [Design: ${item.designCode}]` : '';
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            changeQty: -item.qty,
            reason: 'ORDER_CONFIRMED',
            note: `Order ${orderCode}${designNote} placed with Bank Slip (Remark: ${transferRemark})`,
          },
        });
      }

      // Release any unconsumed reservation rows from the same group (safety cleanup)
      for (const leftover of activeResRows) {
        if (!consumedResIds.has(leftover.id)) {
          const claimed = await tx.stockReservation.updateMany({
            where: { id: leftover.id, status: 'ACTIVE' },
            data: { status: 'RELEASED' },
          });
          if (claimed.count > 0) {
            if (leftover.variantId) {
              await tx.$executeRawUnsafe(
                'UPDATE product_variants SET stock_qty = stock_qty + ?, updated_at = NOW() WHERE id = ?',
                leftover.qty,
                leftover.variantId
              );
            }
            await tx.$executeRawUnsafe(
              'UPDATE products SET stock_qty = stock_qty + ?, updated_at = NOW() WHERE id = ?',
              leftover.qty,
              leftover.productId
            );
          }
        }
      }

      const order = await tx.order.create({
        data: {
          orderCode,
          customerName: input.customerName.trim(),
          phone: phoneValidation.formattedInternational,
          secondaryPhone: formattedSecondaryPhone,
          whatsappPhone: formattedWhatsAppPhone,
          address: input.address.trim(),
          district: input.district.trim(),
          deliveryCost,
          subtotal,
          total: grandTotal,
          status: 'PENDING',
          customerLanguage: input.locale,
          notes: input.notes ? input.notes.trim() : null,
          paymentSlipUrl: normalizedSlipUrl,
          transferRemark,
          stockAllocated: true,
          items: {
            create: validatedItems.map((item) => ({
              productId: item.productId,
              variantId: item.variantId,
              designCode: item.designCode,
              designName: item.designName,
              qty: item.qty,
              unitPrice: item.unitPrice,
              unitCost: item.unitCost, // Snapshot stored for admin reporting
            })),
          },
        },
      });

      return order;
    });

    // 7. Generate localized WhatsApp message using dynamic SystemSetting WhatsApp number if configured
    const firstItem = validatedItems[0];
    const hasAnyDesign = validatedItems.some((item) => Boolean(item.designCode));
    const itemsSummary =
      validatedItems.length > 1 || hasAnyDesign
        ? validatedItems
            .map((item, idx) => {
              const designTag = item.designCode
                ? ` [Design ID: ${item.designCode}${item.designName ? ` - ${item.designName}` : ''}]`
                : '';
              return `  ${idx + 1}. ${item.productName}${designTag} (#${item.partNumber}) × ${item.qty} = ${formatLKR(
                item.unitPrice * item.qty,
                input.locale || 'en'
              )}`;
            })
            .join('\n')
        : undefined;

    const whatsAppMessage = buildWhatsAppOrderMessage({
      orderCode: createdOrder.orderCode,
      productName:
        validatedItems.length === 1
          ? firstItem.designCode
            ? `${firstItem.productName} [Design: ${firstItem.designCode}]`
            : firstItem.productName
          : `${firstItem.productName} + ${validatedItems.length - 1} more items`,
      partNumber: firstItem.partNumber,
      brand: firstItem.brandName,
      condition: firstItem.condition,
      quantity: firstItem.qty,
      unitPrice: firstItem.unitPrice,
      subtotalOverride: subtotal,
      itemsSummary,
      district: input.district,
      deliveryCost,
      isSpeedPost: useStickerSpeedPost && totalWeightKg <= 40,
      total: grandTotal,
      customerName: input.customerName,
      phone: localSecondaryPhone
        ? `${phoneValidation.formattedLocal} / ${localSecondaryPhone}`
        : phoneValidation.formattedLocal,
      address: input.address,
      notes: input.notes,
      locale: input.locale,
    });

    const whatsAppUrl = getWhatsAppUrl(whatsAppMessage, sysSetting?.whatsappNumber || undefined);

    // 8. Auto-send confirmation + Order ID + Track link to customer's WhatsApp (when Meta Cloud API env vars are set)
    //    Also returns a 1-click `customerWhatsAppSaveUrl` so customer can save receipt to their own WhatsApp anytime!
    const receiptItemsText = validatedItems
      .map((item, idx) => {
        const designTag = item.designCode
          ? ` [ID: ${item.designCode}${item.designName ? ` - ${item.designName}` : ''}]`
          : '';
        return `  ${idx + 1}. ${item.productName}${designTag} × ${item.qty} = ${formatLKR(
          item.unitPrice * item.qty,
          input.locale || 'en'
        )}`;
      })
      .join('\n');

    const waCloudResult = await sendCustomerOrderConfirmationWhatsApp({
      orderCode: createdOrder.orderCode,
      customerName: input.customerName.trim(),
      customerPhoneLocal: phoneValidation.formattedLocal,
      whatsappPhoneInternational: formattedWhatsAppPhone,
      itemsSummary: receiptItemsText,
      subtotal,
      deliveryCost,
      total: grandTotal,
      district: input.district,
      locale: input.locale,
    });

    return {
      orderCode: createdOrder.orderCode,
      subtotal,
      deliveryCost,
      total: grandTotal,
      status: createdOrder.status,
      whatsappPhone: formattedWhatsAppPhone,
      whatsappAutoSent: waCloudResult.sent,
      customerWhatsAppSaveUrl: waCloudResult.saveUrl,
      whatsAppUrl,
      whatsAppMessage,
    };
  }

  async getOrderByCodeAndPhone(orderCode: string, phoneInput: string) {
    const phoneValidation = validateSriLankanPhone(phoneInput);
    if (!phoneValidation.isValid) {
      throw new AppError(
        'INVALID_PHONE',
        'Valid Sri Lankan phone number is required to verify order',
        400
      );
    }

    const normalizedCode = orderCode.trim().toUpperCase();

    const order = await prisma.order.findUnique({
      where: { orderCode: normalizedCode },
      include: {
        items: {
          include: {
            product: {
              include: { translations: true },
            },
            variant: true,
          },
        },
      },
    });

    if (
      !order ||
      (order.phone !== phoneValidation.formattedInternational &&
        order.secondaryPhone !== phoneValidation.formattedInternational &&
        order.whatsappPhone !== phoneValidation.formattedInternational)
    ) {
      throw new AppError(
        'ORDER_NOT_FOUND',
        'Order not found or the provided phone number does not match this order',
        404
      );
    }

    return toPublicOrderDto(order);
  }
}

export const ordersService = new OrdersService();
