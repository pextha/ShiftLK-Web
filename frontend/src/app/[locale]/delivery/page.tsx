import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { getDeliveryZones, SL_POST_STICKER_RATES } from '@/services/deliveryService';
import { formatLKR } from '@/lib/utils/currency';
import {
  localizeDistrict,
  localizeProvince,
  localizeEstimatedDays,
} from '@/lib/utils/locale-labels';
import { AppLocale } from '@/lib/db/schema.types';
import {
  Truck,
  Clock,
  ShieldCheck,
  AlertCircle,
  MapPin,
  CheckCircle2,
} from 'lucide-react';

interface DeliveryPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: DeliveryPageProps): Promise<Metadata> {
  const { locale } = await params;
  const tDelivery = await getTranslations({ locale, namespace: 'delivery' });
  return {
    title: `${tDelivery('title')} | ShiftLK Spares`,
    description: tDelivery('subtitle'),
  };
}

export default async function DeliveryPage({ params }: DeliveryPageProps) {
  const { locale } = await params;
  const appLocale = locale as AppLocale;

  const tDelivery = await getTranslations({ locale, namespace: 'delivery' });
  const zones = await getDeliveryZones();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Header */}
      <div className="max-w-2xl space-y-2">
        <div className="inline-flex items-center gap-2 bg-brand-neon/10 border border-brand-neon/30 text-brand-neon text-xs font-bold px-3 py-1 rounded-full shadow-sm shadow-brand-neon/10">
          <Truck className="w-3.5 h-3.5" />
          <span>{tDelivery('badge')}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
          {tDelivery('title')}
        </h1>
        <p className="text-sm text-slate-400 leading-relaxed">
          {tDelivery('subtitle')}
        </p>
      </div>

      {/* Highlights: Standard Courier vs SL Speed Post Stickers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-2.5 text-brand-neon font-bold text-base">
            <Truck className="w-5 h-5 text-brand-neon shrink-0" />
            <span>{tDelivery('standardCardTitle')}</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {tDelivery('standardCardDesc')}
          </p>
          <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-2xl space-y-1.5 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">{tDelivery('first1kgLabel')}</span>
              <span className="text-brand-neon font-mono font-bold text-sm">
                {formatLKR(425, appLocale)}
              </span>
            </div>
            <div className="flex justify-between items-center border-t border-slate-850 pt-1.5">
              <span className="text-slate-400">{tDelivery('extra1kgLabel')}</span>
              <span className="text-emerald-400 font-mono font-bold">
                +{formatLKR(100, appLocale)} / kg
              </span>
            </div>
            <div className="text-[11px] text-slate-400 pt-1">
              {tDelivery('standardEstNote')}
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-2.5 text-emerald-400 font-bold text-base">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{tDelivery('stickerCardTitle')}</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {tDelivery('stickerCardDesc')}
          </p>
          <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-2xl space-y-1.5 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">{tDelivery('under250gLabel')}</span>
              <span className="text-emerald-400 font-mono font-bold text-sm">
                {formatLKR(220, appLocale)}
              </span>
            </div>
            <div className="flex justify-between items-center border-t border-slate-850 pt-1.5">
              <span className="text-slate-400">{tDelivery('serviceLabel')}</span>
              <span className="text-slate-300 font-medium">{tDelivery('serviceVal')}</span>
            </div>
            <div className="text-[11px] text-slate-400 pt-1">
              {tDelivery('stickerTip')}
            </div>
          </div>
        </div>
      </div>

      {/* SL Post Courier (40kg) Weight-Based Sticker Rates Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <span>{tDelivery('stickerCardTitle')} — SL Post Courier (0 – 40 kg)</span>
          </h2>
          <span className="text-xs text-emerald-400 font-semibold">
            {tDelivery('serviceVal')}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
          {SL_POST_STICKER_RATES.map((tier) => (
            <div
              key={tier.label}
              className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 flex flex-col justify-between gap-1"
            >
              <span className="text-[11px] font-semibold text-slate-400">{tier.label}</span>
              <span className="text-sm font-mono font-black text-emerald-400">
                {formatLKR(tier.fee, appLocale)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Complete 25 Districts Delivery Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <MapPin className="w-5 h-5 text-brand-neon" />
            <span>{tDelivery('tableTitle')}</span>
          </h2>
          <span className="text-xs text-slate-400">
            {tDelivery('tableSummary')}
          </span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-800">
          <table className="w-full text-xs sm:text-sm text-left text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[11px] font-semibold">
              <tr>
                <th className="px-5 py-3.5">{tDelivery('tableDistrict')}</th>
                <th className="px-5 py-3.5">{tDelivery('tableProvince')}</th>
                <th className="px-5 py-3.5">{tDelivery('tableBaseFee')}</th>
                <th className="px-5 py-3.5">{tDelivery('tableExtraWeight')}</th>
                <th className="px-5 py-3.5">{tDelivery('tableStickers')}</th>
                <th className="px-5 py-3.5">{tDelivery('tableEstTime')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {zones.map((zone) => (
                <tr key={zone.id} className="hover:bg-slate-850/50 transition-colors">
                  <td className="px-5 py-3 font-bold text-white">
                    {localizeDistrict(zone.district, appLocale)}
                  </td>
                  <td className="px-5 py-3 text-slate-400">
                    {localizeProvince(zone.province, appLocale)}
                  </td>
                  <td className="px-5 py-3 font-mono font-bold text-brand-neon">
                    {formatLKR(zone.base_fee, appLocale)}
                  </td>
                  <td className="px-5 py-3 font-mono text-slate-300">
                    +{formatLKR(zone.extra_per_kg, appLocale)}
                  </td>
                  <td className="px-5 py-3 font-mono font-bold text-emerald-400">
                    {formatLKR(220, appLocale)}
                  </td>
                  <td className="px-5 py-3 text-slate-300">
                    {localizeEstimatedDays(zone.estimated_days, appLocale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pricing Examples & Transparent Policy */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-2xl text-xs text-slate-300">
            <div className="font-bold text-white mb-1">📦 {tDelivery('ex1Title')}</div>
            <div className="text-emerald-400 font-mono font-bold text-sm">{tDelivery('ex1Price')}</div>
            <div className="text-[11px] text-slate-400 mt-1">{tDelivery('ex1Desc')}</div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-2xl text-xs text-slate-300">
            <div className="font-bold text-white mb-1">🏍️ {tDelivery('ex2Title')}</div>
            <div className="text-brand-neon font-mono font-bold text-sm">{tDelivery('ex2Price')}</div>
            <div className="text-[11px] text-slate-400 mt-1">{tDelivery('ex2Desc')}</div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-2xl text-xs text-slate-300">
            <div className="font-bold text-white mb-1">⚖️ {tDelivery('ex3Title')}</div>
            <div className="text-white font-mono font-bold text-sm">{tDelivery('ex3Price')}</div>
            <div className="text-[11px] text-slate-400 mt-1">{tDelivery('ex3Desc')}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
