'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Settings,
  X,
  Plus,
  Trash2,
  RotateCcw,
  Save,
  AlertCircle,
  CheckCircle2,
  Percent,
  Loader2,
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { formatLKR, cn } from '@/lib/utils';
import {
  DEFAULT_PROFIT_ALLOCATION_RULES,
  PROFIT_COLOR_OPTIONS,
  ProfitAllocationCategory,
  ProfitAllocationColor,
  ProfitAllocationRule,
  getProfitColorTheme,
} from '@/lib/profit-allocation';

interface ProfitAllocationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRules: ProfitAllocationRule[];
  distributableProfit: number;
}

const CATEGORY_OPTIONS: { value: ProfitAllocationCategory; label: string }[] = [
  { value: 'reinvest', label: 'Reinvest / Growth' },
  { value: 'salary', label: 'Partner / Salary' },
  { value: 'reserve', label: 'Reserve / Emergency' },
  { value: 'tax', label: 'Tax / Bills' },
  { value: 'custom', label: 'Custom Share' },
];

export default function ProfitAllocationSettingsModal({
  isOpen,
  onClose,
  currentRules,
  distributableProfit,
}: ProfitAllocationSettingsModalProps) {
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const [rules, setRules] = useState<ProfitAllocationRule[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setRules(
        (currentRules.length > 0 ? currentRules : DEFAULT_PROFIT_ALLOCATION_RULES).map((r) => ({
          ...r,
          subtitle: r.subtitle || '',
          category: r.category || 'custom',
        }))
      );
      setErrorMsg(null);
      setSavedNotice(false);
    }
  }, [isOpen, currentRules]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const totalPercentage = Math.round(
    rules.reduce((sum, r) => sum + (Number.isFinite(r.percentage) ? r.percentage : 0), 0) * 100
  ) / 100;

  const remaining = Math.round((100 - totalPercentage) * 100) / 100;
  const isTotalValid = Math.abs(totalPercentage - 100) <= 0.01;
  const hasEmptyName = rules.some((r) => !r.name.trim());
  const hasInvalidPct = rules.some(
    (r) => !Number.isFinite(r.percentage) || r.percentage < 0 || r.percentage > 100
  );

  const saveMutation = useMutation({
    mutationFn: (payload: ProfitAllocationRule[]) =>
      apiClient('/api/v1/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ profitAllocationRules: payload }),
      }),
    onSuccess: async () => {
      setSavedNotice(true);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-reports'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-overview'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-settings'] }),
      ]);
      setTimeout(() => {
        onClose();
      }, 500);
    },
    onError: (err: unknown) => {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save profit allocation settings.'
      );
    },
  });

  if (!isOpen || !mounted) return null;

  const handleRuleChange = <K extends keyof ProfitAllocationRule>(
    index: number,
    field: K,
    value: ProfitAllocationRule[K]
  ) => {
    setErrorMsg(null);
    setRules((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleAddRule = () => {
    if (rules.length >= 15) {
      setErrorMsg('Maximum 15 profit allocation shares are supported.');
      return;
    }
    setErrorMsg(null);
    const usedColors = new Set(rules.map((r) => r.color));
    const nextColor: ProfitAllocationColor =
      PROFIT_COLOR_OPTIONS.find((c) => !usedColors.has(c.key))?.key ||
      PROFIT_COLOR_OPTIONS[rules.length % PROFIT_COLOR_OPTIONS.length].key;

    const autoPct = remaining > 0 ? remaining : 0;

    setRules((prev) => [
      ...prev,
      {
        id: `share_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        subtitle: '',
        percentage: autoPct,
        color: nextColor,
        category: 'custom',
      },
    ]);
  };

  const handleRemoveRule = (index: number) => {
    if (rules.length <= 1) return;
    setErrorMsg(null);
    setRules((prev) => prev.filter((_, i) => i !== index));
  };

  const handleResetDefaults = () => {
    setErrorMsg(null);
    setRules(DEFAULT_PROFIT_ALLOCATION_RULES.map((r) => ({ ...r })));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (hasEmptyName) {
      setErrorMsg('Please enter a name for every profit share row.');
      return;
    }
    if (hasInvalidPct) {
      setErrorMsg('Each percentage must be between 0% and 100%.');
      return;
    }
    if (!isTotalValid) {
      setErrorMsg(
        `Total percentage is ${totalPercentage}%. Please adjust so the total equals exactly 100%.`
      );
      return;
    }

    const sanitized = rules.map((r) => ({
      id: r.id,
      name: r.name.trim(),
      subtitle: (r.subtitle || '').trim(),
      percentage: Math.round(r.percentage * 100) / 100,
      color: r.color,
      category: r.category || 'custom',
    }));

    saveMutation.mutate(sanitized);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md overflow-y-auto animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Profit Allocation Settings"
    >
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-3xl max-h-[92dvh] flex flex-col my-auto bg-[#0b0f19] border border-[#212c42] rounded-3xl shadow-2xl shadow-black/80 z-10 overflow-hidden">
        {/* Sticky Modal Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-800 bg-[#060911]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-neon/15 border border-brand-neon/35 text-brand-neon flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                Profit Split & Percentage Settings
              </h2>
              <p className="text-[11px] text-slate-400">
                Customize profit percentages, rename shares, or add new allocation buckets (must total 100%).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
            {/* Live Proportion Preview Bar */}
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-brand-neon" />
                  Live Allocation Preview
                  {distributableProfit > 0 && (
                    <span className="text-slate-400 font-normal">
                      (Net Profit: <span className="text-white font-mono font-bold">{formatLKR(distributableProfit)}</span>)
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    'px-2.5 py-0.5 rounded-full text-[11px] font-black font-mono border',
                    isTotalValid
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                      : remaining > 0
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                      : 'bg-rose-500/15 text-rose-400 border-rose-500/40'
                  )}
                >
                  Total: {totalPercentage}%
                  {!isTotalValid &&
                    (remaining > 0 ? ` (${remaining}% left)` : ` (${Math.abs(remaining)}% over)`)}
                </span>
              </div>

              <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-900 border border-slate-800">
                {rules.map((rule) => {
                  const theme = getProfitColorTheme(rule.color);
                  const widthPct = Math.max(0, Math.min(100, rule.percentage));
                  if (widthPct <= 0) return null;
                  return (
                    <div
                      key={rule.id}
                      style={{ width: `${widthPct}%` }}
                      className={cn(theme.bar, 'h-full border-r border-slate-950 last:border-r-0 transition-all')}
                      title={`${rule.name || 'Unnamed'}: ${rule.percentage}%`}
                    />
                  );
                })}
              </div>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-950/70 border border-rose-700/70 text-rose-200 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {savedNotice && (
              <div className="p-3.5 rounded-2xl bg-emerald-950/70 border border-emerald-600/70 text-emerald-200 text-xs flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Profit allocation rules saved! Updating reports...</span>
              </div>
            )}

            {/* Editable Rules List */}
            <div className="space-y-3">
              {rules.map((rule, idx) => {
                const theme = getProfitColorTheme(rule.color);
                const previewLkr =
                  distributableProfit > 0
                    ? Math.round(distributableProfit * ((Number(rule.percentage) || 0) / 100))
                    : 0;

                return (
                  <div
                    key={rule.id}
                    className={cn(
                      'p-4 rounded-2xl bg-slate-900/80 border transition-colors space-y-3',
                      theme.border
                    )}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                      {/* Name */}
                      <div className="sm:col-span-5">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                          Share Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={rule.name}
                          onChange={(e) => handleRuleChange(idx, 'name', e.target.value)}
                          placeholder="e.g. Marketing Fund / New Partner"
                          className="w-full bg-slate-950 border border-slate-800 focus:border-brand-neon rounded-xl px-3 py-2 text-xs font-semibold text-white placeholder-slate-500 outline-none"
                        />
                      </div>

                      {/* Category */}
                      <div className="sm:col-span-3">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                          Type
                        </label>
                        <select
                          value={rule.category || 'custom'}
                          onChange={(e) =>
                            handleRuleChange(
                              idx,
                              'category',
                              e.target.value as ProfitAllocationCategory
                            )
                          }
                          className="w-full bg-slate-950 border border-slate-800 focus:border-brand-neon rounded-xl px-2.5 py-2 text-xs text-slate-200 outline-none cursor-pointer"
                        >
                          {CATEGORY_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Percentage Input */}
                      <div className="sm:col-span-3">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                          Percentage (%) *
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step="0.5"
                            required
                            value={rule.percentage}
                            onChange={(e) => {
                              const parsed = parseFloat(e.target.value);
                              handleRuleChange(idx, 'percentage', Number.isNaN(parsed) ? 0 : parsed);
                            }}
                            className="w-full bg-slate-950 border border-slate-800 focus:border-brand-neon rounded-xl pl-3 pr-7 py-2 text-xs font-mono font-black text-brand-neon outline-none"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                            %
                          </span>
                        </div>
                      </div>

                      {/* Delete Button */}
                      <div className="sm:col-span-1 flex sm:justify-end sm:pt-5">
                        <button
                          type="button"
                          onClick={() => handleRemoveRule(idx)}
                          disabled={rules.length <= 1}
                          className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                          title="Remove share"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Second row: Subtitle + Color picker + Live LKR preview */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800/70">
                      <input
                        type="text"
                        value={rule.subtitle || ''}
                        onChange={(e) => handleRuleChange(idx, 'subtitle', e.target.value)}
                        placeholder="Optional note / Sinhala description..."
                        className="flex-1 bg-slate-950/70 border border-slate-800/80 focus:border-slate-600 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-300 placeholder-slate-500 outline-none"
                      />

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        {/* Color Swatches */}
                        <div className="flex items-center gap-1.5">
                          {PROFIT_COLOR_OPTIONS.map((c) => (
                            <button
                              key={c.key}
                              type="button"
                              onClick={() => handleRuleChange(idx, 'color', c.key)}
                              title={c.label}
                              className={cn(
                                'w-4 h-4 rounded-full transition-transform cursor-pointer',
                                c.dot,
                                rule.color === c.key
                                  ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110'
                                  : 'opacity-45 hover:opacity-90'
                              )}
                            />
                          ))}
                        </div>

                        {/* Live LKR Preview */}
                        <span className={cn('text-xs font-mono font-bold min-w-[90px] text-right', theme.amount)}>
                          {formatLKR(previewLkr)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add New Share & Reset Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleAddRule}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-neon/10 hover:bg-brand-neon/20 border border-brand-neon/40 text-brand-neon text-xs font-black transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Percentage / Share</span>
              </button>

              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default (50/15/15/10/10)</span>
              </button>
            </div>
          </div>

          {/* Sticky Footer Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-slate-800 bg-[#060911]">
            <p className="text-[11px] text-slate-400">
              {isTotalValid
                ? 'Total equals 100%. Ready to save and apply across Reports & Dashboard.'
                : `Adjust percentages by ${remaining > 0 ? `+${remaining}%` : `${remaining}%`} to reach 100%.`}
            </p>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!isTotalValid || hasEmptyName || hasInvalidPct || saveMutation.isPending}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-neon hover:bg-[#d8ff33] disabled:opacity-40 disabled:cursor-not-allowed text-black text-xs font-black transition-all shadow-lg shadow-brand-neon/15 cursor-pointer"
              >
                {saveMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Split Settings</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
