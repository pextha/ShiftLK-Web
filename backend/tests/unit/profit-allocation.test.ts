import { describe, it, expect } from 'vitest';
import {
  DEFAULT_PROFIT_ALLOCATION_RULES,
  calculateProfitAllocation,
  parseProfitAllocationRules,
  ProfitAllocationRule,
} from '../../src/utils/profitAllocation';

describe('profitAllocation utility', () => {
  it('calculates default 50/15/15/10/10 split accurately', () => {
    const res = calculateProfitAllocation(100000, false, DEFAULT_PROFIT_ALLOCATION_RULES);
    expect(res.distributableProfit).toBe(100000);
    expect(res.deficit).toBe(0);
    expect(res.reinvest50).toBe(50000);
    expect(res.pathumSalary15).toBe(15000);
    expect(res.sachinSalary15).toBe(15000);
    expect(res.salaryTotal30).toBe(30000);
    expect(res.reserve10).toBe(10000);
    expect(res.taxBills10).toBe(10000);
    expect(res.items).toHaveLength(5);
  });

  it('supports custom percentages and newly added shares', () => {
    const customRules: ProfitAllocationRule[] = [
      { id: 'reinvest', name: 'Reinvest', percentage: 40, color: 'neon', category: 'reinvest' },
      { id: 'pathum_salary', name: 'Pathum', percentage: 20, color: 'emerald', category: 'salary' },
      { id: 'sachin_salary', name: 'Sachin', percentage: 20, color: 'cyan', category: 'salary' },
      { id: 'marketing', name: 'Marketing Bonus', percentage: 10, color: 'rose', category: 'custom' },
      { id: 'reserve', name: 'Reserve', percentage: 5, color: 'amber', category: 'reserve' },
      { id: 'tax_bills', name: 'Tax', percentage: 5, color: 'purple', category: 'tax' },
    ];

    const res = calculateProfitAllocation(50000, false, customRules);
    expect(res.items).toHaveLength(6);
    expect(res.items.find((i) => i.id === 'marketing')?.amount).toBe(5000);
    expect(res.reinvest50).toBe(20000);
    expect(res.salaryTotal30).toBe(20000);
  });

  it('returns zero shares and deficit when netProfit is negative', () => {
    const res = calculateProfitAllocation(-12500, false, DEFAULT_PROFIT_ALLOCATION_RULES);
    expect(res.distributableProfit).toBe(0);
    expect(res.deficit).toBe(12500);
    expect(res.items.every((i) => i.amount === 0)).toBe(true);
  });

  it('falls back to default rules on null or malformed JSON', () => {
    expect(parseProfitAllocationRules(null)).toHaveLength(5);
    expect(parseProfitAllocationRules('not-valid-json')).toHaveLength(5);
    expect(parseProfitAllocationRules('[]')).toHaveLength(5);
  });
});
