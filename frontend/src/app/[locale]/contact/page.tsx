import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Building,
  ExternalLink,
} from 'lucide-react';
import WhatsAppIcon from '@/components/common/WhatsAppIcon';

const GOOGLE_MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=53%2F1%2C+Palagama+Road%2C+Undurugoda%2C+Polgasowita%2C+Sri+Lanka';
const PHONE_TEL_HREF = 'tel:+94770871018';
const EMAIL_MAILTO_HREF = 'mailto:support@shiftlk.lk';

interface ContactPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: ContactPageProps): Promise<Metadata> {
  const { locale } = await params;
  const tContact = await getTranslations({ locale, namespace: 'contact' });
  return {
    title: `${tContact('title')} | ShiftLK Spares`,
    description: tContact('subtitle'),
  };
}

export default async function ContactPage({ params }: ContactPageProps) {
  const { locale } = await params;
  const tContact = await getTranslations({ locale, namespace: 'contact' });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Header */}
      <div className="max-w-2xl space-y-2">
        <div className="inline-flex items-center gap-2 bg-brand-neon/10 border border-brand-neon/30 text-brand-neon text-xs font-bold px-3 py-1 rounded-full shadow-sm shadow-brand-neon/10">
          <Building className="w-3.5 h-3.5" />
          <span>{tContact('badge')}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
          {tContact('title')}
        </h1>
        <p className="text-sm text-slate-400 leading-relaxed">
          {tContact('subtitle')}
        </p>
      </div>

      {/* Contact Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Physical Address (Clickable -> Google Maps) */}
        <a
          href={GOOGLE_MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group block bg-slate-900 border border-slate-800 hover:border-brand-neon/60 rounded-3xl p-6 sm:p-8 space-y-3 transition-all hover:shadow-[0_0_25px_rgba(204,255,0,0.1)]"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-2xl bg-brand-neon/10 text-brand-neon border border-brand-neon/20 flex items-center justify-center group-hover:scale-105 transition-transform">
              <MapPin className="w-6 h-6" />
            </div>
            <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-brand-neon transition-colors" />
          </div>
          <h3 className="text-lg font-bold text-white group-hover:text-brand-neon transition-colors">
            {tContact('storeLocationTitle')}
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed group-hover:text-white transition-colors">
            {tContact('address')}
          </p>
          <div className="text-xs text-slate-400 pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
            <span>{tContact('storeLocationSub')}</span>
            <span className="text-brand-neon font-bold shrink-0">Google Maps →</span>
          </div>
        </a>

        {/* WhatsApp & Hotline */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
            <WhatsAppIcon className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">{tContact('directWhatsappTitle')}</h3>
            <p className="text-sm text-slate-300 mt-1">
              {tContact('whatsapp')}
            </p>
          </div>
          <div>
            <a
              href="https://wa.me/94770871018"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-green-500 hover:from-emerald-500 hover:to-green-400 text-white font-bold py-3 px-6 rounded-xl text-xs shadow-lg transition-all"
            >
              <WhatsAppIcon className="w-4 h-4 text-white" />
              <span>{tContact('openWhatsappBtn')}</span>
            </a>
          </div>
        </div>

        {/* Telephone & Email */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-sky-500/10 text-sky-400 border border-sky-500/20 flex items-center justify-center">
            <Phone className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white">{tContact('telephoneEmailTitle')}</h3>
          <div className="space-y-2 text-sm text-slate-300">
            <div>
              <a
                href={PHONE_TEL_HREF}
                className="inline-flex items-center gap-1.5 hover:text-brand-neon transition-colors font-semibold"
              >
                <Phone className="w-4 h-4 text-sky-400 shrink-0" />
                <span>{tContact('phoneLabel')}</span>
                <span className="underline decoration-sky-400/50 underline-offset-4">
                  {tContact('phone')}
                </span>
              </a>
            </div>
            <div>
              <a
                href={EMAIL_MAILTO_HREF}
                className="inline-flex items-center gap-1.5 hover:text-brand-neon transition-colors"
              >
                <Mail className="w-4 h-4 text-sky-400 shrink-0" />
                <span>{tContact('emailLabel')}</span>
                <span className="underline decoration-slate-600 underline-offset-4">
                  {tContact('email')}
                </span>
              </a>
            </div>
          </div>
        </div>

        {/* Operating Hours */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-brand-neon/10 text-brand-neon border border-brand-neon/20 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white">{tContact('businessHoursTitle')}</h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            {tContact('hours')}
          </p>
          <div className="text-xs text-slate-400 pt-2 border-t border-slate-800">
            {tContact('dispatchNote')}
          </div>
        </div>
      </div>
    </div>
  );
}
