import { describe, it, expect } from 'vitest';
import { needsLocaleTranslation } from '../../src/utils/translate';

describe('needsLocaleTranslation', () => {
  it('returns true when Sinhala/Tamil description is empty or still pure English', () => {
    expect(needsLocaleTranslation('', 'Waterproof body sticker sheet for bikes', 'si')).toBe(true);
    expect(
      needsLocaleTranslation(
        'Waterproof body sticker sheet for bikes',
        'Waterproof body sticker sheet for bikes',
        'si'
      )
    ).toBe(true);
    expect(
      needsLocaleTranslation(
        'Waterproof body sticker sheet for bikes',
        'Waterproof body sticker sheet for bikes',
        'ta'
      )
    ).toBe(true);
  });

  it('returns true when glossary only translated 1-2 words and left full English sentences', () => {
    expect(
      needsLocaleTranslation(
        'Waterproof බොඩි ස්ටිකර් sheet with strong adhesive glue and long lasting glossy colors for every bike',
        'Waterproof body sticker sheet with strong adhesive glue and long lasting glossy colors for every bike',
        'si'
      )
    ).toBe(true);
  });

  it('returns false when description is properly translated into Sinhala or Tamil (even with bike model names)', () => {
    expect(
      needsLocaleTranslation(
        'ජලයට ඔරොත්තු දෙන උසස් තත්ත්වයේ බොඩි ස්ටිකර් කට්ටලය. Bajaj Pulsar 150 / Yamaha FZ V2 සඳහා සුදුසුයි.',
        'Waterproof high quality body sticker sheet. Fits Bajaj Pulsar 150 / Yamaha FZ V2.',
        'si'
      )
    ).toBe(false);

    expect(
      needsLocaleTranslation(
        'நீர் எதிர்ப்பு உயர்தர பாடி ஸ்டிக்கர் கிட். Bajaj Pulsar 150 மற்றும் Yamaha FZ V2 பைக்குகளுக்கு ஏற்றது.',
        'Waterproof high quality body sticker sheet. Fits Bajaj Pulsar 150 and Yamaha FZ V2.',
        'ta'
      )
    ).toBe(false);
  });
});
