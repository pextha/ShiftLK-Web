import { DeliveryZone } from '@/lib/db/schema.types';
import { SEED_DELIVERY_ZONES } from '@/lib/db/seed-data';
import { apiClient } from '@/lib/api/client';

export interface SlPostRateTier {
  minGrams: number;
  maxGrams: number;
  maxKg: number;
  fee: number;
  label: string;
}

/**
 * Sri Lanka Post — SL Post Courier (Speed Post, up to 40 kg) rate schedule for Body Stickers.
 */
export const SL_POST_STICKER_RATES: ReadonlyArray<SlPostRateTier> = [
  { minGrams: 0, maxGrams: 250, maxKg: 0.25, fee: 220, label: '0–250g' },
  { minGrams: 250, maxGrams: 500, maxKg: 0.5, fee: 270, label: '250–500g' },
  { minGrams: 500, maxGrams: 1000, maxKg: 1, fee: 370, label: '0.5–1kg' },
  { minGrams: 1000, maxGrams: 2000, maxKg: 2, fee: 420, label: '1–2kg' },
  { minGrams: 2000, maxGrams: 3000, maxKg: 3, fee: 470, label: '2–3kg' },
  { minGrams: 3000, maxGrams: 4000, maxKg: 4, fee: 520, label: '3–4kg' },
  { minGrams: 4000, maxGrams: 5000, maxKg: 5, fee: 570, label: '4–5kg' },
  { minGrams: 5000, maxGrams: 6000, maxKg: 6, fee: 620, label: '5–6kg' },
  { minGrams: 6000, maxGrams: 7000, maxKg: 7, fee: 670, label: '6–7kg' },
  { minGrams: 7000, maxGrams: 8000, maxKg: 8, fee: 720, label: '7–8kg' },
  { minGrams: 8000, maxGrams: 9000, maxKg: 9, fee: 770, label: '8–9kg' },
  { minGrams: 9000, maxGrams: 10000, maxKg: 10, fee: 820, label: '9–10kg' },
  { minGrams: 10000, maxGrams: 15000, maxKg: 15, fee: 870, label: '10–15kg' },
  { minGrams: 15000, maxGrams: 20000, maxKg: 20, fee: 1120, label: '15–20kg' },
  { minGrams: 20000, maxGrams: 25000, maxKg: 25, fee: 1620, label: '20–25kg' },
  { minGrams: 25000, maxGrams: 30000, maxKg: 30, fee: 2120, label: '25–30kg' },
  { minGrams: 30000, maxGrams: 35000, maxKg: 35, fee: 2620, label: '30–35kg' },
  { minGrams: 35000, maxGrams: 40000, maxKg: 40, fee: 3120, label: '35–40kg' },
];

export function getSlPostStickerTier(totalWeightKg: number): SlPostRateTier | null {
  const normalizedKg = Math.round(Math.max(0, totalWeightKg) * 1000) / 1000;
  return SL_POST_STICKER_RATES.find((tier) => normalizedKg <= tier.maxKg) || null;
}

export async function getDeliveryZones(): Promise<DeliveryZone[]> {
  try {
    const zones = await apiClient.getDeliveryZones();
    if (zones && zones.length > 0) {
      return zones.map((z) => ({
        id: z.id,
        district: z.district,
        province: z.province,
        base_fee: z.base_fee,
        extra_per_kg: z.extra_per_kg,
        estimated_days: z.estimated_days,
        is_active: true,
      }));
    }
  } catch (err) {
    console.warn('ShiftLK API getDeliveryZones failed, falling back to local seed data:', err);
  }

  return SEED_DELIVERY_ZONES;
}

export async function getDeliveryZoneByDistrict(
  districtName: string
): Promise<DeliveryZone | null> {
  const zones = await getDeliveryZones();
  return (
    zones.find(
      (z) => z.district.toLowerCase() === districtName.toLowerCase()
    ) || null
  );
}

export interface DeliveryFeeDetails {
  fee: number;
  isStickerSpeedPost: boolean;
  speedPostTierLabel?: string;
  baseFee: number;
  extraKg: number;
  extraFee: number;
  deliveryMethod: string;
}

export function getDeliveryFeeDetails(
  zone: DeliveryZone | null,
  totalWeightKg: number = 1.0,
  categorySlug?: string,
  options?: {
    enableDistrictCourierForStickers?: boolean;
  }
): DeliveryFeeDetails {
  // SL Post Courier (Speed Post) weight-based rate table for Body Stickers (up to 40 kg)
  // Unless admin explicitly enables district courier mode for stickers
  const isSticker = categorySlug === 'body-stickers';
  if (isSticker && !options?.enableDistrictCourierForStickers) {
    const slPostTier = getSlPostStickerTier(totalWeightKg);
    if (slPostTier) {
      return {
        fee: slPostTier.fee,
        isStickerSpeedPost: true,
        speedPostTierLabel: slPostTier.label,
        baseFee: slPostTier.fee,
        extraKg: 0,
        extraFee: 0,
        deliveryMethod: `SL Post Courier (${slPostTier.label})`,
      };
    }
  }

  // Standard Islandwide Courier: First 1 kg is Rs. 425, then +Rs. 100 for every additional kg
  const base = zone ? zone.base_fee : 425;
  const extraKgRate = zone ? zone.extra_per_kg : 100;
  const extraKg = Math.max(0, Math.ceil(totalWeightKg - 1.0));
  const extraFee = extraKg * extraKgRate;

  return {
    fee: base + extraFee,
    isStickerSpeedPost: false,
    baseFee: base,
    extraKg,
    extraFee,
    deliveryMethod: 'Standard Islandwide Courier',
  };
}

export function calculateDeliveryFee(
  zone: DeliveryZone | null,
  totalWeightKg: number = 1.0,
  options?: {
    categorySlug?: string;
    enableDistrictCourierForStickers?: boolean;
  }
): number {
  return getDeliveryFeeDetails(zone, totalWeightKg, options?.categorySlug, {
    enableDistrictCourierForStickers: options?.enableDistrictCourierForStickers,
  }).fee;
}
