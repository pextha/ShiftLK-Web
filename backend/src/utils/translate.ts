const MAX_TRANSLATE_LENGTH = 2500;
const TRANSLATE_TIMEOUT_MS = 4500;

const SINHALA_SCRIPT_RE = /[\u0D80-\u0DFF]/;
const TAMIL_SCRIPT_RE = /[\u0B80-\u0BFF]/;
const ENGLISH_WORD_RE = /[a-zA-Z]{3,}/;

/**
 * Checks whether a stored Sinhala/Tamil translation field is still untranslated English
 * (e.g. saved before production `/api/v1/admin/translate` existed).
 */
export function needsLocaleTranslation(
  localizedText: string | null | undefined,
  englishText: string | null | undefined,
  locale: 'si' | 'ta'
): boolean {
  const en = (englishText || '').trim();
  if (!en || !ENGLISH_WORD_RE.test(en)) return false;

  const loc = (localizedText || '').trim();
  if (!loc) return true;

  // Identical to English
  if (loc.toLowerCase() === en.toLowerCase()) {
    return true;
  }

  const targetScriptRe = locale === 'si' ? SINHALA_SCRIPT_RE : TAMIL_SCRIPT_RE;
  if (!targetScriptRe.test(loc)) {
    return true;
  }

  // Catch half-translated glossary outputs where most words are still English sentences
  // (ignore parenthesized brand/model labels and short codes like FZ, V2, OEM, LED, ABS)
  const stripped = loc
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b[A-Za-z0-9/-]*\d+[A-Za-z0-9/-]*\b/g, ' ')
    .replace(/\b(OEM|LED|ABS|CDI|SLK|BOC|PVC|UV|HD|CNC|PRO|MAX|PLUS)\b/gi, ' ');

  const remainingEnglishWords = stripped.match(/[a-zA-Z]{4,}/g) || [];
  if (remainingEnglishWords.length >= 4) {
    const latinChars = remainingEnglishWords.join('').length;
    const targetScriptMatches =
      loc.match(locale === 'si' ? /[\u0D80-\u0DFF]/g : /[\u0B80-\u0BFF]/g) || [];
    if (latinChars > targetScriptMatches.length) {
      return true;
    }
  }

  return false;
}

/**
 * Translates English text to Sinhala (`si`) or Tamil (`ta`), preserving line breaks.
 * Returns `null` on network/timeout failure so callers can gracefully fall back.
 */
export async function translateTextToLocale(
  rawText: string,
  targetLang: 'si' | 'ta'
): Promise<string | null> {
  const text = rawText.trim().slice(0, MAX_TRANSLATE_LENGTH);
  if (!text) return '';

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${targetLang}&dt=t&q=${encodeURIComponent(
      text
    )}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TRANSLATE_TIMEOUT_MS);

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0',
      },
    });
    clearTimeout(timeout);

    if (!res.ok) return null;
    const data = (await res.json()) as unknown;
    if (Array.isArray(data) && Array.isArray(data[0])) {
      const translated = (data[0] as Array<Array<string | null>>)
        .map((segment) => segment?.[0] || '')
        .join('')
        .trim();
      return translated || null;
    }
    return null;
  } catch {
    return null;
  }
}

export async function translateTextEnToSiTa(
  text: string
): Promise<{ si: string | null; ta: string | null }> {
  const trimmed = text.trim().slice(0, MAX_TRANSLATE_LENGTH);
  if (!trimmed) return { si: '', ta: '' };

  const [si, ta] = await Promise.all([
    translateTextToLocale(trimmed, 'si'),
    translateTextToLocale(trimmed, 'ta'),
  ]);

  return { si, ta };
}
