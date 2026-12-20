'use client';

import { useState } from 'react';
import { useRouter } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import { Search, X, Wrench, ArrowRight } from 'lucide-react';

interface StickySearchBarProps {
  initialQuery?: string;
  className?: string;
}

export default function StickySearchBar({
  initialQuery = '',
  className = '',
}: StickySearchBarProps) {
  const t = useTranslations('search');
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [prevInitialQuery, setPrevInitialQuery] = useState(initialQuery);
  const [isFocused, setIsFocused] = useState(false);

  if (initialQuery !== prevInitialQuery) {
    setPrevInitialQuery(initialQuery);
    setQuery(initialQuery);
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      router.push('/products');
      return;
    }
    router.push(`/products?q=${encodeURIComponent(query.trim())}`);
  };

  const handleClear = () => {
    setQuery('');
  };

  return (
    <div className={`w-full ${className}`}>
      <form onSubmit={handleSearch} className="relative w-full">
        <div
          className={`relative flex items-center bg-slate-900 border transition-all duration-200 rounded-2xl shadow-lg overflow-hidden ${
            isFocused
              ? 'border-brand-neon ring-2 ring-brand-neon/25 shadow-[0_0_25px_rgba(204,255,0,0.2)]'
              : 'border-slate-800 hover:border-slate-600'
          }`}
        >
          <div className="pl-3 pr-1.5 sm:pl-3.5 sm:pr-2 text-brand-neon flex items-center pointer-events-none">
            <Search className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setTimeout(() => setIsFocused(false), 250)}
            placeholder={t('placeholder')}
            className="w-full bg-transparent py-2.5 sm:py-3 text-xs sm:text-sm md:text-base text-slate-100 placeholder-slate-400 focus:outline-none"
            aria-label="Search spare parts"
          />

          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 mr-1 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            type="submit"
            aria-label={t('searchBtn')}
            className="inline-flex items-center justify-center gap-1.5 bg-[#ccff00] hover:bg-[#b8e600] text-black px-3.5 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-black transition-all cursor-pointer shadow-sm active:scale-95 shrink-0 whitespace-nowrap"
          >
            <span className="hidden sm:inline">{t('searchBtn')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Quick popular OEM suggestions when focused */}
        {isFocused && !query && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-slate-800 rounded-2xl p-3.5 shadow-2xl z-50 animate-in fade-in slide-in-from-top-1 text-xs text-slate-300">
            <div className="text-[11px] font-bold tracking-wider uppercase text-slate-400 mb-2 flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-brand-neon" />
              <span>{t('popularHeading')}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: t('popPulsar'), query: 'Pulsar' },
                { label: t('popFz'), query: 'FZ' },
                { label: t('popStickers'), query: 'Sticker' },
                { label: t('popHelmets'), query: 'Helmet' },
                { label: t('popExhausts'), query: 'Exhaust' },
                { label: t('popCrashGuards'), query: 'Crash Guard' },
                { label: t('popDiscover'), query: 'Discover' },
                { label: t('popR15'), query: 'R15' },
              ].map((suggestion) => (
                <button
                  key={suggestion.query}
                  type="button"
                  onMouseDown={() => {
                    setQuery(suggestion.query);
                    router.push(`/products?q=${encodeURIComponent(suggestion.query)}`);
                  }}
                  className="bg-slate-850 hover:bg-brand-neon/15 hover:text-brand-neon border border-slate-800 hover:border-brand-neon/50 px-2.5 py-1 rounded-lg transition-colors cursor-pointer font-medium"
                >
                  {suggestion.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
