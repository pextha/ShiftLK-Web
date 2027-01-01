import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middlewares/auth';
import { validateBody } from '../../middlewares/validate';
import { validateSriLankanPhone } from '../../utils/phoneValidator';
import {
  PROFIT_ALLOCATION_COLORS,
  PROFIT_ALLOCATION_CATEGORIES,
} from '../../utils/profitAllocation';
import * as settingsController from './settings.controller';

const profitAllocationRuleSchema = z.object({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1, 'Name is required').max(100),
  subtitle: z.string().trim().max(160).optional().default(''),
  percentage: z.coerce.number().finite().min(0).max(100),
  color: z.enum(PROFIT_ALLOCATION_COLORS).default('neon'),
  category: z.enum(PROFIT_ALLOCATION_CATEGORIES).optional().default('custom'),
});

const updateSystemSettingsSchema = z.object({
  defaultLowStockAlert: z.coerce.number().int().min(1).max(10000).optional(),
  whatsappNumber: z
    .string()
    .min(9)
    .max(25)
    .refine((val) => validateSriLankanPhone(val).isValid, {
      message: 'WhatsApp number must be a valid Sri Lankan mobile number',
    })
    .optional(),
  hideProfitFromStaff: z.boolean().optional(),
  enableDistrictCourierForStickers: z.boolean().optional(),
  bankName: z.string().trim().min(1).max(150).optional(),
  bankAccountName: z.string().trim().min(1).max(191).optional(),
  bankAccountNumber: z.string().trim().min(1).max(100).optional(),
  bankBranch: z.string().trim().min(1).max(150).optional(),
  profitAllocationRules: z
    .array(profitAllocationRuleSchema)
    .min(1, 'At least one profit allocation rule is required')
    .max(15, 'Maximum 15 profit allocation rules allowed')
    .refine(
      (rules) => {
        const total = rules.reduce((sum, r) => sum + r.percentage, 0);
        return Math.abs(total - 100) <= 0.01;
      },
      {
        message: 'Total profit allocation percentages must equal 100%',
      }
    )
    .optional(),
});

const updateDeliveryZoneSchema = z.object({
  baseFee: z.coerce.number().min(0).max(100000).optional(),
  extraPerKg: z.coerce.number().min(0).max(100000).optional(),
  estimatedDays: z.string().min(1).max(100).optional(),
  isActive: z.boolean().optional(),
});

const router = Router();

router.use(requireAuth);

router.get('/', settingsController.getSettings);
router.put(
  '/',
  requireRole(['ADMIN']),
  validateBody(updateSystemSettingsSchema),
  settingsController.updateSystemSettings
);
router.put(
  '/delivery-zones/:id',
  requireRole(['ADMIN']),
  validateBody(updateDeliveryZoneSchema),
  settingsController.updateDeliveryZone
);

export default router;
