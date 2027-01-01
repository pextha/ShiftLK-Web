'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  AppLocale,
  DeliveryZone,
  LocalizedProduct,
  ProductVariant,
} from '@/lib/db/schema.types';
import { formatLKR } from '@/lib/utils/currency';
import {
  localizeDistrict,
  localizeProvince,
  localizeEstimatedDays,
} from '@/lib/utils/locale-labels';
import { getDeliveryFeeDetails } from '@/services/deliveryService';
import { resolveProductImageUrl } from '@/lib/utils/image';
import {
  Truck,
  Plus,
  Minus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Zap,
  Landmark,
  Info,
  Layers,
  X,
  Eye,
} from 'lucide-react';
import WhatsAppIcon from '@/components/common/WhatsAppIcon';
import WhatsAppOrderModal, { SelectedDesignOrderItem } from './WhatsAppOrderModal';

interface LiveOrderSummaryProps {
  product: LocalizedProduct;
  deliveryZones: DeliveryZone[];
  enableDistrictCourierForStickers?: boolean;
  onPreviewDesign?: (imageUrl: string | null, badge: string | null) => void;
}

export default function LiveOrderSummary({
  product,
  deliveryZones,
  enableDistrictCourierForStickers = false,
  onPreviewDesign,
}: LiveOrderSummaryProps) {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const t = useTranslations('product');

  const variants = useMemo(() => product.variants || [], [product.variants]);
  const hasVariants = variants.length > 0;

  const [availableStock, setAvailableStock] = useState(product.stock_qty);
  const [variantStockMap, setVariantStockMap] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    variants.forEach((v) => {
      map[v.id] = v.stock_qty;
    });
    return map;
  });

  // Single-item quantity (used only when product has NO variants)
  const [quantity, setQuantity] = useState(1);

  // Multi-design selection map: variantId -> qty (used when product HAS variants)
  const [designQtyMap, setDesignQtyMap] = useState<Record<string, number>>({});
  const [previewedVariantId, setPreviewedVariantId] = useState<string | null>(null);

  const [selectedDistrict, setSelectedDistrict] = useState(
    deliveryZones[0]?.district || 'Colombo'
  );
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    setAvailableStock(product.stock_qty);
  }, [product.stock_qty]);

  useEffect(() => {
    const nextMap: Record<string, number> = {};
    variants.forEach((v) => {
      nextMap[v.id] = v.stock_qty;
    });
    setVariantStockMap(nextMap);
  }, [variants]);

  useEffect(() => {
    if (!hasVariants && availableStock > 0 && quantity > availableStock) {
      setQuantity(availableStock);
    }
  }, [hasVariants, availableStock, quantity]);

  // Compute total available stock (synced from variants when variants exist)
  const effectiveTotalStock = hasVariants
    ? variants.reduce((sum, v) => sum + (variantStockMap[v.id] ?? v.stock_qty), 0)
    : availableStock;
  const isOutOfStock = effectiveTotalStock <= 0;

  // Build list of selected designs with qty > 0
  const selectedDesigns: SelectedDesignOrderItem[] = useMemo(() => {
    if (!hasVariants) return [];
    return variants
      .filter((v) => (designQtyMap[v.id] || 0) > 0)
      .map((v) => ({
        variantId: v.id,
        designCode: v.design_code,
        designName: v.name || null,
        imageUrl: v.image_url || product.images?.[0] || null,
        qty: designQtyMap[v.id] || 0,
        unitPrice: v.selling_price || product.selling_price,
      }));
  }, [hasVariants, variants, designQtyMap, product.images, product.selling_price]);

  const totalSelectedPieces = hasVariants
    ? selectedDesigns.reduce((sum, d) => sum + d.qty, 0)
    : quantity;

  // Selected Zone
  const currentZone =
    deliveryZones.find(
      (z) => z.district.toLowerCase() === selectedDistrict.toLowerCase()
    ) || deliveryZones[0];

  const unitWeightKg = Number(product.weight_kg || 1);
  const weightUnits = hasVariants ? Math.max(1, totalSelectedPieces) : quantity;
  const totalWeightKg = Number((unitWeightKg * weightUnits).toFixed(3));

  const deliveryDetails = getDeliveryFeeDetails(
    currentZone,
    totalWeightKg,
    product.category_slug,
    { enableDistrictCourierForStickers }
  );
  const hideDistrictSelector =
    product.category_slug === 'body-stickers' && !enableDistrictCourierForStickers;
  const deliveryFee = deliveryDetails.fee;

  const subtotal = hasVariants
    ? selectedDesigns.reduce((sum, d) => sum + d.unitPrice * d.qty, 0)
    : product.selling_price * quantity;

  const grandTotal =
    hasVariants && totalSelectedPieces === 0 ? 0 : subtotal + deliveryFee;

  // Single-item steppers
  const handleIncrement = () => {
    if (quantity < availableStock) {
      setQuantity((prev) => prev + 1);
    }
  };

  const handleDecrement = () => {
    if (quantity > 1) {
      setQuantity((prev) => prev - 1);
    }
  };

  // Multi-design helpers
  const triggerPreview = (variant: ProductVariant) => {
    setPreviewedVariantId(variant.id);
    if (onPreviewDesign) {
      const badge = `${t('designIdLabel')}: ${variant.design_code}${
        variant.name ? ` — ${variant.name}` : ''
      }`;
      onPreviewDesign(variant.image_url || product.images?.[0] || null, badge);
    }
  };

  const adjustDesignQty = (variant: ProductVariant, delta: number) => {
    const maxQty = variantStockMap[variant.id] ?? variant.stock_qty;
    setDesignQtyMap((prev) => {
      const curr = prev[variant.id] || 0;
      const next = Math.max(0, Math.min(maxQty, curr + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[variant.id];
        return copy;
      }
      return { ...prev, [variant.id]: next };
    });
    if (delta > 0) {
      triggerPreview(variant);
    }
  };

  const clearAllDesigns = () => {
    setDesignQtyMap({});
  };

  const canBuyNow = hasVariants ? totalSelectedPieces > 0 : !isOutOfStock;

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5">
      {/* Price & Stock Header */}
      <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-800">
        <div>
          <div className="text-xs uppercase font-bold text-slate-400 tracking-wider">
            {t('pricePerUnit')}
          </div>
          <div className="text-3xl font-black text-white mt-0.5">
            {formatLKR(product.selling_price, locale)}
          </div>
        </div>

        <div>
          {isOutOfStock ? (
            <div className="inline-flex items-center gap-1.5 bg-red-950/80 text-red-300 border border-red-700/60 px-3 py-1 rounded-full text-xs font-bold">
              <XCircle className="w-3.5 h-3.5" />
              <span>{t('outOfStock')}</span>
            </div>
          ) : effectiveTotalStock <= (product.low_stock_threshold ?? 5) ? (
            <div className="inline-flex items-center gap-1.5 bg-amber-950/80 text-amber-300 border border-amber-700/60 px-3 py-1 rounded-full text-xs font-bold">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{t('lowStock', { qty: effectiveTotalStock })}</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 px-3 py-1 rounded-full text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {t('inStock')} ({effectiveTotalStock})
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Multi-Design Selector (for sticker sheets / multi-design products) OR Standard Single Quantity Selector */}
      {hasVariants ? (
        <div className="space-y-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-white flex items-center gap-1.5 uppercase tracking-wide">
                <Layers className="w-4 h-4 text-[#ccff00]" />
                <span>{t('selectDesignsTitle')}</span>
              </span>
              <span className="text-[11px] font-bold text-[#ccff00] bg-[#ccff00]/10 border border-[#ccff00]/30 px-2 py-0.5 rounded-lg">
                {t('designsAvailableBadge', { count: variants.length })}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {t('selectDesignsHint')}
            </p>
          </div>

          {/* Visual Design Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
            {variants.map((variant) => {
              const vStock = variantStockMap[variant.id] ?? variant.stock_qty;
              const selectedQty = designQtyMap[variant.id] || 0;
              const isSelected = selectedQty > 0;
              const isSoldOut = vStock <= 0;
              const isPreviewed = previewedVariantId === variant.id;
              const thumbUrl = resolveProductImageUrl(
                variant.image_url || product.images?.[0]
              );

              return (
                <div
                  key={variant.id}
                  className={`rounded-2xl border p-2 flex flex-col gap-2 transition-all ${
                    isSelected
                      ? 'bg-[#ccff00]/10 border-[#ccff00] shadow-md shadow-[#ccff00]/10'
                      : isPreviewed
                      ? 'bg-slate-950 border-slate-600'
                      : isSoldOut
                      ? 'bg-slate-950/50 border-slate-800/70 opacity-55'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {/* Thumbnail (click to preview large in gallery) */}
                  <button
                    type="button"
                    onClick={() => triggerPreview(variant)}
                    className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-800/80 group cursor-pointer"
                    title={`${variant.design_code}${variant.name ? ` - ${variant.name}` : ''}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbUrl}
                      alt={variant.name || variant.design_code}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      loading="lazy"
                    />

                    {/* Design ID Pill */}
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/85 border border-[#ccff00]/50 font-mono font-black text-[10px] text-[#ccff00] shadow">
                      {variant.design_code}
                    </span>

                    {/* Selected Quantity Badge */}
                    {isSelected && (
                      <span className="absolute top-1.5 right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#ccff00] text-black font-black text-[10px] flex items-center justify-center shadow">
                        ×{selectedQty}
                      </span>
                    )}

                    {/* Preview hover hint */}
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-slate-200 text-[9px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-0.5">
                      <Eye className="w-2.5 h-2.5" />
                      {t('tapToPreview')}
                    </span>
                  </button>

                  {/* Label + Stock + Optional Custom Price */}
                  <div className="px-0.5 space-y-0.5">
                    {variant.name && (
                      <div
                        className="text-[11px] font-bold text-white truncate"
                        title={variant.name}
                      >
                        {variant.name}
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[10px]">
                      {isSoldOut ? (
                        <span className="text-red-400 font-bold">
                          {t('designSoldOut')}
                        </span>
                      ) : (
                        <span className="text-slate-400">
                          {t('designStockLeft', { qty: vStock })}
                        </span>
                      )}
                      {variant.selling_price !== product.selling_price && (
                        <span className="font-mono font-bold text-[#ccff00]">
                          {formatLKR(variant.selling_price, locale)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Per-Design Qty Stepper */}
                  <div className="mt-auto flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl p-0.5">
                    <button
                      type="button"
                      onClick={() => adjustDesignQty(variant, -1)}
                      disabled={selectedQty <= 0 || isSoldOut}
                      className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-25 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      aria-label={`Decrease ${variant.design_code}`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span
                      className={`text-xs font-mono font-black ${
                        isSelected ? 'text-[#ccff00]' : 'text-slate-400'
                      }`}
                    >
                      {selectedQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustDesignQty(variant, 1)}
                      disabled={selectedQty >= vStock || isSoldOut}
                      className="w-7 h-7 flex items-center justify-center rounded-lg bg-[#ccff00]/15 text-[#ccff00] hover:bg-[#ccff00] hover:text-black disabled:opacity-25 disabled:bg-transparent disabled:text-slate-500 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      aria-label={`Increase ${variant.design_code}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Designs Summary Pill Strip */}
          {selectedDesigns.length > 0 && (
            <div className="p-3 rounded-2xl bg-[#070b14] border border-[#ccff00]/35 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[#ccff00]">
                  {t('selectedDesignsSummary', {
                    designs: selectedDesigns.length,
                    pieces: totalSelectedPieces,
                  })}
                </span>
                <button
                  type="button"
                  onClick={clearAllDesigns}
                  className="text-slate-400 hover:text-rose-400 font-semibold transition-colors cursor-pointer"
                >
                  {t('clearSelection')}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedDesigns.map((d) => (
                  <span
                    key={d.variantId}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-[#ccff00]/40 text-[11px] font-semibold text-white"
                  >
                    <span className="font-mono font-black text-[#ccff00]">
                      {d.designCode}
                    </span>
                    <span className="text-slate-300">× {d.qty}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDesignQtyMap((prev) => {
                          const copy = { ...prev };
                          delete copy[d.variantId];
                          return copy;
                        })
                      }
                      className="text-slate-400 hover:text-rose-400 cursor-pointer"
                      aria-label={`Remove ${d.designCode}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Standard Single-Item Quantity Selector */
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
            <span>{t('quantity')}</span>
            <span className="text-slate-400">
              {availableStock > 0
                ? t('availableQty', { qty: availableStock })
                : t('zeroAvailable')}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-2xl p-1">
              <button
                type="button"
                onClick={handleDecrement}
                disabled={quantity <= 1 || isOutOfStock}
                className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-12 text-center font-bold text-lg text-white">
                {quantity}
              </span>
              <button
                type="button"
                onClick={handleIncrement}
                disabled={quantity >= availableStock || isOutOfStock}
                className="w-10 h-10 flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-400">
              {t('subtotal')}:{' '}
              <span className="text-white font-bold">{formatLKR(subtotal, locale)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Delivery District Selector (Hidden for Stickers unless enabled in Admin Settings) */}
      {!hideDistrictSelector && (
        <div className="space-y-2">
          <label className="flex items-center justify-between text-xs font-semibold text-slate-300">
            <span className="flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-[#ccff00]" />
              <span>{t('selectDistrict')}</span>
            </span>
            {currentZone && (
              <span className="text-[#ccff00] font-normal text-[11px] flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>{localizeEstimatedDays(currentZone.estimated_days, locale)}</span>
              </span>
            )}
          </label>

          <div className="relative">
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="w-full bg-[#070a12] border border-[#1f293d] focus:border-[#ccff00] rounded-2xl px-4 py-3 text-sm text-white focus:outline-none cursor-pointer appearance-none font-medium"
            >
              {deliveryZones.map((z) => (
                <option key={z.id} value={z.district}>
                  {t('deliveryOptionLabel', {
                    district: localizeDistrict(z.district, locale),
                    province: localizeProvince(z.province, locale),
                    fee: formatLKR(z.base_fee, locale),
                  })}
                </option>
              ))}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 text-xs">
              ▼
            </div>
          </div>
        </div>
      )}

      {/* Live Order Calculation Breakdown */}
      <div className="bg-[#070a12] border border-[#1a2336] rounded-2xl p-4 space-y-2.5 text-xs">
        <div className="flex justify-between text-slate-300">
          <span>
            {hasVariants
              ? `${t('subtotal')} (${totalSelectedPieces} × ${formatLKR(product.selling_price, locale)})`
              : `${t('subtotal')} (${quantity} × ${formatLKR(product.selling_price, locale)})`}
          </span>
          <span className="font-semibold text-white">{formatLKR(subtotal, locale)}</span>
        </div>

        <div className="flex justify-between text-slate-300">
          <span className="flex flex-wrap items-center gap-1.5">
            <span>
              {deliveryDetails.isStickerSpeedPost ? (
                <>
                  {t('deliveryCost')} ({t('packedWeight')}:{' '}
                  <strong className="text-white">
                    {totalWeightKg < 1
                      ? `${Math.round(totalWeightKg * 1000)}g`
                      : `${totalWeightKg} ${t('kg')}`}
                  </strong>
                  )
                </>
              ) : (
                <>
                  {t('deliveryCost')} ({localizeDistrict(selectedDistrict, locale)} •{' '}
                  {t('packedWeight')}:{' '}
                  <strong className="text-white">
                    {totalWeightKg < 1
                      ? `${Math.round(totalWeightKg * 1000)}g`
                      : `${totalWeightKg} ${t('kg')}`}
                  </strong>
                  )
                </>
              )}
            </span>
            {deliveryDetails.isStickerSpeedPost && (
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/30 font-semibold">
                {t('slSpeedPostBadge', {
                  tier: deliveryDetails.speedPostTierLabel || '0–250g',
                })}
              </span>
            )}
          </span>
          <span className="font-semibold text-white">{formatLKR(deliveryFee, locale)}</span>
        </div>

        {!deliveryDetails.isStickerSpeedPost && (
          <div className="text-[11px] text-slate-400 space-y-1 pl-2.5 border-l-2 border-slate-800">
            <div className="flex justify-between">
              <span>
                {t('districtBaseFee', { district: localizeDistrict(selectedDistrict, locale) })}
              </span>
              <span>{formatLKR(deliveryDetails.baseFee, locale)}</span>
            </div>
            {deliveryDetails.extraKg > 0 && (
              <div className="flex justify-between text-[#ccff00]/90 font-medium">
                <span>
                  {t('extraPackedWeight', {
                    extraKg: deliveryDetails.extraKg,
                    rate: currentZone?.extra_per_kg ?? 100,
                  })}
                </span>
                <span>+{formatLKR(deliveryDetails.extraFee, locale)}</span>
              </div>
            )}
          </div>
        )}

        <div className="pt-2.5 border-t border-[#1a2336] flex justify-between items-center text-sm">
          <div>
            <span className="font-black text-white uppercase tracking-wider text-xs block">
              {t('total')}
            </span>
            <span className="text-[10px] text-slate-400">
              {deliveryDetails.isStickerSpeedPost
                ? t('totalWithSpeedPostSub')
                : t('totalWithDeliverySub', { district: localizeDistrict(selectedDistrict, locale) })}
            </span>
          </div>
          <span className="font-black text-2xl sm:text-3xl text-[#ccff00] tracking-tight neon-text-glow">
            {formatLKR(grandTotal, locale)}
          </span>
        </div>
      </div>

      {/* Pre-Order Instructions Card (Localized to selected language) */}
      <div className="bg-[#070a12] border border-[#ccff00]/30 rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-black text-[#ccff00] uppercase tracking-wider">
          <Info className="w-4 h-4 shrink-0" />
          <span>{t('howToOrderTitle')}</span>
        </div>

        <ol className="text-[11.5px] text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
          <li>
            {t('howToOrderStep1', {
              total: formatLKR(grandTotal || product.selling_price + deliveryFee, locale),
            })}
          </li>
          <li>{t('howToOrderStep2')}</li>
          <li>
            {t('howToOrderStep3')}{' '}
            <span className="text-[#ccff00] font-bold underline">
              {t('howToOrderStep3Remark')}
            </span>
          </li>
          <li>{t('howToOrderStep4')}</li>
        </ol>
      </div>

      {/* Direct Buy CTA Button */}
      <div className="pt-1">
        {isOutOfStock ? (
          <a
            href={`https://wa.me/94770871018?text=${encodeURIComponent(
              `Hello ShiftLK Spares, I would like to inquire when "${product.name}" (OEM: ${product.part_number}) will be back in stock.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold py-4 px-6 rounded-2xl text-sm transition-all shadow-md cursor-pointer"
          >
            <WhatsAppIcon className="w-5 h-5 text-[#ccff00]" />
            <span>{t('chatForAvailability')}</span>
          </a>
        ) : !canBuyNow ? (
          <button
            type="button"
            disabled
            className="w-full flex items-center justify-center gap-2.5 bg-slate-800/80 border border-slate-700 text-slate-400 font-bold py-4 px-6 rounded-2xl text-sm cursor-not-allowed"
          >
            <Layers className="w-4 h-4 text-[#ccff00]/70 shrink-0" />
            <span>{t('selectDesignPrompt')}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="w-full flex items-center justify-center gap-2.5 bg-[#ccff00] hover:bg-[#d8ff33] text-black font-black py-4 px-6 rounded-2xl text-base shadow-xl shadow-[#ccff00]/20 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
          >
            <Zap className="w-5 h-5 text-black fill-black shrink-0" />
            <span>{t('buyNowBtn', { total: formatLKR(grandTotal, locale) })}</span>
          </button>
        )}
      </div>

      {/* Direct Bank Transfer Security Note */}
      <div className="flex items-start gap-2.5 text-[11px] text-slate-400 bg-[#070a12] p-3 rounded-xl border border-[#1a2336]">
        <Landmark className="w-4 h-4 text-[#ccff00] shrink-0 mt-0.5" />
        <span>{t('directCheckoutNote')}</span>
      </div>

      {/* Direct Buy & Bank Slip Upload Modal */}
      <WhatsAppOrderModal
        product={product}
        quantity={hasVariants ? totalSelectedPieces : quantity}
        selectedDesigns={hasVariants ? selectedDesigns : undefined}
        selectedDistrict={selectedDistrict}
        deliveryZones={deliveryZones}
        enableDistrictCourierForStickers={enableDistrictCourierForStickers}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onDistrictChange={(newDistrict) => setSelectedDistrict(newDistrict)}
        onStockReserved={(remainingStock, variantRemainingStocks) => {
          setAvailableStock(remainingStock);
          if (variantRemainingStocks && Object.keys(variantRemainingStocks).length > 0) {
            setVariantStockMap((prev) => ({ ...prev, ...variantRemainingStocks }));
          }
        }}
        onStockReleased={(restoredQty, currentStock, variantStocks) => {
          if (typeof currentStock === 'number') {
            setAvailableStock(currentStock);
          } else {
            setAvailableStock((prev) => prev + restoredQty);
          }
          if (variantStocks && Object.keys(variantStocks).length > 0) {
            setVariantStockMap((prev) => ({ ...prev, ...variantStocks }));
          }
          router.refresh();
        }}
        onOrderCompleted={() => {
          setDesignQtyMap({});
          router.refresh();
        }}
      />
    </div>
  );
}
