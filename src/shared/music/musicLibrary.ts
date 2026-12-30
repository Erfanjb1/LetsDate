export interface MusicPreset {
  id: string;
  titleFa: string;
  descriptionFa: string;
  mood: string;
  moodFa: string;
  emoji: string;
}

export const MUSIC_MOODS = [
  { id: 'all', label: 'همه' },
  { id: 'romantic', label: 'عاشقانه' },
  { id: 'calm', label: 'آرام' },
  { id: 'dreamy', label: 'رویایی' },
  { id: 'playful', label: 'شاد' },
  { id: 'lofi', label: 'لوفای' },
];

export const MUSIC_PRESETS: MusicPreset[] = [
  {
    id: 'romantic-piano',
    titleFa: 'پیانوی عاشقانه',
    descriptionFa: 'آرپژهای نرم و گرم برای شب‌های دونفره',
    mood: 'romantic',
    moodFa: 'عاشقانه',
    emoji: '🎹',
  },
  {
    id: 'romantic-guitar',
    titleFa: 'گیتار شبانه',
    descriptionFa: 'پلاک‌های ساده و دلنشین گیتار',
    mood: 'romantic',
    moodFa: 'عاشقانه',
    emoji: '🎸',
  },
  {
    id: 'music-box',
    titleFa: 'جعبه موسیقی',
    descriptionFa: 'نغمه‌های لطیف و خاطره‌انگیز',
    mood: 'dreamy',
    moodFa: 'رویایی',
    emoji: '🎼',
  },
  {
    id: 'dreamy-pad',
    titleFa: 'فضای رویایی',
    descriptionFa: 'پدهای گرم و کشیده برای حس آرامش',
    mood: 'calm',
    moodFa: 'آرام',
    emoji: '🌌',
  },
  {
    id: 'lofi-rain',
    titleFa: 'لوفای بارانی',
    descriptionFa: 'آکوردهای ملایم همراه با صدای باران',
    mood: 'lofi',
    moodFa: 'لوفای',
    emoji: '🌧️',
  },
  {
    id: 'playful-bells',
    titleFa: 'زنگ‌های شاد',
    descriptionFa: 'نغمه‌های روشن و بازیگوش',
    mood: 'playful',
    moodFa: 'شاد',
    emoji: '🔔',
  },
];

export const MUSIC_PRESET_IDS = MUSIC_PRESETS.map((p) => p.id);
