'use client';

import React, { useRef, useState } from 'react';
import {
  UploadCloud,
  Plus,
  Trash2,
  Loader2,
  AlertCircle,
  Sparkles,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  Hash,
  Layers,
  Check,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { authorizedFetch } from '@/lib/api-client';
import { resolveProductImageUrl } from '@/lib/utils/image';
import { Button } from '@/components/ui/button';

export interface ProductVariantFormItem {
  id?: string;
  designCode: string;
  name: string;
  imageUrl: string;
  stockQty: number;
  priceOverride: string; // empty string = inherit base product price
  displayOrder: number;
  isActive: boolean;
}

interface ProductVariantsEditorProps {
  variants: ProductVariantFormItem[];
  onChange: (variants: ProductVariantFormItem[]) => void;
  baseSellingPrice: number;
  partNumberPrefix?: string;
}

const MAX_BATCH_UPLOAD = 6;

export function ProductVariantsEditor({
  variants,
  onChange,
  baseSellingPrice,
  partNumberPrefix,
}: ProductVariantsEditorProps) {
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const singleInputRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadingRowIdx, setUploadingRowIdx] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [defaultBulkStock, setDefaultBulkStock] = useState<string>('5');
  const [codePrefix, setCodePrefix] = useState<string>('D-');
  const [isDragging, setIsDragging] = useState(false);

  const apiUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1').replace(
    /\/$/,
    ''
  );

  // Suggest next sequential Design ID (e.g. D-01, D-02, ... or ST-01, ST-02)
  const getNextDesignCode = (existing: ProductVariantFormItem[], offset = 0): string => {
    const prefix = (codePrefix || 'D-').toUpperCase();
    const existingCodes = new Set(existing.map((v) => v.designCode.trim().toUpperCase()));
    let num = existing.length + 1 + offset;
    let candidate = `${prefix}${String(num).padStart(2, '0')}`;
    while (existingCodes.has(candidate)) {
      num += 1;
      candidate = `${prefix}${String(num).padStart(2, '0')}`;
    }
    return candidate;
  };

  // Detect duplicate codes for instant visual warning
  const duplicateCodes = new Set<string>();
  const seenCodes = new Set<string>();
  variants.forEach((v) => {
    const c = v.designCode.trim().toUpperCase();
    if (!c) return;
    if (seenCodes.has(c)) duplicateCodes.add(c);
    seenCodes.add(c);
  });

  const activeTotalStock = variants
    .filter((v) => v.isActive)
    .reduce((sum, v) => sum + (Number(v.stockQty) || 0), 0);

  // Bulk upload multiple design images to Cloudflare R2 -> creates one design card per uploaded photo!
  const handleBulkUploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setError('');
    setUploading(true);

    try {
      const uploadedUrls: string[] = [];
      for (let i = 0; i < files.length; i += MAX_BATCH_UPLOAD) {
        const batch = files.slice(i, i + MAX_BATCH_UPLOAD);
        setUploadStatus(
          `Uploading design ${i + 1}–${Math.min(i + batch.length, files.length)} of ${files.length} to Cloudflare R2...`
        );

        const endpoint =
          batch.length === 1 ? `${apiUrl}/admin/uploads` : `${apiUrl}/admin/uploads/multiple`;
        const formData = new FormData();
        formData.append('folder', 'products');
        if (batch.length === 1) {
          formData.append('file', batch[0]);
        } else {
          batch.forEach((f) => formData.append('files', f));
        }

        const res = await authorizedFetch(endpoint, {
          method: 'POST',
          body: formData,
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(json?.error?.message || 'Failed to upload design images');
        }

        const list: Array<{ url: string }> = Array.isArray(json.data) ? json.data : [json.data];
        list.forEach((item) => {
          uploadedUrls.push(resolveProductImageUrl(item.url));
        });
      }

      const initStock = Math.max(0, Number(defaultBulkStock) || 0);
      const nextList = [...variants];

      uploadedUrls.forEach((url) => {
        const nextCode = getNextDesignCode(nextList);
        nextList.push({
          designCode: nextCode,
          name: '',
          imageUrl: url,
          stockQty: initStock,
          priceOverride: '',
          displayOrder: nextList.length,
          isActive: true,
        });
      });

      onChange(nextList);
    } catch (err: any) {
      setError(err.message || 'Design image upload failed.');
    } finally {
      setUploading(false);
      setUploadStatus('');
      if (bulkInputRef.current) bulkInputRef.current.value = '';
    }
  };

  // Replace/upload image for a specific single design row
  const handleRowImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const rowIdx = uploadingRowIdx;
    e.target.value = '';
    if (!file || rowIdx === null) return;

    setError('');
    try {
      const formData = new FormData();
      formData.append('folder', 'products');
      formData.append('file', file);

      const res = await authorizedFetch(`${apiUrl}/admin/uploads`, {
        method: 'POST',
        body: formData,
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error?.message || 'Failed to upload design photo');
      }
      const url = resolveProductImageUrl(json.data?.url || '');
      const updated = [...variants];
      if (updated[rowIdx]) {
        updated[rowIdx] = { ...updated[rowIdx], imageUrl: url };
        onChange(updated);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to upload design photo');
    } finally {
      setUploadingRowIdx(null);
    }
  };

  const addEmptyDesign = () => {
    const nextCode = getNextDesignCode(variants);
    onChange([
      ...variants,
      {
        designCode: nextCode,
        name: '',
        imageUrl: '',
        stockQty: Math.max(0, Number(defaultBulkStock) || 0),
        priceOverride: '',
        displayOrder: variants.length,
        isActive: true,
      },
    ]);
  };

  const updateRow = (idx: number, patch: Partial<ProductVariantFormItem>) => {
    const updated = [...variants];
    updated[idx] = { ...updated[idx], ...patch };
    onChange(updated);
  };

  const removeRow = (idx: number) => {
    const updated = variants
      .filter((_, i) => i !== idx)
      .map((v, i) => ({ ...v, displayOrder: i }));
    onChange(updated);
  };

  const moveRow = (idx: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= variants.length) return;
    const copy = [...variants];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    onChange(copy.map((v, i) => ({ ...v, displayOrder: i })));
  };

  const applyStockToAll = () => {
    const qty = Math.max(0, Number(defaultBulkStock) || 0);
    onChange(variants.map((v) => ({ ...v, stockQty: qty })));
  };

  const autoNumberAllCodes = () => {
    const prefix = (codePrefix || 'D-').toUpperCase();
    onChange(
      variants.map((v, i) => ({
        ...v,
        designCode: `${prefix}${String(i + 1).padStart(2, '0')}`,
      }))
    );
  };

  return (
    <div className="space-y-4">
      {/* Hidden File Inputs */}
      <input
        ref={bulkInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        onChange={(e) => e.target.files && handleBulkUploadFiles(e.target.files)}
        className="hidden"
      />
      <input
        ref={singleInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        onChange={handleRowImageFile}
        className="hidden"
      />

      {/* Quick Config Strip (Prefix & Default Stock) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
            Auto Design ID Prefix
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={codePrefix}
              onChange={(e) => setCodePrefix(e.target.value.toUpperCase())}
              placeholder={partNumberPrefix ? `${partNumberPrefix}-` : 'D-'}
              className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono font-bold text-brand-neon focus:outline-none focus:border-brand-neon uppercase"
            />
            {variants.length > 0 && (
              <button
                type="button"
                onClick={autoNumberAllCodes}
                className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-200 whitespace-nowrap cursor-pointer"
                title="Re-number all Design IDs sequentially"
              >
                Re-ID All
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
            Default Stock per Design
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min="0"
              value={defaultBulkStock}
              onChange={(e) => setDefaultBulkStock(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-brand-neon"
            />
            {variants.length > 0 && (
              <button
                type="button"
                onClick={applyStockToAll}
                className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-200 whitespace-nowrap cursor-pointer"
                title="Apply this stock quantity to every design below"
              >
                Set All
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between bg-slate-950/70 rounded-xl p-2.5 border border-slate-800/80">
          <span className="text-[10px] uppercase font-bold text-slate-400">
            Total Active Designs & Stock
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-sm font-black text-white">
              {variants.filter((v) => v.isActive).length}{' '}
              <span className="text-xs font-normal text-slate-400">designs</span>
            </span>
            <span className="text-sm font-mono font-black text-brand-neon">
              {activeTotalStock} pcs
            </span>
          </div>
        </div>
      </div>

      {/* Bulk Dropzone to Upload Multiple Sticker / Variant Designs at Once */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleBulkUploadFiles(e.dataTransfer.files);
          }
        }}
        onClick={() => !uploading && bulkInputRef.current?.click()}
        className={cn(
          'border-2 border-dashed rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 cursor-pointer transition-all',
          isDragging
            ? 'border-brand-neon bg-brand-neon/10'
            : 'border-slate-800 bg-slate-900/40 hover:bg-slate-900 hover:border-brand-neon/50',
          uploading && 'pointer-events-none opacity-80'
        )}
      >
        <div className="flex items-center gap-3.5 text-left">
          <div className="w-11 h-11 rounded-2xl bg-brand-neon/10 border border-brand-neon/30 flex items-center justify-center text-brand-neon shrink-0">
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <UploadCloud className="w-5 h-5" />
            )}
          </div>
          <div>
            <p className="text-xs sm:text-sm font-bold text-white">
              {uploading
                ? uploadStatus || 'Uploading designs to Cloudflare R2...'
                : 'Bulk Upload Design Photos (Select Multiple Photos at Once)'}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Each photo automatically creates a selectable design with a unique ID ({codePrefix}01,{' '}
              {codePrefix}02...). Ideal for stickers, decals, colors & helmet visors.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            addEmptyDesign();
          }}
          className="shrink-0 text-xs gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Blank Design
        </Button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {duplicateCodes.size > 0 && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 flex items-center gap-2 text-xs text-amber-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            Duplicate Design IDs detected:{' '}
            <strong className="font-mono">{Array.from(duplicateCodes).join(', ')}</strong>. Every
            design inside a product must have a unique ID.
          </span>
        </div>
      )}

      {/* Design Cards Grid */}
      {variants.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {variants.map((v, idx) => {
            const isDup = duplicateCodes.has(v.designCode.trim().toUpperCase());
            return (
              <div
                key={v.id || `new-${idx}`}
                className={cn(
                  'p-3.5 rounded-2xl border transition-all space-y-3',
                  isDup
                    ? 'bg-amber-950/20 border-amber-500/60'
                    : v.isActive
                    ? 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                    : 'bg-slate-950/60 border-slate-800/60 opacity-60'
                )}
              >
                <div className="flex items-start gap-3">
                  {/* Design Photo Thumbnail + Quick Upload Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setUploadingRowIdx(idx);
                      singleInputRef.current?.click();
                    }}
                    className="relative w-20 h-20 rounded-xl bg-slate-950 border border-slate-800 hover:border-brand-neon overflow-hidden shrink-0 flex flex-col items-center justify-center group cursor-pointer"
                    title="Click to upload/change design photo"
                  >
                    {uploadingRowIdx === idx ? (
                      <Loader2 className="w-5 h-5 text-brand-neon animate-spin" />
                    ) : v.imageUrl ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resolveProductImageUrl(v.imageUrl)}
                          alt={v.designCode}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-bold text-brand-neon">
                          Change
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col items-center text-slate-500 group-hover:text-brand-neon">
                        <ImageIcon className="w-5 h-5 mb-0.5" />
                        <span className="text-[9px] font-bold">Upload</span>
                      </div>
                    )}
                    <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/80 text-brand-neon text-[9px] font-mono font-black">
                      #{idx + 1}
                    </span>
                  </button>

                  {/* Design ID + Optional Label */}
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center gap-1.5">
                      <div className="flex-1">
                        <label className="text-[10px] font-bold text-slate-400 flex items-center gap-1 mb-0.5">
                          <Hash className="w-2.5 h-2.5 text-brand-neon" />
                          Design ID *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. D-01"
                          value={v.designCode}
                          onChange={(e) =>
                            updateRow(idx, { designCode: e.target.value.toUpperCase() })
                          }
                          className={cn(
                            'w-full px-2.5 py-1.5 bg-slate-950 border rounded-xl text-xs font-mono font-black uppercase focus:outline-none',
                            isDup
                              ? 'border-amber-500 text-amber-300'
                              : 'border-slate-800 text-brand-neon focus:border-brand-neon'
                          )}
                        />
                      </div>

                      {/* Reorder + Delete */}
                      <div className="flex items-center gap-0.5 pt-4">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveRow(idx, 'up')}
                          className="p-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === variants.length - 1}
                          onClick={() => moveRow(idx, 'down')}
                          className="p-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeRow(idx)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          title="Remove design"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      placeholder="Optional label (e.g. Repsol 93 / Red Monster)"
                      value={v.name}
                      onChange={(e) => updateRow(idx, { name: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-neon"
                    />
                  </div>
                </div>

                {/* Stock Qty, Optional Price Override, Active Toggle */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 items-end">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                      Stock Qty *
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={v.stockQty}
                      onChange={(e) =>
                        updateRow(idx, { stockQty: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono font-bold text-white focus:outline-none focus:border-brand-neon"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                      Price (opt.)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder={baseSellingPrice > 0 ? `Rs. ${baseSellingPrice}` : 'Same'}
                      value={v.priceOverride}
                      onChange={(e) => updateRow(idx, { priceOverride: e.target.value })}
                      className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-neon"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => updateRow(idx, { isActive: !v.isActive })}
                    className={cn(
                      'h-[30px] px-2.5 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1 transition-colors cursor-pointer',
                      v.isActive
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : 'bg-slate-950 text-slate-500 border-slate-800'
                    )}
                  >
                    {v.isActive && <Check className="w-3 h-3" />}
                    <span>{v.isActive ? 'Visible' : 'Hidden'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {variants.length === 0 && (
        <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/70 text-[11px] text-slate-400 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-brand-neon shrink-0" />
          <span>
            Leave empty for standard single-item spare parts. Add designs only if this product has
            multiple styles/patterns (like sticker sheets, graphics, or colors) customers can pick
            together in one order.
          </span>
        </div>
      )}
    </div>
  );
}
