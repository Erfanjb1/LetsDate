export interface HeadlinePreset {
  id: string;
  label: string;
  emoji: string;
  template: string;
}

export const HEADLINE_PRESETS: HeadlinePreset[] = [
  {
    id: 'date',
    label: 'قرار عاشقانه',
    emoji: '💌',
    template: 'افتخار یک قرار عاشقانه رو به من می‌دی، {partner} جان؟',
  },
  {
    id: 'valentine',
    label: 'ولنتاین',
    emoji: '🌹',
    template: 'ولنتاین امسال رو با من می‌گذری، {partner} جان؟',
  },
  {
    id: 'anniversary',
    label: 'سالگرد',
    emoji: '🥂',
    template: 'دوست داری سالگردمون رو با یه قرار خاص جشن بگیریم، {partner}؟',
  },
  {
    id: 'birthday',
    label: 'تولد',
    emoji: '🎂',
    template: 'تولدت رو با یه سورپرایز خاص جشن بگیریم، {partner} جان؟',
  },
  {
    id: 'first-date',
    label: 'قرار اول',
    emoji: '✨',
    template: 'یه سؤال مهم دارم... {partner} جان، با من قرار می‌ذاری؟',
  },
];
