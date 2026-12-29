import type {
  Gender,
  InvitationConfig,
  PostYesQuestion,
  PresetQuestionDTO,
  TemplateLanguage,
} from '../types/domain';

export interface SeedPresetQuestion {
  category: string;
  language: TemplateLanguage;
  emoji: string;
  title: string;
  subtitle: string;
  type: 'single' | 'multiple' | 'text';
  options: Array<{ id: string; label: string; emoji: string }>;
}

export const INITIAL_PRESET_QUESTIONS: SeedPresetQuestion[] = [
  // Persian Presets
  {
    category: 'مکان قرار',
    language: 'fa',
    emoji: '📍',
    title: 'اولین قرارمون کجا باشه بیشتر بهت خوش می‌گذره؟',
    subtitle: 'هر کدوم رو انتخاب کنی من از الان رزروش می‌کنم ✨',
    type: 'single',
    options: [
      { id: 'opt-cafe', label: 'کافه دنج با قهوه تخصصی و نور ملایم', emoji: '☕' },
      { id: 'opt-dinner', label: 'رستوران ایتالیایی و شام با شمع', emoji: '🍝' },
      { id: 'opt-walk', label: 'پیاده‌روی شبانه و بستنی در هوای آزاد', emoji: '🌙' },
      { id: 'opt-nature', label: 'پیک‌نیک و گپ‌وگفت در پارک و طبیعت', emoji: '🌿' },
      { id: 'opt-cinema', label: 'سینما، فیلم خوب و پاپ‌کورن داغ', emoji: '🎬' },
    ],
  },
  {
    category: 'زمان قرار',
    language: 'fa',
    emoji: '🕰️',
    title: 'چه ساعتی و چه موقع از روز برات رویایی‌تره؟',
    subtitle: 'می‌خوام بهترین تایم که کاملاً راحتی رو ست کنیم',
    type: 'single',
    options: [
      { id: 'opt-sunset', label: 'عصر طلایی، درست موقع غروب آفتاب', emoji: '🌇' },
      { id: 'opt-night', label: 'شب آرام زیر نور چراغ‌های شهر', emoji: '🌃' },
      { id: 'opt-brunch', label: 'صبحانه و برانچ پرانرژی آخر هفته', emoji: '🥐' },
      { id: 'opt-anytime', label: 'هر ساعتی کنار تو باشه عالیه!', emoji: '💫' },
    ],
  },
  {
    category: 'خوراکی و نوشیدنی',
    language: 'fa',
    emoji: '🍰',
    title: 'طعم مورد علاقه‌ت برای شروع قرارمون چیه؟',
    subtitle: 'می‌تونی حتی چند مورد رو انتخاب کنی 😋',
    type: 'multiple',
    options: [
      { id: 'opt-latte', label: 'قهوه گرم و کیک شکلاتی خیس', emoji: '🍫' },
      { id: 'opt-matcha', label: 'ماچا لاته، چای یا دمنوش آرام‌بخش', emoji: '🍵' },
      { id: 'opt-pizza', label: 'پیتزا تنوری یا پاستای مخصوص', emoji: '🍕' },
      { id: 'opt-gelato', label: 'وافل داغ و بستنی جلاتو', emoji: '🍨' },
    ],
  },
  {
    category: 'حال‌وهوا و موزیک',
    language: 'fa',
    emoji: '🎵',
    title: 'پلی‌لیست مسیرمون چه سبکی باشه؟',
    subtitle: 'آهنگ‌هایی که حال دلت رو خوب می‌کنن',
    type: 'single',
    options: [
      { id: 'opt-romantic', label: 'پاپ عاشقانه و آرام ایرانی و خارجی', emoji: '🎶' },
      { id: 'opt-jazz', label: 'موزیک بی‌کلام، لوفای و جَز کافه‌ای', emoji: '🎷' },
      { id: 'opt-yours', label: 'پلی‌لیست مخفی خودت رو پخش کنیم!', emoji: '🎧' },
      { id: 'opt-roadtrip', label: 'آهنگ‌های شاد و پرانرژی جاده‌ای', emoji: '🚗' },
    ],
  },
  {
    category: 'سورپرایز کوچک',
    language: 'fa',
    emoji: '🎁',
    title: 'اگه بخوام اول قرار یه یادگاری کوچیک برات بیارم، کدوم رو بیشتر دوست داری؟',
    subtitle: 'قول می‌دم لو ندم، فقط یه راهنمایی کوچولو 😉',
    type: 'single',
    options: [
      { id: 'opt-flower', label: 'یک دسته گل تازه و خوش‌عطر', emoji: '💐' },
      { id: 'opt-choc', label: 'شکلات دست‌ساز خاص', emoji: '🍬' },
      { id: 'opt-book', label: 'یک کتاب قشنگ با امضای یادگاری', emoji: '📖' },
      { id: 'opt-mystery', label: 'کاملاً سورپرایز بمونه تا همون روز!', emoji: '✨' },
    ],
  },
  {
    category: 'استایل قرار',
    language: 'fa',
    emoji: '👗',
    title: 'استایل و تم لباس قرارمون چطور باشه؟',
    subtitle: 'که عکس‌های دوتایی‌مون فوق‌العاده بشن 📸',
    type: 'single',
    options: [
      { id: 'opt-smart', label: 'اسمارت کژوال شیک و مینیمال', emoji: '✨' },
      { id: 'opt-comfy', label: 'راحت و اسپرت صمیمی', emoji: '👟' },
      { id: 'opt-match', label: 'رنگ لباسمون رو با هم ست کنیم!', emoji: '🎨' },
      { id: 'opt-free', label: 'هر چی دلمون خواست آزادانه', emoji: '🌸' },
    ],
  },
  {
    category: 'پیام اختصاصی',
    language: 'fa',
    emoji: '💌',
    title: 'یه جمله کوتاه یا چیزی که دوست داری بدنم برام بنویس:',
    subtitle: 'مثلاً روزی که برات بهتره یا هر حس قشنگی که الان داری ❤️',
    type: 'text',
    options: [],
  },

  // English Presets (Matching For_Nasims_Eyes_Only style)
  {
    category: 'Date Venue',
    language: 'en',
    emoji: '📍',
    title: 'Where should our magical evening begin?',
    subtitle: 'Pick your favorite vibe and leave the rest to me ✨',
    type: 'single',
    options: [
      { id: 'en-cafe', label: 'Cozy Specialty Café & Warm Pastries', emoji: '☕' },
      { id: 'en-dinner', label: 'Candlelit Italian Dinner', emoji: '🍝' },
      { id: 'en-stroll', label: 'Evening Stroll & Artisanal Gelato', emoji: '🌙' },
      { id: 'en-garden', label: 'Botanical Garden Walk & Picnic', emoji: '🌿' },
    ],
  },
  {
    category: 'Best Timing',
    language: 'en',
    emoji: '🕰️',
    title: 'When works best for our rendezvous?',
    subtitle: 'Every moment counts when it is with you',
    type: 'single',
    options: [
      { id: 'en-sunset', label: 'Golden Hour right before Sunset', emoji: '🌇' },
      { id: 'en-evening', label: 'Starry Evening under City Lights', emoji: '🌃' },
      { id: 'en-weekend', label: 'Sunny Weekend Brunch', emoji: '🥐' },
      { id: 'en-any', label: 'Anytime together sounds wonderful!', emoji: '💖' },
    ],
  },
  {
    category: 'Favorite Treat',
    language: 'en',
    emoji: '🍰',
    title: 'What sweet treat or drink brings a smile to your face?',
    subtitle: 'Select one or more favorites!',
    type: 'multiple',
    options: [
      { id: 'en-coffee', label: 'Signature Latte & Chocolate Cake', emoji: '🍫' },
      { id: 'en-matcha', label: 'Iced Matcha or Herbal Tea', emoji: '🍵' },
      { id: 'en-berries', label: 'Strawberry Tart & Croissants', emoji: '🍓' },
      { id: 'en-icecream', label: 'Warm Waffle & Vanilla Gelato', emoji: '🍨' },
    ],
  },
  {
    category: 'Little Surprise',
    language: 'en',
    emoji: '🌹',
    title: 'Pick a little token for when I first see you:',
    subtitle: 'Just a small spoiler 😉',
    type: 'single',
    options: [
      { id: 'en-flowers', label: 'Fresh Bouquet of Flowers', emoji: '💐' },
      { id: 'en-truffles', label: 'Artisanal Chocolate Box', emoji: '🍬' },
      { id: 'en-note', label: 'Handwritten Letter', emoji: '💌' },
      { id: 'en-surprise', label: 'Surprise me completely!', emoji: '✨' },
    ],
  },
  {
    category: 'Sweet Note',
    language: 'en',
    emoji: '💭',
    title: 'Any special day, song, or sweet thought you want to share?',
    subtitle: 'Write anything on your mind 💕',
    type: 'text',
    options: [],
  },
];

export function getGenderEmoji(gender: Gender): string {
  if (gender === 'male') return '🙋‍♂️';
  if (gender === 'female') return '🙋‍♀️';
  return '✨';
}

export function getPartnerDefaultEmoji(senderGender: Gender): string {
  if (senderGender === 'male') return '🌸';
  if (senderGender === 'female') return '🎩';
  return '💖';
}

export function createDefaultInvitationConfig(
  language: TemplateLanguage = 'fa',
  senderGender: Gender = 'male',
  senderName = '',
  partnerName = ''
): InvitationConfig {
  const sName = senderName || (language === 'fa' ? 'عرفان' : 'Erfan');
  const pName = partnerName || (language === 'fa' ? 'نسیم' : 'Nasim');

  if (language === 'en') {
    return {
      language: 'en',
      senderGender,
      senderName: sName,
      partnerName: pName,
      senderPhotoBase64: null,
      partnerPhotoBase64: null,
      noPhotoFallback: 'monogram',
      themeId: 'nasim-classic',
      mechanic: 'classic-grow',
      badgeText: 'A Special Question',
      headline: `Will you go on a date with me, {partner}?`,
      description:
        'There is something truly captivating about your presence that words can barely capture. I would be genuinely delighted to spend an evening together—to see the warmth in your eyes up close, hear the authentic melody of your laughter in person, and share a meaningful conversation where time simply drifts away.',
      perks: [
        '✨ Seeing your lovely smile',
        '💫 Hearing your laugh in person',
        '⏳ Conversations that make time stop',
      ],
      yesButtonText: "Yes, I'd love to!",
      noButtonText: 'No 🙈',
      celebrationTitle: 'A Wonderful Evening Awaits!',
      celebrationMessage: `You’ve truly made my day, {partner}! I’m genuinely looking forward to getting to know you better, sharing plenty of smiles, and creating a delightful memory together. 💕`,
      passCodeLabel: 'PASS NO. 001-SERENDIPITY',
      questions: [
        {
          id: 'q-default-venue-en',
          emoji: '📍',
          title: 'Where should our magical evening begin?',
          subtitle: 'Pick your favorite vibe and leave the rest to me ✨',
          type: 'single',
          required: true,
          options: [
            { id: 'en-cafe', label: 'Cozy Specialty Café & Pastries', emoji: '☕' },
            { id: 'en-dinner', label: 'Candlelit Italian Dinner', emoji: '🍝' },
            { id: 'en-stroll', label: 'Evening Stroll & Gelato', emoji: '🌙' },
            { id: 'en-garden', label: 'Botanical Park Walk', emoji: '🌿' },
          ],
        },
        {
          id: 'q-default-time-en',
          emoji: '🕰️',
          title: 'When works best for our rendezvous?',
          subtitle: 'Every moment counts when it is with you',
          type: 'single',
          required: true,
          options: [
            { id: 'en-sunset', label: 'Golden Hour Sunset', emoji: '🌇' },
            { id: 'en-evening', label: 'Starry City Evening', emoji: '🌃' },
            { id: 'en-weekend', label: 'Sunny Weekend Brunch', emoji: '🥐' },
          ],
        },
      ],
    };
  }

  return {
    language: 'fa',
    senderGender,
    senderName: sName,
    partnerName: pName,
    senderPhotoBase64: null,
    partnerPhotoBase64: null,
    noPhotoFallback: 'monogram',
    themeId: 'nasim-classic',
    mechanic: 'runaway-dodge',
    badgeText: 'یک سوال خیلی خاص',
    headline: `افتخار یک قرار عاشقانه رو به من می‌دی، {partner} جان؟`,
    description:
      'یه حس خیلی ناب و آرامش‌بخش توی حضور تو هست که کلمات به‌سختی می‌تونن توصیفش کنن. خیلی خوشحال می‌شم یک عصر قشنگ رو کنار هم بگذرونیم؛ لبخندت رو از نزدیک ببینم، صدای خنده‌هات رو بشنوم و آن‌قدر گپ بزنیم که گذر زمان از دستمون در بره.',
    perks: [
      '✨ دیدن لبخند قشنگت از نزدیک',
      '💫 شنیدن صدای خنده‌ت',
      '⏳ گپ‌وگفتی که زمان رو متوقف کنه',
    ],
    yesButtonText: 'بله، با کمال میل!',
    noButtonText: 'نه 🙈',
    celebrationTitle: 'یک خاطره فوق‌العاده در راهه!',
    celebrationMessage: `واقعاً روزم رو ساختی {partner} عزیزم! بی‌صبرانه منتظرم تا لحظه‌های قشنگ و پر از لبخند رو کنار هم تجربه کنیم. 💕`,
    passCodeLabel: 'کد اختصاصی: 001-LOVE',
    questions: [
      {
        id: 'q-default-venue-fa',
        emoji: '📍',
        title: 'اولین قرارمون کجا باشه بیشتر بهت خوش می‌گذره؟',
        subtitle: 'هر کدوم رو انتخاب کنی من از الان هماهنگش می‌کنم ✨',
        type: 'single',
        required: true,
        options: [
          { id: 'fa-cafe', label: 'کافه دنج با قهوه تخصصی و نور ملایم', emoji: '☕' },
          { id: 'fa-dinner', label: 'رستوران ایتالیایی و شام با شمع', emoji: '🍝' },
          { id: 'fa-walk', label: 'پیاده‌روی شبانه و بستنی در هوای آزاد', emoji: '🌙' },
          { id: 'fa-nature', label: 'پیک‌نیک و گپ‌وگفت در پارک و طبیعت', emoji: '🌿' },
        ],
      },
      {
        id: 'q-default-time-fa',
        emoji: '🕰️',
        title: 'چه ساعتی از روز برات رویایی‌تره؟',
        subtitle: 'بهترین زمان رو انتخاب کن',
        type: 'single',
        required: true,
        options: [
          { id: 'fa-sunset', label: 'عصر طلایی، درست موقع غروب', emoji: '🌇' },
          { id: 'fa-night', label: 'شب آرام زیر نور چراغ‌های شهر', emoji: '🌃' },
          { id: 'fa-brunch', label: 'صبحانه و برانچ آخر هفته', emoji: '🥐' },
        ],
      },
      {
        id: 'q-default-gift-fa',
        emoji: '🎁',
        title: 'اگه اول قرار یه یادگاری کوچیک برات بیارم، کدوم رو بیشتر دوست داری؟',
        subtitle: 'فقط یک راهنمایی کوچولو 😉',
        type: 'single',
        required: true,
        options: [
          { id: 'fa-flower', label: 'یک دسته گل تازه و خوش‌عطر', emoji: '💐' },
          { id: 'fa-choc', label: 'شکلات دست‌ساز خاص', emoji: '🍫' },
          { id: 'fa-surprise', label: 'بذار کاملاً سورپرایز بمونه!', emoji: '✨' },
        ],
      },
    ],
  };
}

export function presetToPostYesQuestion(preset: PresetQuestionDTO): PostYesQuestion {
  return {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    emoji: preset.emoji,
    title: preset.title,
    subtitle: preset.subtitle,
    type: preset.type,
    required: true,
    options: preset.options.map((o, idx) => ({
      id: `${o.id}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      label: o.label,
      emoji: o.emoji,
    })),
  };
}
