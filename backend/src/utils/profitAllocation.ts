export const PROFIT_ALLOCATION_COLORS = [
  'neon',
  'emerald',
  'cyan',
  'amber',
  'purple',
  'rose',
  'sky',
  'orange',
] as const;

export type ProfitAllocationColor = (typeof PROFIT_ALLOCATION_COLORS)[number];

export const PROFIT_ALLOCATION_CATEGORIES = [
  'reinvest',
  'salary',
  'reserve',
  'tax',
  'custom',
] as const;

export type ProfitAllocationCategory = (typeof PROFIT_ALLOCATION_CATEGORIES)[number];

export interface ProfitAllocationRule {
  id: string;
  name: string;
  subtitle?: string;
  percentage: number;
  color: ProfitAllocationColor;
  category?: ProfitAllocationCategory;
}

export interface ProfitAllocationItem extends ProfitAllocationRule {
  amount: number;
}

export interface ProfitAllocationBreakdown {
  distributableProfit: number;
  deficit: number;
  items: ProfitAllocationItem[];
  // Backwards-compatible legacy summary fields
  reinvest50: number;
  salaryTotal30: number;
  pathumSalary15: number;
  sachinSalary15: number;
  reserve10: number;
  taxBills10: number;
}

export const DEFAULT_PROFIT_ALLOCATION_RULES: ProfitAllocationRule[] = [
  {
    id: 'reinvest',
    name: 'Reinvest (Stock, Marketing, Growth)',
    subtitle: 'අලුත් තොග, ප්‍රචාරණය සහ ව්‍යාපාර වර්ධනයට',
    percentage: 50,
    color: 'neon',
    category: 'reinvest',
  },
  {
    id: 'pathum_salary',
    name: 'Pathum Theekshana',
    subtitle: 'Co-Founder Salary Share',
    percentage: 15,
    color: 'emerald',
    category: 'salary',
  },
  {
    id: 'sachin_salary',
    name: 'Sachin Jayangana',
    subtitle: 'Co-Founder Salary Share',
    percentage: 15,
    color: 'cyan',
    category: 'salary',
  },
  {
    id: 'reserve',
    name: 'Reserve / Emergency Fund',
    subtitle: 'හදිසි අවශ්‍යතා සහ ආරක්ෂිත අරමුදල',
    percentage: 10,
    color: 'amber',
    category: 'reserve',
  },
  {
    id: 'tax_bills',
    name: 'Tax / Bills Reserve',
    subtitle: 'බදු, මාසික බිල්පත් සහ නීතිමය ගෙවීම් සඳහා',
    percentage: 10,
    color: 'purple',
    category: 'tax',
  },
];

export function parseProfitAllocationRules(raw?: string | null): ProfitAllocationRule[] {
  if (!raw || typeof raw !== 'string') {
    return DEFAULT_PROFIT_ALLOCATION_RULES.map((r) => ({ ...r }));
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_PROFIT_ALLOCATION_RULES.map((r) => ({ ...r }));
    }

    const valid: ProfitAllocationRule[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item.id === 'string' &&
        item.id.trim() &&
        typeof item.name === 'string' &&
        item.name.trim() &&
        typeof item.percentage === 'number' &&
        Number.isFinite(item.percentage) &&
        item.percentage >= 0 &&
        item.percentage <= 100
      ) {
        const color = PROFIT_ALLOCATION_COLORS.includes(item.color)
          ? (item.color as ProfitAllocationColor)
          : 'neon';
        const category = PROFIT_ALLOCATION_CATEGORIES.includes(item.category)
          ? (item.category as ProfitAllocationCategory)
          : 'custom';
        valid.push({
          id: item.id.trim(),
          name: item.name.trim(),
          subtitle: typeof item.subtitle === 'string' ? item.subtitle.trim() : undefined,
          percentage: Math.round(item.percentage * 100) / 100,
          color,
          category,
        });
      }
    }

    if (valid.length === 0) {
      return DEFAULT_PROFIT_ALLOCATION_RULES.map((r) => ({ ...r }));
    }

    return valid;
  } catch {
    return DEFAULT_PROFIT_ALLOCATION_RULES.map((r) => ({ ...r }));
  }
}

export function calculateProfitAllocation(
  netProfit: number,
  hideProfit: boolean = false,
  rules: ProfitAllocationRule[] = DEFAULT_PROFIT_ALLOCATION_RULES
): ProfitAllocationBreakdown {
  const activeRules = rules.length > 0 ? rules : DEFAULT_PROFIT_ALLOCATION_RULES;

  if (hideProfit || netProfit <= 0) {
    return {
      distributableProfit: 0,
      deficit: hideProfit ? 0 : netProfit < 0 ? Math.round(Math.abs(netProfit)) : 0,
      items: activeRules.map((r) => ({ ...r, amount: 0 })),
      reinvest50: 0,
      salaryTotal30: 0,
      pathumSalary15: 0,
      sachinSalary15: 0,
      reserve10: 0,
      taxBills10: 0,
    };
  }

  const distributable = Math.round(netProfit);
  const items: ProfitAllocationItem[] = activeRules.map((r) => ({
    ...r,
    amount: Math.round(distributable * (r.percentage / 100)),
  }));

  const findAmt = (id: string) => items.find((i) => i.id === id)?.amount ?? 0;
  const reinvest50 = findAmt('reinvest');
  const pathumSalary15 = findAmt('pathum_salary');
  const sachinSalary15 = findAmt('sachin_salary');
  const salaryTotal30 = items
    .filter((i) => i.category === 'salary' || i.id === 'pathum_salary' || i.id === 'sachin_salary')
    .reduce((sum, i) => sum + i.amount, 0);
  const reserve10 = findAmt('reserve');
  const taxBills10 = findAmt('tax_bills');

  return {
    distributableProfit: distributable,
    deficit: 0,
    items,
    reinvest50,
    salaryTotal30,
    pathumSalary15,
    sachinSalary15,
    reserve10,
    taxBills10,
  };
}
