export interface VisualEffectOption {
  id: string;
  labelFa: string;
  emoji: string;
}

export const VISUAL_EFFECTS: VisualEffectOption[] = [
  { id: 'auto', labelFa: 'پیش‌فرض تم', emoji: '✨' },
  { id: 'hearts', labelFa: 'قلب‌های نورانی', emoji: '💖' },
  { id: 'petals', labelFa: 'باران گلبرگ', emoji: '🌸' },
  { id: 'fireworks', labelFa: 'آتش‌بازی', emoji: '🎆' },
  { id: 'stars', labelFa: 'ستاره‌های طلایی', emoji: '⭐' },
  { id: 'bubbles', labelFa: 'حباب‌ها', emoji: '🫧' },
  { id: 'none', labelFa: 'بدون افکت', emoji: '🚫' },
];
