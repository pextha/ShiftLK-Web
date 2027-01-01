'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  resolveProductImageUrl,
  isLocalOrUnoptimizedImage,
} from '@/lib/utils/image';

interface ProductGalleryProps {
  images: string[];
  productName: string;
  focusedImageUrl?: string | null;
  focusedBadge?: string | null;
}

export default function ProductGallery({
  images,
  productName,
  focusedImageUrl,
  focusedBadge,
}: ProductGalleryProps) {
  const displayImages = (images && images.length > 0 ? images : [undefined]).map((url) =>
    resolveProductImageUrl(url)
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [overrideUrl, setOverrideUrl] = useState<string | null>(null);
  const [overrideBadge, setOverrideBadge] = useState<string | null>(null);

  useEffect(() => {
    if (focusedImageUrl) {
      const resolved = resolveProductImageUrl(focusedImageUrl);
      const matchIdx = displayImages.findIndex((img) => img === resolved);
      if (matchIdx >= 0) {
        setActiveIndex(matchIdx);
        setOverrideUrl(null);
      } else {
        setOverrideUrl(resolved);
      }
      setOverrideBadge(focusedBadge || null);
    } else {
      setOverrideUrl(null);
      setOverrideBadge(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedImageUrl, focusedBadge]);

  const activeUrl = overrideUrl || displayImages[activeIndex] || displayImages[0];

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Main Large Image */}
      <div className="relative aspect-4/3 w-full overflow-hidden rounded-2xl bg-slate-950 border border-slate-800 shadow-xl">
        <Image
          src={activeUrl}
          alt={`${productName} image ${activeIndex + 1}`}
          fill
          priority
          unoptimized={isLocalOrUnoptimizedImage(activeUrl)}
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover object-center transition-all duration-300"
        />
        {overrideBadge && (
          <div className="absolute top-3 left-3 z-10 px-3 py-1 rounded-xl bg-black/85 border border-[#ccff00]/60 text-[#ccff00] font-mono font-black text-xs shadow-lg backdrop-blur-md">
            {overrideBadge}
          </div>
        )}
      </div>

      {/* Thumbnails row (if more than 1 image) */}
      {displayImages.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {displayImages.map((img, idx) => {
            const isSelected = !overrideUrl && activeIndex === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setOverrideUrl(null);
                  setOverrideBadge(null);
                  setActiveIndex(idx);
                }}
                className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? 'border-[#ccff00] ring-2 ring-[#ccff00]/40 shadow-md shadow-[#ccff00]/10'
                    : 'border-[#1f293d] opacity-60 hover:opacity-100 hover:border-slate-600'
                }`}
              >
                <Image
                  src={img}
                  alt={`${productName} thumbnail ${idx + 1}`}
                  fill
                  unoptimized={isLocalOrUnoptimizedImage(img)}
                  sizes="80px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
