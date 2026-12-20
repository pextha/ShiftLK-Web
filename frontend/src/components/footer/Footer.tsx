import Image from 'next/image';
import { Link } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import {
  MapPin,
  Phone,
  Clock,
  Mail,
  ShieldCheck,
  Truck,
  MessageCircle,
} from 'lucide-react';
import WhatsAppIcon from '@/components/common/WhatsAppIcon';

const GOOGLE_MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=53%2F1%2C+Palagama+Road%2C+Undurugoda%2C+Polgasowita%2C+Sri+Lanka';
const PHONE_TEL_HREF = 'tel:+94770871018';
const EMAIL_MAILTO_HREF = 'mailto:support@shiftlk.lk';

export default function Footer() {
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const tContact = useTranslations('contact');
  const tFooter = useTranslations('footer');

  return (
    <footer className="bg-slate-950 border-t border-slate-800 text-slate-400 text-sm mt-20 transition-colors">
      {/* Trust bar */}
      <div className="border-b border-slate-800 bg-slate-900 py-8 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-brand-neon/10 text-brand-neon border border-brand-neon/25 shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-base">
                {tCommon('islandwideDelivery')}
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                {tCommon('islandwideDesc')}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-[#25D366]/10 text-[#25D366] border border-[#25D366]/25 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-base">
                {tCommon('verifiedQuality')}
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                {tCommon('verifiedQualityDesc')}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-brand-neon/10 text-brand-neon border border-brand-neon/25 shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white text-base">
                {tCommon('fastSupport')}
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                {tCommon('fastSupportDesc')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main footer content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand & Bio */}
          <div className="space-y-4">
            <Link href="/" className="inline-block group">
              <Image
                src="/assets/shiftlk-logo-dark.png"
                alt="ShiftLK Spares - Precious Parts For Every Ride"
                width={170}
                height={68}
                unoptimized
                className="logo-dark-only h-11 w-auto object-contain transition-transform group-hover:scale-105"
              />
              <Image
                src="/assets/shiftlk-logo-light.png"
                alt="ShiftLK Spares - Precious Parts For Every Ride"
                width={170}
                height={68}
                unoptimized
                className="logo-light-only h-11 w-auto object-contain transition-transform group-hover:scale-105"
              />
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tFooter('bio')}
            </p>
            <div className="inline-flex items-center gap-2 bg-brand-neon/10 border border-brand-neon/25 px-2.5 py-1 rounded-lg text-[10px] font-black text-brand-neon tracking-wider uppercase">
              {tCommon('motto')}
            </div>

            {/* Social media links */}
            <div className="pt-2">
              <div className="text-xs font-semibold text-white mb-2">{tFooter('connectWithUs')}</div>
              <div className="flex items-center gap-2.5">
                <a
                  href="https://web.facebook.com/profile.php?id=61590864905903"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:bg-blue-600/20 hover:border-blue-500/40 transition-colors"
                  aria-label="Facebook"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </a>
                <a
                  href="https://www.tiktok.com/@shiftlk.spares?_r=1&_t=ZS-9CO3MXtAsHV"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 hover:border-slate-600 transition-colors"
                  aria-label="TikTok"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
                  </svg>
                </a>
              </div>
            </div>
          </div>

          {/* Quick links */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              {tFooter('quickNavigation')}
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/" className="hover:text-brand-neon transition-colors">
                  {tNav('home')}
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-brand-neon transition-colors">
                  {tNav('products')}
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="hover:text-brand-neon transition-colors text-brand-neon font-semibold">
                  {tNav('trackOrder')}
                </Link>
              </li>
              <li>
                <Link href="/delivery" className="hover:text-brand-neon transition-colors">
                  {tNav('delivery')} ({tCommon('districts25')})
                </Link>
              </li>
              <li>
                <Link href="/returns" className="hover:text-brand-neon transition-colors">
                  {tNav('returns')}
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-brand-neon transition-colors">
                  {tNav('about')}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-brand-neon transition-colors">
                  {tNav('contact')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Business Hours & Sourcing Hub */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              {tFooter('operatingHours')}
            </h4>
            <div className="space-y-2 text-xs text-slate-400">
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-brand-neon shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-200">{tFooter('hours24')}</div>
                  <div>{tFooter('every365Days')}</div>
                </div>
              </div>
              <div className="flex items-start gap-2 pt-1">
                <Clock className="w-4 h-4 text-brand-neon shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-200">{tFooter('sundayAndPoya')}</div>
                  <div>{tFooter('open24Dispatch')}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Details */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              {tFooter('mainStoreTitle')}
            </h4>
            <div className="space-y-2.5 text-xs text-slate-400">
              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2 hover:text-brand-neon transition-colors group"
              >
                <MapPin className="w-4 h-4 text-brand-neon shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                <span className="group-hover:underline underline-offset-2">{tContact('address')}</span>
              </a>
              <a
                href={PHONE_TEL_HREF}
                className="flex items-center gap-2 hover:text-brand-neon transition-colors group"
              >
                <Phone className="w-4 h-4 text-brand-neon shrink-0 group-hover:scale-110 transition-transform" />
                <span className="group-hover:underline underline-offset-2">{tContact('phone')}</span>
              </a>
              <a
                href={EMAIL_MAILTO_HREF}
                className="flex items-center gap-2 hover:text-brand-neon transition-colors group"
              >
                <Mail className="w-4 h-4 text-brand-neon shrink-0 group-hover:scale-110 transition-transform" />
                <span className="group-hover:underline underline-offset-2">{tContact('email')}</span>
              </a>
              <div className="pt-2">
                <a
                  href="https://wa.me/94770871018"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#25D366]/20 text-[#25D366] border border-[#25D366]/40 px-3 py-1.5 rounded-xl font-black hover:bg-[#25D366] hover:text-black transition-all"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5" />
                  <span>{tFooter('whatsapp247')}</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>
            © {new Date().getFullYear()} ShiftLK Spares. {tCommon('allRightsReserved')}
          </div>
          <div className="flex items-center gap-4">
            <Link href="/track-order" className="hover:text-white transition-colors">
              {tNav('trackOrder')}
            </Link>
            <span>•</span>
            <Link href="/delivery" className="hover:text-white transition-colors">
              {tFooter('deliveryRates')}
            </Link>
            <span>•</span>
            <Link href="/returns" className="hover:text-white transition-colors">
              {tFooter('warrantyTerms')}
            </Link>
            <span>•</span>
            <Link href="/contact" className="hover:text-white transition-colors">
              {tFooter('locationShort')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
