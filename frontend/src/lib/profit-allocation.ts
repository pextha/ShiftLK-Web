export type ProfitAllocationColor =
  | 'neon'
  | 'emerald'
  | 'cyan'
  | 'amber'
  | 'purple'
  | 'rose'
  | 'sky'
  | 'orange';

export type ProfitAllocationCategory =
  | 'reinvest'
  | 'salary'
  | 'reserve'
  | 'tax'
  | 'custom';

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

export const PROFIT_COLOR_OPTIONS: {
  key: ProfitAllocationColor;
  label: string;
  dot: string;
  bar: string;
  border: string;
  badge: string;
  text: string;
  amount: string;
}[] = [
  {
    key: 'neon',
    label: 'Neon',
    dot: 'bg-[#ccff00]',
    bar: 'bg-brand-neon',
    border: 'border-brand-neon/35',
    badge: 'bg-brand-neon/20 text-brand-neon',
    text: 'text-brand-neon',
    amount: 'text-brand-neon',
  },
  {
    key: 'emerald',
    label: 'Emerald',
    dot: 'bg-emerald-400',
    bar: 'bg-emerald-400',
    border: 'border-emerald-500/40',
    badge: 'bg-emerald-500/20 text-emerald-300',
    text: 'text-emerald-400',
    amount: 'text-emerald-400',
  },
  {
    key: 'cyan',
    label: 'Cyan',
    dot: 'bg-cyan-400',
    bar: 'bg-cyan-400',
    border: 'border-cyan-500/40',
    badge: 'bg-cyan-500/20 text-cyan-300',
    text: 'text-cyan-400',
    amount: 'text-cyan-400',
  },
  {
    key: 'amber',
    label: 'Amber',
    dot: 'bg-amber-400',
    bar: 'bg-amber-400',
    border: 'border-amber-500/35',
    badge: 'bg-amber-500/20 text-amber-300',
    text: 'text-amber-400',
    amount: 'text-amber-400',
  },
  {
    key: 'purple',
    label: 'Purple',
    dot: 'bg-purple-400',
    bar: 'bg-purple-400',
    border: 'border-purple-500/35',
    badge: 'bg-purple-500/20 text-purple-300',
    text: 'text-purple-400',
    amount: 'text-purple-400',
  },
  {
    key: 'rose',
    label: 'Rose',
    dot: 'bg-rose-400',
    bar: 'bg-rose-400',
    border: 'border-rose-500/35',
    badge: 'bg-rose-500/20 text-rose-300',
    text: 'text-rose-400',
    amount: 'text-rose-400',
  },
  {
    key: 'sky',
    label: 'Sky',
    dot: 'bg-sky-400',
    bar: 'bg-sky-400',
    border: 'border-sky-500/35',
    badge: 'bg-sky-500/20 text-sky-300',
    text: 'text-sky-400',
    amount: 'text-sky-400',
  },
  {
    key: 'orange',
    label: 'Orange',
    dot: 'bg-orange-400',
    bar: 'bg-orange-400',
    border: 'border-orange-500/35',
    badge: 'bg-orange-500/20 text-orange-300',
    text: 'text-orange-400',
    amount: 'text-orange-400',
  },
];

export function getProfitColorTheme(color?: string) {
  return (
    PROFIT_COLOR_OPTIONS.find((c) => c.key === color) || PROFIT_COLOR_OPTIONS[0]
  );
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

export function formatRuleSummary(rules: ProfitAllocationRule[]): string {
  return rules.map((r) => `${r.percentage}%`).join(' / ');
}
