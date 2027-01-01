import { prisma } from '../../lib/prisma';

export interface SlPostRateTier {
  maxKg: number;
  fee: number;
  label: string;
}

/**
 * Sri Lanka Post — SL Post Courier (Speed Post, up to 40 kg) rate schedule for Body Stickers.
 */
export const SL_POST_STICKER_RATES: ReadonlyArray<SlPostRateTier> = [
  { maxKg: 0.25, fee: 220, label: '0–250g' },
  { maxKg: 0.5, fee: 270, label: '250–500g' },
  { maxKg: 1, fee: 370, label: '0.5–1kg' },
  { maxKg: 2, fee: 420, label: '1–2kg' },
  { maxKg: 3, fee: 470, label: '2–3kg' },
  { maxKg: 4, fee: 520, label: '3–4kg' },
  { maxKg: 5, fee: 570, label: '4–5kg' },
  { maxKg: 6, fee: 620, label: '5–6kg' },
  { maxKg: 7, fee: 670, label: '6–7kg' },
  { maxKg: 8, fee: 720, label: '7–8kg' },
  { maxKg: 9, fee: 770, label: '8–9kg' },
  { maxKg: 10, fee: 820, label: '9–10kg' },
  { maxKg: 15, fee: 870, label: '10–15kg' },
  { maxKg: 20, fee: 1120, label: '15–20kg' },
  { maxKg: 25, fee: 1620, label: '20–25kg' },
  { maxKg: 30, fee: 2120, label: '25–30kg' },
  { maxKg: 35, fee: 2620, label: '30–35kg' },
  { maxKg: 40, fee: 3120, label: '35–40kg' },
];

export function getSlPostStickerTier(totalWeightKg: number): SlPostRateTier | null {
  // Normalize to gram precision to avoid JS floating-point drift (e.g. 25 * 0.02 = 0.5000000000000001)
  const normalizedKg = Math.round(Math.max(0, totalWeightKg) * 1000) / 1000;
  return SL_POST_STICKER_RATES.find((tier) => normalizedKg <= tier.maxKg) || null;
}

export class DeliveryService {
  async getAllDeliveryZones() {
    const zones = await prisma.deliveryZone.findMany({
      where: { isActive: true },
      orderBy: [{ province: 'asc' }, { district: 'asc' }],
    });

    return zones.map((z) => ({
      id: z.id,
      district: z.district,
      province: z.province,
      base_fee: Number(z.baseFee),
      extra_per_kg: Number(z.extraPerKg),
      estimated_days: z.estimatedDays,
    }));
  }

  calculateShipping(
    zone: { baseFee: any; extraPerKg: any } | null,
    totalWeightKg: number,
    isBodyStickerCategory: boolean = false
  ): number {
    // SL Post Courier (Speed Post) weight-based rate table for Body Stickers (up to 40 kg)
    if (isBodyStickerCategory) {
      const slPostTier = getSlPostStickerTier(totalWeightKg);
      if (slPostTier) {
        return slPostTier.fee;
      }
    }

    const base = zone ? Number(zone.baseFee) : 425;
    const extraRate = zone ? Number(zone.extraPerKg) : 100;
    const extraKg = Math.max(0, Math.ceil(totalWeightKg - 1.0));

    return base + extraKg * extraRate;
  }
}

export const deliveryService = new DeliveryService();
