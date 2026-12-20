'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Link } from '@/i18n/routing';
import { useLocale, useTranslations } from 'next-intl';
import LanguageSwitcher from './LanguageSwitcher';
import StickySearchBar from './StickySearchBar';
import ThemeToggle from '@/components/common/ThemeToggle';
import { useTheme } from '@/lib/theme-context';
import {
  Menu,
  X,
  Truck,
  ShieldCheck,
  Flame,
  Shield,
  PackageSearch,
} from 'lucide-react';
import WhatsAppIcon from '@/components/common/WhatsAppIcon';
import AdminLoginModal from './AdminLoginModal';

export default function Header() {
  const locale = useLocale();
  const isIndic = locale === 'si' || locale === 'ta';
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const tProd = useTranslations('product');
  const { theme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  const logoSrc =
    theme === 'light'
      ? '/assets/shiftlk-logo-light.png'
      : '/assets/shiftlk-logo-dark.png';

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-slate-950/95 backdrop-blur-md border-b border-slate-800 transition-colors duration-200">
      {/* Top micro banner */}
      <div className="bg-slate-900 border-b border-slate-800 text-xs font-semibold py-1.5 px-4 transition-colors duration-200">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-hidden text-ellipsis whitespace-nowrap min-w-0">
            <span className="bg-[#ccff00] text-black text-[10px] font-black uppercase px-2 py-0.5 rounded tracking-wider shadow-sm shrink-0">
              {tCommon('islandwideBadge')}
            </span>
            <span className="text-slate-300 hidden sm:inline text-[11px] truncate">
              {tCommon('topBannerDesktop')}
            </span>
            <span className="text-slate-300 sm:hidden text-[11px] truncate">
              {tCommon('topBannerMobile')}
            </span>
          </div>
          <div className="flex items-center gap-3 sm:gap-4 text-[11px] font-bold shrink-0">
            <Link
              href="/track-order"
              className="hidden sm:flex items-center gap-1 text-slate-300 hover:text-brand-neon transition-colors whitespace-nowrap"
            >
              <PackageSearch className="w-3.5 h-3.5 text-brand-neon shrink-0" />
              <span>{t('trackOrder')}</span>
            </Link>
            <a
              href="https://wa.me/94770871018"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-brand-neon hover:opacity-80 transition-opacity whitespace-nowrap"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 text-brand-neon shrink-0" />
              <span>{tCommon('whatsappLabel')}: 077 087 1018</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main navigation header */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 sm:py-2.5">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 xl:gap-4">
          {/* Brand Logo with Polgasowita Badge */}
          <Link href="/" className="flex items-center gap-2 group py-0.5 shrink-0" aria-label="ShiftLK Spares Home">
            <div className="relative h-8 sm:h-11 flex items-center">
              <Image
                src={logoSrc}
                alt="ShiftLK Spares - Precious Parts For Every Ride"
                width={165}
                height={64}
                priority
                unoptimized
                className="h-8 sm:h-11 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
              />
            </div>
            <div className="hidden xl:flex flex-col border-l border-slate-800 pl-2.5 shrink-0">
              <span className="text-[10px] text-brand-neon font-black tracking-widest uppercase leading-tight">
                {tCommon('polgasowita')}
              </span>
              <span className="text-[9px] text-slate-400 font-medium leading-tight">
                {tCommon('sriLanka')}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav
            className={`hidden lg:flex items-center justify-center whitespace-nowrap font-semibold text-slate-300 ${isIndic
              ? 'text-[11.5px] xl:text-xs gap-2 xl:gap-3'
              : 'text-xs xl:text-[13px] gap-2.5 xl:gap-4'
              }`}
          >
            <Link
              href="/"
              className="hover:text-brand-neon transition-colors shrink-0 whitespace-nowrap"
            >
              <span>{t('home')}</span>
            </Link>
            <Link
              href="/products"
              className="hover:text-brand-neon transition-colors flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              <Flame className="w-3.5 h-3.5 text-brand-neon shrink-0" />
              <span>{t('products')}</span>
            </Link>
            <Link
              href="/track-order"
              className="hover:text-brand-neon transition-colors flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              <PackageSearch className="w-3.5 h-3.5 text-brand-neon shrink-0" />
              <span>{t('trackOrder')}</span>
            </Link>
            <Link
              href="/delivery"
              className="hover:text-brand-neon transition-colors flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              <Truck className="w-3.5 h-3.5 text-slate-400 group-hover:text-brand-neon shrink-0" />
              <span>{t('delivery')}</span>
            </Link>
            <Link
              href="/returns"
              className="hover:text-brand-neon transition-colors flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{t('returns')}</span>
            </Link>
            <Link
              href="/about"
              className="hover:text-brand-neon transition-colors shrink-0 whitespace-nowrap"
            >
              <span>{t('about')}</span>
            </Link>
            <Link
              href="/contact"
              className="hover:text-brand-neon transition-colors shrink-0 whitespace-nowrap"
            >
              <span>{t('contact')}</span>
            </Link>
          </nav>

          {/* Actions & Language Switcher */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Always-visible Language Switcher */}
            <LanguageSwitcher />

            {/* Light / Dark Theme Toggle */}
            <ThemeToggle
              switchToDarkLabel={tCommon('switchToDark')}
              switchToLightLabel={tCommon('switchToLight')}
            />

            {/* Subtle Staff / Admin Portal Entry Icon (Desktop/Tablet; on mobile it lives in the menu drawer) */}
            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className="hidden sm:inline-flex p-2 text-slate-300 hover:text-brand-neon bg-slate-900 hover:bg-slate-850 rounded-xl border border-slate-800 hover:border-brand-neon/50 transition-colors cursor-pointer shrink-0"
              title={tCommon('staffPortal')}
              aria-label={tCommon('staffPortal')}
            >
              <Shield className="w-4 h-4" />
            </button>

            {/* Direct WhatsApp Hotline Button */}
            <a
              href="https://wa.me/94770871018"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 bg-[#25D366] hover:bg-[#20ba59] text-black px-3 py-2 rounded-xl text-xs font-black transition-all shadow-lg shadow-emerald-950/20 hover:scale-[1.02] active:scale-95 shrink-0 whitespace-nowrap"
              title={tCommon('whatsappTitle')}
            >
              <WhatsAppIcon className="w-4 h-4 text-black shrink-0" />
              <span>{tCommon('whatsappLabel')}</span>
            </a>

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-slate-300 hover:text-white bg-slate-900 border border-slate-800 rounded-xl cursor-pointer shrink-0"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Sticky Search Bar row */}
        <div className="mt-2.5">
          <StickySearchBar />
        </div>
      </div>

      {/* Mobile drawer navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-slate-950/98 backdrop-blur-xl px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-1.5 text-sm font-medium">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-xl hover:bg-slate-900 text-slate-200 hover:text-brand-neon transition-colors"
            >
              {t('home')}
            </Link>
            <Link
              href="/products"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-xl hover:bg-slate-900 text-slate-200 hover:text-brand-neon flex items-center justify-between transition-colors"
            >
              <span>{t('products')}</span>
              <span className="text-[10px] font-black bg-brand-neon/15 text-brand-neon border border-brand-neon/30 px-2 py-0.5 rounded-full">
                {tProd('inStock')}
              </span>
            </Link>
            <Link
              href="/track-order"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-xl hover:bg-slate-900 text-slate-200 hover:text-brand-neon flex items-center gap-2 transition-colors"
            >
              <PackageSearch className="w-4 h-4 text-brand-neon" />
              <span>{t('trackOrder')}</span>
            </Link>
            <Link
              href="/delivery"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-xl hover:bg-slate-900 text-slate-200 hover:text-brand-neon transition-colors"
            >
              {t('delivery')} ({tCommon('districts25')})
            </Link>
            <Link
              href="/returns"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-xl hover:bg-slate-900 text-slate-200 hover:text-brand-neon transition-colors"
            >
              {t('returns')}
            </Link>
            <Link
              href="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-xl hover:bg-slate-900 text-slate-200 hover:text-brand-neon transition-colors"
            >
              {t('about')}
            </Link>
            <Link
              href="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2.5 rounded-xl hover:bg-slate-900 text-slate-200 hover:text-brand-neon transition-colors"
            >
              {t('contact')}
            </Link>
          </div>

          <div className="pt-2 border-t border-slate-800 flex flex-col gap-2">
            <a
              href="https://wa.me/94770871018"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20ba59] text-black py-3 rounded-xl text-sm font-black shadow-lg"
            >
              <WhatsAppIcon className="w-5 h-5 text-black" />
              <span>{tCommon('fastSupport')} (077 087 1018)</span>
            </a>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setAdminModalOpen(true);
              }}
              className="w-full flex items-center justify-center gap-2 text-xs text-slate-400 hover:text-brand-neon py-2 transition-colors cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-brand-neon" />
              <span>{tCommon('staffPortal')}</span>
            </button>
          </div>
        </div>
      )}
      </header>

      {/* Admin Login Modal Entry Point */}
      <AdminLoginModal
        isOpen={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
      />
    </>
  );
}
