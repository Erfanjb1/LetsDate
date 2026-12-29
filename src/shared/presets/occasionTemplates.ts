import type {
  ButtonMechanicType,
  InvitationConfig,
  PostYesQuestion,
  TemplateLanguage,
} from '../types/domain';
import { createDefaultInvitationConfig } from './defaultPresets';

export interface OccasionTemplate {
  id: string;
  titleFa: string;
  subtitleFa: string;
  emoji: string;
  themeId: string;
  mechanic: ButtonMechanicType;
}

export const OCCASION_TEMPLATES: OccasionTemplate[] = [
  {
    id: 'romantic',
    titleFa: 'قرار عاشقانه',
    subtitleFa: 'دعوت کلاسیک و دلبرانه',
    emoji: '💌',
    themeId: 'nasim-classic',
    mechanic: 'runaway-dodge',
  },
  {
    id: 'valentine',
    titleFa: 'ولنتاین',
    subtitleFa: 'یه سورپرایز برای روز عشق',
    emoji: '🌹',
    themeId: 'velvet-burgundy',
    mechanic: 'magic-flip-clones',
  },
  {
    id: 'proposal',
    titleFa: 'خواستگاری',
    subtitleFa: 'برای یک سؤال خیلی مهم',
    emoji: '💍',
    themeId: 'royal-champagne',
    mechanic: 'broken-hinge-parachute',
  },
  {
    id: 'anniversary',
    titleFa: 'سالگرد',
    subtitleFa: 'جشن گرفتن یه عشق',
    emoji: '🥂',
    themeId: 'sunset-terracotta',
    mechanic: 'classic-grow',
  },
  {
    id: 'birthday',
    titleFa: 'تولد',
    subtitleFa: 'یه سورپرایز تولد',
    emoji: '🎂',
    themeId: 'sakura-blossom',
    mechanic: 'magic-flip-clones',
  },
];

interface TemplateTexts {
  badge: string;
  headline: string;
  description: string;
  perks: string[];
  yes: string;
  no: string;
  celebrationTitle: string;
  celebrationMessage: string;
  passCode: string;
  questions: PostYesQuestion[];
}

const q = (
  id: string,
  emoji: string,
  title: string,
  subtitle: string,
  options: Array<[string, string]>
): PostYesQuestion => ({
  id,
  emoji,
  title,
  subtitle,
  type: options.length > 0 ? 'single' : 'text',
  required: true,
  options: options.map(([optEmoji, label], idx) => ({
    id: `${id}-opt-${idx + 1}`,
    emoji: optEmoji,
    label,
  })),
});

function getTemplateTexts(id: string, lang: TemplateLanguage): TemplateTexts | null {
  const fa = lang === 'fa';

  if (id === 'valentine') {
    return fa
      ? {
          badge: 'یک هدیه برای ولنتاین',
          headline: '{partner} جان، ولنتاین امسال رو با من می‌گذری؟',
          description:
            'دلم می‌خواد این ولنتاین یه خاطره قشنگ و متفاوت برامون باشه؛ یه شب گرم، کلی خنده و لحظه‌هایی که فقط مال خودمون باشه.',
          perks: ['🌹 یه دسته گل قشنگ', '🍫 شکلات و قهوه گرم', '✨ یه شب به‌یادماندنی'],
          yes: 'بله، با کمال میل!',
          no: 'نه 🙈',
          celebrationTitle: 'ولنتاین امسال خاص شد!',
          celebrationMessage:
            'مرسی که قبول کردی {partner} عزیزم؛ منتظر یه شب قشنگ با تو هستم. 💕',
          passCode: 'VALENTINE-2026',
          questions: [
            q('valentine-venue', '📍', 'کدوم جا برای شب ولنتاینمون قشنگ‌تره؟', 'هر کدوم رو دوست داشتی انتخاب کن', [
              ['🕯️', 'شام کنار شمع و موسیقی آرام'],
              ['☕', 'کافه دنج و گپ طولانی'],
              ['🌃', 'قدم زدن زیر نور شهر'],
            ]),
            q('valentine-treat', '🍫', 'دسر مورد علاقه‌ت چیه؟', 'می‌تونی یکی رو انتخاب کنی', [
              ['🍰', 'کیک شکلاتی'],
              ['🍨', 'بستنی و وافل'],
              ['🍓', 'دسر توت‌فرنگی'],
            ]),
          ],
        }
      : {
          badge: 'A Little Valentine Treat',
          headline: 'Will you be my Valentine this year, {partner}?',
          description:
            'I would love to make this Valentine’s Day a warm, unforgettable memory for us — good food, lots of laughter, and a night that is just ours.',
          perks: ['🌹 A lovely bouquet', '🍫 Chocolate & warm coffee', '✨ A night to remember'],
          yes: "Yes, I'd love to!",
          no: 'No 🙈',
          celebrationTitle: 'This Valentine’s Is Special!',
          celebrationMessage:
            'Thank you for saying yes, dear {partner}. I can’t wait to spend a beautiful evening with you. 💕',
          passCode: 'VALENTINE-2026',
          questions: [
            q('valentine-venue', '📍', 'Where should we spend our Valentine’s evening?', 'Pick your favorite vibe', [
              ['🕯️', 'Candlelit dinner with soft music'],
              ['☕', 'A cozy café and long talks'],
              ['🌃', 'An evening walk under the city lights'],
            ]),
            q('valentine-treat', '🍫', 'What sweet treat would you love?', 'Pick one favorite', [
              ['🍰', 'Chocolate cake'],
              ['🍨', 'Ice cream & waffles'],
              ['🍓', 'Strawberry dessert'],
            ]),
          ],
        };
  }

  if (id === 'proposal') {
    return fa
      ? {
          badge: 'یک سؤال خیلی مهم',
          headline: '{partner} جان، دوست داری بقیه‌ی مسیر زندگیمون رو با هم بریم؟',
          description:
            'از روزی که اومدی زندگی‌ام قشنگ‌تر شده؛ دلم می‌خواد این لحظه‌ی خاص رو با تو شروع کنم و همیشه کنار هم باشیم.',
          perks: ['💍 یه روز خاص', '🤍 شروع یه زندگی مشترک', '✨ خاطره‌ای که فراموش نمی‌شه'],
          yes: 'بله، با تمام وجودم!',
          no: 'هنوز نه...',
          celebrationTitle: 'باورم نمی‌شه! 💍',
          celebrationMessage:
            'مرسی که جوابت «بله» بود {partner} عزیزم؛ این شروع قشنگ‌ترین فصل زندگی‌مونه. 💕',
          passCode: 'FOREVER-001',
          questions: [
            q('proposal-celebrate', '🥂', 'دوست داری این خبر قشنگ رو کجا جشن بگیریم؟', 'انتخاب کن', [
              ['🍽️', 'یه شام خانوادگی گرم'],
              ['🌿', 'یه قرار خصوصی و آرام'],
              ['🎉', 'یه مهمونی کوچیک با دوست‌های نزدیک'],
            ]),
            q('proposal-time', '🗓️', 'چه زمانی برات مناسب‌تره؟', 'بهترین زمان رو انتخاب کن', [
              ['🌇', 'همین آخر هفته'],
              ['🌙', 'یه شب آروم'],
              ['✨', 'زمانی که خودت راحتی'],
            ]),
          ],
        }
      : {
          badge: 'One Very Important Question',
          headline: 'Will you walk the rest of this journey with me, {partner}?',
          description:
            'Since the day you came into my life, everything has felt brighter. I would love to begin this beautiful chapter with you and always stay by your side.',
          perks: ['💍 A special moment', '🤍 A new chapter together', '✨ A memory for a lifetime'],
          yes: 'Yes, with all my heart!',
          no: 'Not yet...',
          celebrationTitle: 'I Can’t Believe It! 💍',
          celebrationMessage:
            'Thank you for saying yes, dear {partner}. This is the beginning of our most beautiful chapter. 💕',
          passCode: 'FOREVER-001',
          questions: [
            q('proposal-celebrate', '🥂', 'Where should we celebrate the good news?', 'Pick one', [
              ['🍽️', 'A warm family dinner'],
              ['🌿', 'An intimate private date'],
              ['🎉', 'A small party with close friends'],
            ]),
            q('proposal-time', '🗓️', 'When would suit you best?', 'Pick your favorite time', [
              ['🌇', 'This weekend'],
              ['🌙', 'A calm evening'],
              ['✨', 'Whenever you feel comfortable'],
            ]),
          ],
        };
  }

  if (id === 'anniversary') {
    return fa
      ? {
          badge: 'سالگرد ما',
          headline: '{partner} جان، سالگردمون رو با یه قرار خاص جشن بگیریم؟',
          description:
            'یه سال دیگه از قشنگ‌ترین روزهای زندگیم گذشت؛ بیا این سالگرد رو یه‌جور متفاوت کنار هم جشن بگیریم.',
          perks: ['🥂 شام دلخواه', '🌅 قدم زدن کنار هم', '🎁 یه سورپرایز کوچیک'],
          yes: 'آره، بریم جشن بگیریم!',
          no: 'نه 🙈',
          celebrationTitle: 'سالگرد قشنگمون مبارک!',
          celebrationMessage:
            'مرسی که کنارمی {partner} عزیزم؛ به امید کلی سالگرد قشنگ دیگه. 🥂',
          passCode: 'ANNIVERSARY-01',
          questions: [
            q('anniversary-plan', '🥂', 'دوست داری سالگردمون چطور بگذره؟', 'یکی رو انتخاب کن', [
              ['🍽️', 'شام رمانتیک در رستوران'],
              ['🏡', 'شب آروم خونه و فیلم'],
              ['🚗', 'یه سفر کوتاه آخر هفته'],
            ]),
            q('anniversary-time', '🕰️', 'چه ساعتی برات بهتره؟', 'زمان قرار رو انتخاب کن', [
              ['🌇', 'عصر و غروب'],
              ['🌙', 'شب'],
              ['☀️', 'ظهر و ناهار'],
            ]),
          ],
        }
      : {
          badge: 'Our Anniversary',
          headline: 'Shall we celebrate our anniversary with a special date, {partner}?',
          description:
            'Another beautiful year has passed. Let’s make this anniversary a little different and celebrate it together.',
          perks: ['🥂 A favorite dinner', '🌅 A walk together', '🎁 A little surprise'],
          yes: 'Yes, let’s celebrate!',
          no: 'No 🙈',
          celebrationTitle: 'Happy Anniversary to Us!',
          celebrationMessage:
            'Thank you for being by my side, dear {partner}. Here’s to many more beautiful anniversaries. 🥂',
          passCode: 'ANNIVERSARY-01',
          questions: [
            q('anniversary-plan', '🥂', 'How would you like to celebrate?', 'Pick one', [
              ['🍽️', 'A romantic dinner at a restaurant'],
              ['🏡', 'A cozy movie night at home'],
              ['🚗', 'A short weekend getaway'],
            ]),
            q('anniversary-time', '🕰️', 'What time works best for you?', 'Pick a time', [
              ['🌇', 'Sunset'],
              ['🌙', 'Evening'],
              ['☀️', 'Lunch time'],
            ]),
          ],
        };
  }

  if (id === 'birthday') {
    return fa
      ? {
          badge: 'تولدت مبارک',
          headline: '{partner} جان، تولدت رو با یه سورپرایز خاص جشن بگیریم؟',
          description:
            'یه روز تولد دیگه رسید و من می‌خوام امسال یه خاطره‌ی متفاوت برات بسازم؛ یه روز پر از خنده و لحظه‌های قشنگ.',
          perks: ['🎂 کیک خوشمزه', '🎁 کادوی تولد', '🎈 یه روز پر از خنده'],
          yes: 'با کمال میل!',
          no: 'نه 🙈',
          celebrationTitle: 'تولدت مبارک! 🎂',
          celebrationMessage:
            'امیدوارم امسال پر از شادی و اتفاق‌های قشنگ باشه {partner} عزیزم. 🎉',
          passCode: 'BIRTHDAY-2026',
          questions: [
            q('birthday-plan', '🎈', 'دوست داری تولدت رو چطور جشن بگیریم؟', 'یکی رو انتخاب کن', [
              ['🏠', 'یه دورهمی دنج خونه'],
              ['🍽️', 'شام بیرون با دوست‌ها'],
              ['🎢', 'یه روز هیجان‌انگیز و متفاوت'],
            ]),
            q('birthday-gift', '🎁', 'چه کادویی بیشتر خوشحالت می‌کنه؟', 'راستش رو بگو!', [
              ['🧸', 'یه یادگاری خاص'],
              ['🛍️', 'یه خرید مورد علاقه‌ت'],
              ['✨', 'بذار سورپرایز بمونه!'],
            ]),
          ],
        }
      : {
          badge: 'Happy Birthday',
          headline: 'Shall we celebrate your birthday with a special surprise, {partner}?',
          description:
            'Another birthday is here and I’d love to make this one a little different — a day full of laughter and lovely moments.',
          perks: ['🎂 A delicious cake', '🎁 A birthday gift', '🎈 A day full of smiles'],
          yes: "I'd love to!",
          no: 'No 🙈',
          celebrationTitle: 'Happy Birthday! 🎂',
          celebrationMessage:
            'Wishing you a year full of joy and wonderful moments, dear {partner}. 🎉',
          passCode: 'BIRTHDAY-2026',
          questions: [
            q('birthday-plan', '🎈', 'How would you like to celebrate your birthday?', 'Pick one', [
              ['🏠', 'A cozy gathering at home'],
              ['🍽️', 'Dinner out with friends'],
              ['🎢', 'A fun and different day out'],
            ]),
            q('birthday-gift', '🎁', 'What kind of gift would make you happiest?', 'Tell me honestly!', [
              ['🧸', 'A special keepsake'],
              ['🛍️', 'Something you’ve been wanting'],
              ['✨', 'Leave it as a surprise!'],
            ]),
          ],
        };
  }

  return null;
}

export function applyOccasionTemplate(
  templateId: string,
  current: InvitationConfig
): InvitationConfig {
  const template = OCCASION_TEMPLATES.find((t) => t.id === templateId) || OCCASION_TEMPLATES[0];
  const base = createDefaultInvitationConfig(
    current.language,
    current.senderGender,
    current.senderName,
    current.partnerName
  );

  const extras = {
    senderPhotoBase64: current.senderPhotoBase64,
    partnerPhotoBase64: current.partnerPhotoBase64,
    galleryPhotos: current.galleryPhotos || [],
    musicUrl: current.musicUrl || null,
    musicBase64: current.musicBase64 || null,
    musicName: current.musicName || null,
    noPhotoFallback: current.noPhotoFallback,
  };

  const texts = getTemplateTexts(template.id, current.language);
  if (!texts) {
    return {
      ...base,
      ...extras,
      themeId: template.themeId,
      mechanic: template.mechanic,
      occasion: template.id,
    };
  }

  return {
    ...base,
    ...extras,
    themeId: template.themeId,
    mechanic: template.mechanic,
    badgeText: texts.badge,
    headline: texts.headline,
    description: texts.description,
    perks: texts.perks,
    yesButtonText: texts.yes,
    noButtonText: texts.no,
    celebrationTitle: texts.celebrationTitle,
    celebrationMessage: texts.celebrationMessage,
    passCodeLabel: texts.passCode,
    questions: texts.questions,
    occasion: template.id,
  };
}
