import type {
  InvitationConfig,
  PhotoLayoutConfig,
  PhotoLayoutItem,
} from '../types/domain';

export interface PhotoLayoutPreset {
  id: string;
  titleFa: string;
  descriptionFa: string;
  emoji: string;
}

export const PHOTO_LAYOUT_PRESETS: PhotoLayoutPreset[] = [
  {
    id: 'classic',
    titleFa: 'کلاسیک',
    descriptionFa: 'قاب‌های مرتب کنار هم',
    emoji: '🖼️',
  },
  {
    id: 'polaroid',
    titleFa: 'پلاروید',
    descriptionFa: 'عکس‌های کج و خاطره‌انگیز',
    emoji: '📸',
  },
  {
    id: 'circles',
    titleFa: 'دایره‌ای',
    descriptionFa: 'قاب‌های گرد و شیک',
    emoji: '⚪',
  },
  {
    id: 'hero',
    titleFa: 'قاب بزرگ',
    descriptionFa: 'یک عکس اصلی و بقیه کوچک',
    emoji: '🌟',
  },
  {
    id: 'collage',
    titleFa: 'کلاژ',
    descriptionFa: 'چیدمان پراکنده و هنری',
    emoji: '🎨',
  },
  {
    id: 'hearts',
    titleFa: 'قلبی',
    descriptionFa: 'قاب‌های قلب‌شکل و عاشقانه',
    emoji: '💖',
  },
];

type Slot = Omit<PhotoLayoutItem, 'z'>;

const SLOTS: Record<string, Slot[]> = {
  classic: [
    { x: 30, y: 42, w: 36, rot: -2 },
    { x: 70, y: 42, w: 36, rot: 2 },
    { x: 20, y: 80, w: 19, rot: 0 },
    { x: 40, y: 82, w: 19, rot: 0 },
    { x: 60, y: 82, w: 19, rot: 0 },
    { x: 80, y: 80, w: 19, rot: 0 },
    { x: 50, y: 18, w: 16, rot: 0 },
    { x: 50, y: 56, w: 16, rot: 0 },
  ],
  polaroid: [
    { x: 30, y: 33, w: 35, rot: -7 },
    { x: 71, y: 35, w: 35, rot: 6 },
    { x: 18, y: 74, w: 22, rot: 5 },
    { x: 49, y: 78, w: 24, rot: -4 },
    { x: 82, y: 74, w: 22, rot: 8 },
    { x: 12, y: 20, w: 18, rot: 10 },
    { x: 88, y: 18, w: 18, rot: -9 },
    { x: 50, y: 16, w: 20, rot: 3 },
  ],
  circles: [
    { x: 29, y: 38, w: 30, rot: 0 },
    { x: 71, y: 38, w: 30, rot: 0 },
    { x: 20, y: 80, w: 19, rot: 0 },
    { x: 50, y: 82, w: 19, rot: 0 },
    { x: 80, y: 80, w: 19, rot: 0 },
    { x: 36, y: 15, w: 16, rot: 0 },
    { x: 64, y: 15, w: 16, rot: 0 },
    { x: 50, y: 48, w: 24, rot: 0 },
  ],
  hero: [
    { x: 50, y: 40, w: 58, rot: -1 },
    { x: 18, y: 78, w: 24, rot: -5 },
    { x: 82, y: 78, w: 24, rot: 5 },
    { x: 15, y: 20, w: 18, rot: 6 },
    { x: 85, y: 21, w: 18, rot: -6 },
    { x: 36, y: 12, w: 15, rot: 2 },
    { x: 64, y: 12, w: 15, rot: -2 },
    { x: 50, y: 88, w: 17, rot: 0 },
  ],
  collage: [
    { x: 27, y: 32, w: 36, rot: -6 },
    { x: 72, y: 30, w: 33, rot: 5 },
    { x: 22, y: 76, w: 28, rot: 4 },
    { x: 56, y: 78, w: 26, rot: -5 },
    { x: 84, y: 60, w: 22, rot: 8 },
    { x: 48, y: 53, w: 22, rot: -3 },
    { x: 11, y: 52, w: 17, rot: -8 },
    { x: 88, y: 14, w: 17, rot: 6 },
  ],
  hearts: [
    { x: 34, y: 38, w: 40, rot: -5 },
    { x: 67, y: 40, w: 38, rot: 5 },
    { x: 22, y: 78, w: 24, rot: 3 },
    { x: 50, y: 82, w: 25, rot: -3 },
    { x: 78, y: 78, w: 24, rot: 4 },
    { x: 50, y: 16, w: 18, rot: 0 },
    { x: 16, y: 24, w: 16, rot: -7 },
    { x: 84, y: 24, w: 16, rot: 7 },
  ],
};

export function isAllowedPhotoPreset(presetId: string | null | undefined): boolean {
  return Boolean(presetId && SLOTS[presetId]);
}

export function buildLayoutItems(
  presetId: string,
  photoIds: string[]
): Record<string, PhotoLayoutItem> {
  const slots = SLOTS[presetId] || SLOTS.classic;
  const result: Record<string, PhotoLayoutItem> = {};
  photoIds.forEach((id, index) => {
    const slot = slots[index % slots.length];
    result[id] = { ...slot, z: index + 1 };
  });
  return result;
}

export interface ConfigPhoto {
  id: string;
  src: string;
  label: string;
}

export function getConfigPhotos(config: InvitationConfig): ConfigPhoto[] {
  const photos: ConfigPhoto[] = [];
  if (config.senderPhotoBase64) {
    photos.push({ id: 'sender', src: config.senderPhotoBase64, label: 'عکس شما' });
  }
  if (config.partnerPhotoBase64) {
    photos.push({ id: 'partner', src: config.partnerPhotoBase64, label: 'عکس طرف مقابل' });
  }
  (config.galleryPhotos || []).forEach((src, index) => {
    if (src) photos.push({ id: `gallery-${index}`, src, label: `عکس ${index + 1} آلبوم` });
  });
  return photos;
}

export function getTopPhotoIds(config: InvitationConfig): string[] {
  const allIds = getConfigPhotos(config).map((p) => p.id);
  if (Array.isArray(config.topPhotoIds)) {
    return config.topPhotoIds.filter((id) => allIds.includes(id));
  }
  if (config.photoLayout?.items) {
    const ids = Object.keys(config.photoLayout.items).filter((id) => allIds.includes(id));
    if (ids.length > 0) return ids;
  }
  return allIds.filter((id) => id === 'sender' || id === 'partner');
}

export function getAlbumPhotoIds(config: InvitationConfig): string[] {
  const allIds = getConfigPhotos(config).map((p) => p.id);
  if (Array.isArray(config.albumPhotoIds)) {
    return config.albumPhotoIds.filter((id) => allIds.includes(id));
  }
  return allIds.filter((id) => id.startsWith('gallery-'));
}

export function syncPhotoLayout(
  current: PhotoLayoutConfig | null | undefined,
  photoIds: string[],
  fallbackPreset = 'classic'
): PhotoLayoutConfig | null {
  if (photoIds.length === 0) return null;
  const preset = isAllowedPhotoPreset(current?.preset) ? current!.preset : fallbackPreset;
  const base = buildLayoutItems(preset, photoIds);
  const items: Record<string, PhotoLayoutItem> = {};
  for (const id of photoIds) {
    const existing = current?.items?.[id];
    const numeric =
      existing &&
      [existing.x, existing.y, existing.w, existing.rot, existing.z].every(
        (value) => typeof value === 'number' && Number.isFinite(value)
      );
    items[id] = numeric ? existing! : base[id];
  }
  return { preset, items };
}
