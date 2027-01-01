import { describe, it, expect } from 'vitest';
import {
  DeliveryService,
  SL_POST_STICKER_RATES,
} from '../../src/modules/delivery/delivery.service';

describe('DeliveryService.calculateShipping', () => {
  const service = new DeliveryService();

  const colomboZone = {
    baseFee: 350,
    extraPerKg: 80,
  };

  const kandyZone = {
    baseFee: 400,
    extraPerKg: 100,
  };

  it('should apply all 18 SL Post Courier (40kg) weight tiers for body stickers', () => {
    const cases: Array<[number, number]> = [
      [0.02, 220],
      [0.15, 220],
      [0.25, 220],
      [0.26, 270],
      [0.5, 270],
      [0.51, 370],
      [1.0, 370],
      [1.2, 420],
      [2.0, 420],
      [2.5, 470],
      [3.0, 470],
      [4.0, 520],
      [5.0, 570],
      [6.0, 620],
      [7.0, 670],
      [8.0, 720],
      [9.0, 770],
      [10.0, 820],
      [10.5, 870],
      [15.0, 870],
      [18.0, 1120],
      [20.0, 1120],
      [25.0, 1620],
      [30.0, 2120],
      [35.0, 2620],
      [40.0, 3120],
    ];

    expect(SL_POST_STICKER_RATES).toHaveLength(18);
    for (const [weightKg, expectedFee] of cases) {
      expect(service.calculateShipping(colomboZone, weightKg, true)).toBe(expectedFee);
      expect(service.calculateShipping(kandyZone, weightKg, true)).toBe(expectedFee);
    }
  });

  it('should avoid floating-point overflow on exact gram boundaries for stickers (e.g. 25 x 20g = 500g)', () => {
    expect(service.calculateShipping(colomboZone, 25 * 0.02, true)).toBe(270);
    expect(service.calculateShipping(colomboZone, 12 * 0.02, true)).toBe(220);
  });

  it('should fallback to standard courier rate if body sticker order exceeds 40kg', () => {
    // 41 kg -> Colombo: 350 + 40 * 80 = 3550
    expect(service.calculateShipping(colomboZone, 41, true)).toBe(350 + 40 * 80);
  });

  it('should charge base fee for standard spare parts up to 1.0 kg', () => {
    expect(service.calculateShipping(colomboZone, 0.8)).toBe(350);
    expect(service.calculateShipping(colomboZone, 1.0)).toBe(350);
    expect(service.calculateShipping(kandyZone, 1.0)).toBe(400);
  });

  it('should correctly calculate extra per kg fee for standard spare parts over 1.0 kg', () => {
    // 2.2 kg -> extra kg = ceil(2.2 - 1.0) = 2 kg
    // Colombo: 350 + 2 * 80 = 510
    expect(service.calculateShipping(colomboZone, 2.2)).toBe(510);

    // 1.1 kg -> extra kg = ceil(1.1 - 1.0) = 1 kg
    // Kandy: 400 + 1 * 100 = 500
    expect(service.calculateShipping(kandyZone, 1.1)).toBe(500);
  });

  it('should fallback to default rates when zone is null', () => {
    // default base: 425, extra: 100
    expect(service.calculateShipping(null, 1.0)).toBe(425);
    expect(service.calculateShipping(null, 3.0)).toBe(425 + 2 * 100);
  });
});
