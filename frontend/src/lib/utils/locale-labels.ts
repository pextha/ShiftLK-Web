import { AppLocale } from '@/lib/db/schema.types';

const DISTRICT_NAMES: Record<string, { si: string; ta: string }> = {
  colombo: { si: 'කොළඹ', ta: 'கொழும்பு' },
  gampaha: { si: 'ගම්පහ', ta: 'கம்பஹா' },
  kalutara: { si: 'කළුතර', ta: 'களுத்துறை' },
  kandy: { si: 'මහනුවර', ta: 'கண்டி' },
  matale: { si: 'මාතලේ', ta: 'மாத்தளை' },
  'nuwara eliya': { si: 'නුවරඑළිය', ta: 'நுவரெலியா' },
  galle: { si: 'ගාල්ල', ta: 'காலி' },
  matara: { si: 'මාතර', ta: 'மாத்தறை' },
  hambantota: { si: 'හම්බන්තොට', ta: 'ஹம்பாந்தோட்டை' },
  jaffna: { si: 'යාපනය', ta: 'யாழ்ப்பாணம்' },
  kilinochchi: { si: 'කිලිනොච්චිය', ta: 'கிளிநொச்சி' },
  mannar: { si: 'මන්නාරම', ta: 'மன்னார்' },
  vavuniya: { si: 'වවුනියාව', ta: 'வவுனியா' },
  mullaitivu: { si: 'මුලතිව්', ta: 'முல்லைத்தீவு' },
  batticaloa: { si: 'මඩකලපුව', ta: 'மட்டக்களப்பு' },
  ampara: { si: 'අම්පාර', ta: 'அம்பாறை' },
  trincomalee: { si: 'ත්‍රිකුණාමලය', ta: 'திருகோணமலை' },
  kurunegala: { si: 'කුරුණෑගල', ta: 'குருநாகல்' },
  puttalam: { si: 'පුත්තලම', ta: 'புத்தளம்' },
  anuradhapura: { si: 'අනුරාධපුරය', ta: 'அனுராதபுரம்' },
  polonnaruwa: { si: 'පොළොන්නරුව', ta: 'பொலன்னறுவை' },
  badulla: { si: 'බදුල්ල', ta: 'பதுளை' },
  monaragala: { si: 'මොණරාගල', ta: 'மொனராகலை' },
  ratnapura: { si: 'රත්නපුර', ta: 'இரத்தினபுரி' },
  kegalle: { si: 'කෑගල්ල', ta: 'கேகாலை' },
};

const PROVINCE_NAMES: Record<string, { en: string; si: string; ta: string }> = {
  western: { en: 'Western Province', si: 'බස්නාහිර පළාත', ta: 'மேல் மாகாணம்' },
  central: { en: 'Central Province', si: 'මධ්‍යම පළාත', ta: 'மத்திய மாகாணம்' },
  southern: { en: 'Southern Province', si: 'දකුණු පළාත', ta: 'தென் மாகாணம்' },
  northern: { en: 'Northern Province', si: 'උතුරු පළාත', ta: 'வட மாகாணம்' },
  eastern: { en: 'Eastern Province', si: 'නැගෙනහිර පළාත', ta: 'கிழக்கு மாகாணம்' },
  'north western': { en: 'North Western Province', si: 'වයඹ පළාත', ta: 'வடமேல் மாகாணம்' },
  'north central': { en: 'North Central Province', si: 'උතුරු මැද පළාත', ta: 'வடமத்திய மாகாணம்' },
  uva: { en: 'Uva Province', si: 'ඌව පළාත', ta: 'ஊவா மாகாணம்' },
  sabaragamuwa: { en: 'Sabaragamuwa Province', si: 'සබරගමුව පළාත', ta: 'சபரகமுவ மாகாணம்' },
};

export function localizeDistrict(district: string, locale: AppLocale): string {
  if (!district || locale === 'en') return district;
  const match = DISTRICT_NAMES[district.trim().toLowerCase()];
  return match ? match[locale] : district;
}

export function localizeProvince(province: string, locale: AppLocale): string {
  if (!province) return province;
  const cleaned = province.trim().toLowerCase().replace(/\s+province$/, '');
  const match = PROVINCE_NAMES[cleaned];
  if (match) return match[locale];
  return locale === 'en' ? `${province} Province` : province;
}

export function localizeEstimatedDays(estimated: string, locale: AppLocale): string {
  if (!estimated || locale === 'en') return estimated;
  const rangeMatch = estimated.match(/(\d+\s*[-–]\s*\d+|\d+)/);
  const range = rangeMatch ? rangeMatch[1] : estimated;
  if (locale === 'si') {
    return /working/i.test(estimated) ? `වැඩ කරන දින ${range}` : `දින ${range}`;
  }
  if (locale === 'ta') {
    return /working/i.test(estimated) ? `${range} வேலை நாட்கள்` : `${range} நாட்கள்`;
  }
  return estimated;
}
