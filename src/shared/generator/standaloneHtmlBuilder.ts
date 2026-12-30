import type { InvitationConfig, ThemePalette } from '../types/domain';
import { getGenderEmoji, getPartnerDefaultEmoji } from '../presets/defaultPresets';
import { getThemeById } from '../themes/themeRegistry';
import { buildMechanicScript } from './mechanicStrategies';
import { IRANSANS_EMBEDDED_FONT_CSS } from '../fonts/iranSansEmbedded';
import { MUSIC_PRESET_IDS } from '../music/musicLibrary';
import {
  buildLayoutItems,
  getAlbumPhotoIds,
  getTopPhotoIds,
  isAllowedPhotoPreset,
} from '../presets/photoLayoutPresets';

function escapeHtml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function interpolateNames(
  template: string,
  senderName: string,
  partnerName: string,
  wrapHighlight = false
): string {
  const safeSender = escapeHtml(senderName);
  const safePartner = escapeHtml(partnerName);
  const partnerMarkup = wrapHighlight
    ? `<span class="name-highlight">${safePartner}</span>`
    : `<strong>${safePartner}</strong>`;
  const escaped = escapeHtml(template);
  return escaped
    .replace(/\{partner\}/gi, partnerMarkup)
    .replace(/\{sender\}/gi, safeSender);
}

export interface GenerateInvitationHtmlOptions {
  shareSlug?: string | null;
  editorMode?: boolean;
}

export function generateStandaloneInvitationHtml(
  config: InvitationConfig,
  customThemes?: ThemePalette[],
  options?: GenerateInvitationHtmlOptions
): string {
  const theme = getThemeById(config.themeId, customThemes);
  const isFa = config.language === 'fa';
  const dir = isFa ? 'rtl' : 'ltr';
  const alignment: 'center' | 'right' | 'left' =
    config.textAlign === 'right' || config.textAlign === 'left'
      ? config.textAlign
      : 'center';
  const allowedEffects = [
    'hearts',
    'petals',
    'stars',
    'bubbles',
    'fireworks',
    'none',
    'hearts-stars',
    'stars-gold',
    'embers',
  ];
  const effectStyle =
    config.visualEffect && allowedEffects.includes(config.visualEffect)
      ? config.visualEffect
      : theme.particleStyle;
  const senderName = config.senderName.trim() || (isFa ? 'من' : 'Me');
  const partnerName = config.partnerName.trim() || (isFa ? 'تو' : 'You');

  const senderEmoji = getGenderEmoji(config.senderGender);
  const partnerEmoji = getPartnerDefaultEmoji(config.senderGender);

  const hasSenderPhoto = Boolean(config.senderPhotoBase64);
  const hasPartnerPhoto = Boolean(config.partnerPhotoBase64);

  let avatarSectionHtml = '';
  if (hasSenderPhoto && hasPartnerPhoto) {
    avatarSectionHtml = `
      <div class="photos-container" aria-label="${escapeHtml(senderName)} & ${escapeHtml(partnerName)}">
        <div class="photo-frame-wrapper">
          <div class="photo-frame sender-frame">
            <img src="${config.senderPhotoBase64}" alt="${escapeHtml(senderName)}" />
          </div>
          <span class="photo-tag">${escapeHtml(senderName)} ${senderEmoji}</span>
        </div>
        <div class="heart-connector">
          <div class="beating-heart-badge" id="heartBadge" title="❤️">❤️</div>
        </div>
        <div class="photo-frame-wrapper">
          <div class="photo-frame partner-frame">
            <img src="${config.partnerPhotoBase64}" alt="${escapeHtml(partnerName)}" />
          </div>
          <span class="photo-tag">${escapeHtml(partnerName)} ${partnerEmoji}</span>
        </div>
      </div>
    `;
  } else if (hasSenderPhoto || hasPartnerPhoto) {
    const singlePhoto = hasSenderPhoto ? config.senderPhotoBase64 : config.partnerPhotoBase64;
    const singleLabel = hasSenderPhoto
      ? `${escapeHtml(senderName)} ${senderEmoji}`
      : `${escapeHtml(partnerName)} ${partnerEmoji}`;
    avatarSectionHtml = `
      <div class="photos-container single-photo-mode">
        <div class="photo-frame-wrapper">
          <div class="photo-frame sender-frame">
            <img src="${singlePhoto}" alt="${singleLabel}" />
          </div>
          <span class="photo-tag">${singleLabel}</span>
        </div>
        <div class="heart-connector" style="margin-top:-10px;">
          <div class="beating-heart-badge" id="heartBadge">❤️</div>
        </div>
      </div>
    `;
  } else if (config.noPhotoFallback === 'monogram') {
    const sInit = Array.from(senderName)[0] || '♥';
    const pInit = Array.from(partnerName)[0] || '✨';
    avatarSectionHtml = `
      <div class="photos-container monogram-mode">
        <div class="photo-frame-wrapper">
          <div class="monogram-circle sender-frame">
            <span class="monogram-letter">${escapeHtml(sInit)}</span>
            <span class="monogram-emoji">${senderEmoji}</span>
          </div>
          <span class="photo-tag">${escapeHtml(senderName)}</span>
        </div>
        <div class="heart-connector">
          <div class="beating-heart-badge" id="heartBadge">❤️</div>
        </div>
        <div class="photo-frame-wrapper">
          <div class="monogram-circle partner-frame">
            <span class="monogram-letter">${escapeHtml(pInit)}</span>
            <span class="monogram-emoji">${partnerEmoji}</span>
          </div>
          <span class="photo-tag">${escapeHtml(partnerName)}</span>
        </div>
      </div>
    `;
  } else {
    avatarSectionHtml = `
      <div class="photos-container minimal-mode" style="margin-bottom:20px;">
        <div class="beating-heart-badge" id="heartBadge" style="width:62px;height:62px;font-size:1.85rem;">💖</div>
      </div>
    `;
  }

  const perksHtml =
    config.showPerks === false
      ? ''
      : (config.perks || [])
          .filter((p) => p && p.trim().length > 0)
          .map((p) => `<div class="perk-item">${escapeHtml(p)}</div>`)
          .join('\n          ');

  const headlineHtml = interpolateNames(config.headline, senderName, partnerName, true);
  const descHtml = interpolateNames(config.description, senderName, partnerName, false);
  const celebTitleHtml = interpolateNames(config.celebrationTitle, senderName, partnerName, true);
  const celebMsgHtml = interpolateNames(config.celebrationMessage, senderName, partnerName, false);

  const mechanicJs = buildMechanicScript(config.mechanic, config.language);
  const serializedQuestions = JSON.stringify(config.questions || []);
  const shareSlug = options?.shareSlug || '';

  const galleryPhotos = (config.galleryPhotos || []).filter(Boolean).slice(0, 8);
  const safeClamp = (val: unknown, min: number, max: number, fallback: number) => {
    const n = Number(val);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };

  // All available photos (sender, partner, gallery) keyed by stable id.
  const layoutPhotos: Array<{ id: string; src: string; alt: string }> = [];
  if (hasSenderPhoto && config.senderPhotoBase64) {
    layoutPhotos.push({ id: 'sender', src: config.senderPhotoBase64, alt: senderName });
  }
  if (hasPartnerPhoto && config.partnerPhotoBase64) {
    layoutPhotos.push({ id: 'partner', src: config.partnerPhotoBase64, alt: partnerName });
  }
  galleryPhotos.forEach((src, idx) => {
    layoutPhotos.push({ id: `gallery-${idx}`, src, alt: isFa ? `عکس ${idx + 1}` : `Photo ${idx + 1}` });
  });
  const photoById = new Map(layoutPhotos.map((photo) => [photo.id, photo]));

  const topIds = getTopPhotoIds(config);
  const albumIds = getAlbumPhotoIds(config);
  const explicitTopSelection = Array.isArray(config.topPhotoIds) || Boolean(config.photoLayout?.items);
  const stagePreset = isAllowedPhotoPreset(config.photoLayout?.preset)
    ? (config.photoLayout!.preset as string)
    : 'classic';

  let customPhotoStageHtml = '';
  if (topIds.length > 0 && explicitTopSelection) {
    const baseItems = config.photoLayout?.items && Object.keys(config.photoLayout.items).length
      ? config.photoLayout.items
      : buildLayoutItems(stagePreset, topIds);
    const fallbackItems = buildLayoutItems(stagePreset, topIds);
    const stageItems = topIds
      .map((id, index) => {
        const photo = photoById.get(id);
        const item = baseItems[id] || fallbackItems[id];
        if (!photo || !item) return '';
        const x = safeClamp(item.x, 2, 98, 50);
        const y = safeClamp(item.y, 2, 98, 50);
        const w = safeClamp(item.w, 8, 85, 30);
        const rot = safeClamp(item.rot, -180, 180, 0);
        const z = safeClamp(item.z, 1, 99, index + 1);
        return `<div class="photo-stage-item" style="left:${x}%;top:${y}%;width:${w}%;z-index:${Math.round(
          z
        )};transform:translate(-50%,-50%) rotate(${rot}deg)"><img src="${escapeHtml(
          photo.src
        )}" alt="${escapeHtml(photo.alt)}" /></div>`;
      })
      .filter(Boolean);
    if (stageItems.length > 0) {
      customPhotoStageHtml = `
        <div class="photo-stage shape-${stagePreset}" aria-label="${isFa ? 'عکس‌های ما' : 'Our photos'}">
          ${stageItems.join('\n          ')}
        </div>
      `;
    }
  }

  const noPhotoFallbackHtml =
    config.noPhotoFallback === 'monogram'
      ? `
      <div class="photos-container monogram-mode">
        <div class="photo-frame-wrapper">
          <div class="monogram-circle sender-frame">
            <span class="monogram-letter">${escapeHtml(Array.from(senderName)[0] || '♥')}</span>
            <span class="monogram-emoji">${senderEmoji}</span>
          </div>
          <span class="photo-tag">${escapeHtml(senderName)}</span>
        </div>
        <div class="heart-connector">
          <div class="beating-heart-badge" id="heartBadge">❤️</div>
        </div>
        <div class="photo-frame-wrapper">
          <div class="monogram-circle partner-frame">
            <span class="monogram-letter">${escapeHtml(Array.from(partnerName)[0] || '✨')}</span>
            <span class="monogram-emoji">${partnerEmoji}</span>
          </div>
          <span class="photo-tag">${escapeHtml(partnerName)}</span>
        </div>
      </div>
    `
      : `
      <div class="photos-container minimal-mode" style="margin-bottom:20px;">
        <div class="beating-heart-badge" id="heartBadge" style="width:62px;height:62px;font-size:1.85rem;">💖</div>
      </div>
    `;

  const renderedAvatarSectionHtml = explicitTopSelection
    ? customPhotoStageHtml || noPhotoFallbackHtml
    : avatarSectionHtml;

  const albumPhotos = albumIds
    .map((id) => photoById.get(id))
    .filter((photo): photo is { id: string; src: string; alt: string } => Boolean(photo));
  const albumHtml = albumPhotos.length
    ? `
        <div class="photo-album" data-edit="album">
          <div class="photo-album-title">${isFa ? 'لحظه‌های قشنگ ما' : 'Our Little Moments'}</div>
          <div class="album-grid${stagePreset === 'hearts' ? ' heart-grid' : ''}">
            ${albumPhotos
              .map(
                (photo) =>
                  `<button type="button" class="album-thumb"><img src="${escapeHtml(photo.src)}" alt="${escapeHtml(photo.alt)}" loading="lazy" /></button>`
              )
              .join('\n            ')}
          </div>
        </div>
      `
    : '';

  const musicPreset =
    config.musicPreset && MUSIC_PRESET_IDS.includes(config.musicPreset) ? config.musicPreset : '';
  const musicSrc =
    config.musicBase64 && config.musicBase64.trim()
      ? config.musicBase64.trim()
      : config.musicUrl && config.musicUrl.trim()
      ? config.musicUrl.trim()
      : '';
  const musicHtml =
    musicSrc || musicPreset
      ? `${musicSrc ? `\n  <audio id="bgMusic" loop preload="auto" src="${escapeHtml(musicSrc)}"></audio>` : ''}
  <button id="musicToggle" class="music-toggle${musicPreset ? ' synth-mode' : ''}" type="button" aria-label="${isFa ? 'موسیقی پس‌زمینه' : 'Background music'}">🎵</button>`
      : '';

  const initialHint = isFa
    ? '(انتخاب با خودته... ولی یه راهنمایی: یکی از دکمه‌ها خیلی جذاب‌تره! 😉)'
    : '(Choose wisely... hint: one button is clearly superior! 😉)';

  return `<!DOCTYPE html>
<html lang="${config.language}" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>${escapeHtml(isFa ? `دعوت‌نامه اختصاصی برای ${partnerName} ✨` : `A Special Question for ${partnerName} ✨`)}</title>
  <style>
    ${IRANSANS_EMBEDDED_FONT_CSS}
    :root {
      --primary: ${theme.primary};
      --primary-hover: ${theme.primaryHover};
      --primary-gradient: ${theme.primaryGradient};
      --accent-secondary: ${theme.accentSecondary};
      --text-main: ${theme.textMain};
      --text-muted: ${theme.textMuted};
      --text-light: ${theme.textLight};
      --card-bg: ${theme.cardBg};
      --card-border: ${theme.cardBorder};
      --card-shadow: ${theme.cardShadow};
      --font-body: 'IRANSans', Tahoma, system-ui, sans-serif;
      --font-display: 'IRANSans', Tahoma, sans-serif;
      --radius-md: 20px;
      --radius-lg: 32px;
      --radius-full: 9999px;
      --surface-soft: ${theme.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.88)'};
      --surface-border: ${theme.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.08)'};
    }

    *, *::before, *::after {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      width: 100%;
      min-height: 100%;
      overflow-x: hidden;
      font-family: var(--font-body);
      color: var(--text-main);
      background: ${theme.bgBase};
    }

    body {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      min-height: 100dvh;
      padding: 24px 16px;
      position: relative;
      background: ${theme.bgGradient};
      background-attachment: fixed;
    }

    .ambient-glow {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 0;
      overflow: hidden;
    }

    .glow-blob {
      position: absolute;
      filter: blur(80px);
      border-radius: 50%;
      opacity: ${theme.isDark ? '0.42' : '0.65'};
      animation: floatAura 16s ease-in-out infinite alternate;
    }
    .glow-blob-1 { width: 360px; height: 360px; background: ${theme.blob1}; top: -90px; left: -70px; }
    .glow-blob-2 { width: 410px; height: 410px; background: ${theme.blob2}; bottom: -110px; right: -90px; animation-delay: -6s; }
    .glow-blob-3 { width: 290px; height: 290px; background: ${theme.blob3}; top: 42%; left: 58%; animation-delay: -11s; }

    @keyframes floatAura {
      0% { transform: translate(0, 0) scale(1); }
      50% { transform: translate(45px, 28px) scale(1.08); }
      100% { transform: translate(-28px, 50px) scale(0.95); }
    }

    #particle-canvas, #confetti-canvas {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 1;
    }
    #confetti-canvas { z-index: 95; }

    .sound-toggle {
      position: fixed;
      top: 16px;
      ${isFa ? 'left: 16px;' : 'right: 16px;'}
      z-index: 80;
      background: var(--surface-soft);
      backdrop-filter: blur(10px);
      border: 1px solid var(--card-border);
      width: 42px;
      height: 42px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 1.1rem;
      color: var(--text-main);
      box-shadow: 0 4px 14px rgba(0,0,0,0.08);
      transition: transform 0.25s ease;
    }
    .sound-toggle:hover { transform: scale(1.1); }

    .card-wrapper {
      position: relative;
      z-index: 5;
      width: 100%;
      max-width: 540px;
      margin: auto;
    }

    .proposal-card {
      background: var(--card-bg);
      backdrop-filter: blur(28px);
      -webkit-backdrop-filter: blur(28px);
      border: 1.5px solid var(--card-border);
      border-radius: var(--radius-lg);
      box-shadow: var(--card-shadow);
      padding: 36px 28px 34px;
      text-align: center;
      position: relative;
      overflow: hidden;
      animation: cardEntrance 0.75s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    @keyframes cardEntrance {
      from { opacity: 0; transform: translateY(28px) scale(0.96); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    .pill-badge {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 7px 18px;
      background: var(--surface-soft);
      border: 1px solid var(--surface-border);
      border-radius: var(--radius-full);
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--primary);
      margin-bottom: 22px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06);
    }

    .photos-container {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 16px;
      margin: 4px auto 24px;
    }
    .photos-container.single-photo-mode {
      flex-direction: column;
      gap: 8px;
    }

    .photo-frame-wrapper {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .photo-frame {
      width: 120px;
      height: 148px;
      border-radius: 24px;
      overflow: hidden;
      border: 3.5px solid #ffffff;
      box-shadow: 0 12px 28px -6px rgba(0, 0, 0, 0.18);
      transition: transform 0.35s ease;
    }
    .photo-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 20%;
      display: block;
    }
    .sender-frame { animation: floatA 4.2s ease-in-out infinite alternate; }
    .partner-frame { animation: floatB 4.2s ease-in-out infinite alternate; animation-delay: -2.1s; }

    @keyframes floatA {
      0% { transform: translateY(0) rotate(-2deg); }
      100% { transform: translateY(-7px) rotate(1deg); }
    }
    @keyframes floatB {
      0% { transform: translateY(0) rotate(2deg); }
      100% { transform: translateY(-7px) rotate(-1deg); }
    }

    .monogram-circle {
      width: 96px;
      height: 96px;
      border-radius: 28px;
      background: var(--primary-gradient);
      color: #ffffff;
      border: 3px solid rgba(255,255,255,0.9);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      box-shadow: 0 12px 26px rgba(0,0,0,0.14);
      position: relative;
    }
    .monogram-letter {
      font-size: 2rem;
      font-weight: 800;
      line-height: 1;
    }
    .monogram-emoji {
      font-size: 1rem;
      margin-top: 3px;
    }

    .photo-tag {
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--text-main);
      background: var(--surface-soft);
      padding: 4px 13px;
      border-radius: var(--radius-full);
      border: 1px solid var(--surface-border);
    }

    /* CUSTOM DRAG & DROP PHOTO LAYOUT STAGE */
    .photo-stage {
      position: relative;
      width: 100%;
      aspect-ratio: 4 / 3;
      margin: 6px auto 24px;
      border-radius: 24px;
      overflow: hidden;
      background: ${theme.isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.28)'};
      border: 1px solid var(--surface-border);
    }
    .photo-stage-item {
      position: absolute;
      aspect-ratio: 4 / 5;
      overflow: hidden;
      border-radius: 16px;
      border: 3px solid rgba(255, 255, 255, 0.92);
      box-shadow: 0 12px 26px rgba(0, 0, 0, 0.22);
      background: #fff;
    }
    .photo-stage-item img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      border-radius: 12px;
    }
    .photo-stage.shape-polaroid .photo-stage-item {
      aspect-ratio: 4 / 5;
      border-radius: 6px;
      border: none;
      padding: 5px 5px 18px;
      background: #ffffff;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.24);
    }
    .photo-stage.shape-polaroid .photo-stage-item img { border-radius: 3px; }
    .photo-stage.shape-circles .photo-stage-item {
      aspect-ratio: 1 / 1;
      border-radius: 9999px;
      border: 4px solid rgba(255, 255, 255, 0.95);
    }
    .photo-stage.shape-circles .photo-stage-item img { border-radius: 9999px; }
    .photo-stage.shape-collage .photo-stage-item {
      border-radius: 14px;
      border: 2px solid rgba(255, 255, 255, 0.9);
    }
    .photo-stage.shape-hearts .photo-stage-item {
      aspect-ratio: 1 / 1;
      border-radius: 0;
      border: none;
      background: transparent;
      overflow: visible;
      padding: 0;
      box-shadow: none;
      -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 29.6'%3E%3Cpath d='M23.6 0c-3.4 0-6.3 2.7-7.6 5.6C14.7 2.7 11.8 0 8.4 0 3.8 0 0 3.8 0 8.4c0 9.4 9.5 11.9 16 21.2 6.1-9.3 16-12.1 16-21.2C32 3.8 28.2 0 23.6 0z'/%3E%3C/svg%3E");
      mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 29.6'%3E%3Cpath d='M23.6 0c-3.4 0-6.3 2.7-7.6 5.6C14.7 2.7 11.8 0 8.4 0 3.8 0 0 3.8 0 8.4c0 9.4 9.5 11.9 16 21.2 6.1-9.3 16-12.1 16-21.2C32 3.8 28.2 0 23.6 0z'/%3E%3C/svg%3E");
      -webkit-mask-size: 100% 100%;
      mask-size: 100% 100%;
      -webkit-mask-repeat: no-repeat;
      mask-repeat: no-repeat;
    }
    .photo-stage.shape-hearts .photo-stage-item img {
      border-radius: 0;
      width: 100%;
      height: 100%;
    }
    .album-grid.heart-grid .album-thumb {
      aspect-ratio: 1 / 1;
      border: none;
      border-radius: 0;
      background: transparent;
      overflow: visible;
      -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 29.6'%3E%3Cpath d='M23.6 0c-3.4 0-6.3 2.7-7.6 5.6C14.7 2.7 11.8 0 8.4 0 3.8 0 0 3.8 0 8.4c0 9.4 9.5 11.9 16 21.2 6.1-9.3 16-12.1 16-21.2C32 3.8 28.2 0 23.6 0z'/%3E%3C/svg%3E");
      mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 29.6'%3E%3Cpath d='M23.6 0c-3.4 0-6.3 2.7-7.6 5.6C14.7 2.7 11.8 0 8.4 0 3.8 0 0 3.8 0 8.4c0 9.4 9.5 11.9 16 21.2 6.1-9.3 16-12.1 16-21.2C32 3.8 28.2 0 23.6 0z'/%3E%3C/svg%3E");
      -webkit-mask-size: 100% 100%;
      mask-size: 100% 100%;
      -webkit-mask-repeat: no-repeat;
      mask-repeat: no-repeat;
    }
    .album-grid.heart-grid .album-thumb img { border-radius: 0; }

    /* TEXT ALIGNMENT OPTIONS */
    .proposal-card.align-right { text-align: right; }
    .proposal-card.align-left { text-align: left; }
    .proposal-card.align-right .proposal-desc,
    .proposal-card.align-left .proposal-desc { margin-left: 0; margin-right: 0; }
    .proposal-card.align-right .pill-badge,
    .proposal-card.align-left .pill-badge { margin-left: 0; margin-right: 0; }
    .proposal-card.align-right .button-group-container,
    .proposal-card.align-left .button-group-container { justify-content: flex-start; }
    .proposal-card.align-right .cute-perks,
    .proposal-card.align-left .cute-perks { justify-content: flex-start; }

    .beating-heart-badge {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--surface-soft);
      border: 2px solid var(--card-border);
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.35rem;
      cursor: pointer;
      user-select: none;
      animation: heartbeat 1.4s ease-in-out infinite;
    }

    @keyframes heartbeat {
      0%, 28%, 70%, 100% { transform: scale(1); }
      14% { transform: scale(1.18); }
      42% { transform: scale(1.14); }
    }

    .proposal-headline {
      font-family: var(--font-display);
      font-size: clamp(1.55rem, 4.8vw, 2.1rem);
      font-weight: 800;
      color: var(--text-main);
      line-height: 1.38;
      margin-bottom: 14px;
    }

    .name-highlight {
      background: var(--primary-gradient);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      display: inline-block;
    }

    .proposal-desc {
      font-size: 0.98rem;
      line-height: 1.8;
      color: var(--text-muted);
      margin: 0 auto 24px;
      max-width: 460px;
    }

    .cute-perks {
      display: flex;
      justify-content: center;
      gap: 8px;
      margin-bottom: 26px;
      flex-wrap: wrap;
    }

    .perk-item {
      background: var(--surface-soft);
      padding: 7px 14px;
      border-radius: var(--radius-full);
      font-size: 0.82rem;
      font-weight: 500;
      color: var(--text-main);
      border: 1px solid var(--surface-border);
    }

    .button-group-container {
      position: relative;
      min-height: 82px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
      flex-wrap: wrap;
      margin-top: 6px;
    }

    .btn-yes {
      background: var(--primary-gradient);
      color: #ffffff;
      border: none;
      font-family: var(--font-body);
      font-size: 1.08rem;
      font-weight: 700;
      padding: 15px 34px;
      border-radius: var(--radius-full);
      cursor: pointer;
      box-shadow: 0 10px 26px -4px rgba(0, 0, 0, 0.25);
      transition: transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.25s ease;
      display: inline-flex;
      align-items: center;
      gap: 9px;
      z-index: 10;
    }
    .btn-yes:hover { filter: brightness(1.06); }

    .btn-yes-clone {
      background: var(--primary-gradient);
      color: #ffffff;
      border: 2px solid #ffffff;
      font-family: var(--font-body);
      font-size: 0.9rem;
      font-weight: 700;
      padding: 10px 20px;
      border-radius: var(--radius-full);
      cursor: pointer;
      box-shadow: 0 10px 24px rgba(0,0,0,0.22);
      animation: popIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    @keyframes popIn {
      from { transform: scale(0.2); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }

    .btn-no {
      background: var(--surface-soft);
      color: var(--text-muted);
      border: 1.5px solid var(--surface-border);
      font-family: var(--font-body);
      font-size: 0.96rem;
      font-weight: 600;
      padding: 13px 26px;
      border-radius: var(--radius-full);
      cursor: pointer;
      transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.25s ease;
      z-index: 6;
      white-space: nowrap;
    }

    .parachute-pill, .vacation-badge {
      background: var(--surface-soft);
      border: 1px dashed var(--primary);
      color: var(--text-main);
      font-size: 0.82rem;
      font-weight: 600;
      padding: 8px 14px;
      border-radius: var(--radius-full);
    }

    @keyframes noShake {
      0%, 100% { transform: translateX(0) scale(var(--no-scale, 1)); }
      25% { transform: translateX(-8px) rotate(-4deg) scale(var(--no-scale, 1)); }
      50% { transform: translateX(8px) rotate(4deg) scale(var(--no-scale, 1)); }
      75% { transform: translateX(-5px) rotate(-2deg) scale(var(--no-scale, 1)); }
    }
    .btn-no.shaking { animation: noShake 0.42s ease-in-out; }

    .subtext-hint {
      margin-top: 16px;
      font-size: 0.85rem;
      color: var(--text-light);
      min-height: 22px;
    }

    /* QUESTIONS WIZARD VIEW */
    .step-view {
      display: none;
      animation: cardEntrance 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    .step-view.active { display: block; }

    .progress-bar-wrap {
      width: 100%;
      height: 6px;
      background: var(--surface-border);
      border-radius: 99px;
      overflow: hidden;
      margin-bottom: 18px;
    }
    .progress-bar-fill {
      height: 100%;
      background: var(--primary-gradient);
      border-radius: 99px;
      transition: width 0.35s ease;
    }

    .q-step-meta {
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--primary);
      margin-bottom: 10px;
    }
    .q-emoji-badge {
      width: 60px;
      height: 60px;
      margin: 0 auto 14px;
      border-radius: 20px;
      background: var(--surface-soft);
      border: 1px solid var(--surface-border);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.9rem;
    }
    .q-title {
      font-size: 1.25rem;
      font-weight: 800;
      color: var(--text-main);
      line-height: 1.5;
      margin-bottom: 6px;
    }
    .q-subtitle {
      font-size: 0.88rem;
      color: var(--text-muted);
      margin-bottom: 20px;
    }

    .q-options-grid {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-bottom: 22px;
      text-align: start;
    }

    .q-option-btn {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 13px 16px;
      border-radius: 16px;
      background: var(--surface-soft);
      border: 1.5px solid var(--surface-border);
      color: var(--text-main);
      font-family: var(--font-body);
      font-size: 0.94rem;
      font-weight: 600;
      cursor: pointer;
      text-align: start;
      transition: all 0.22s ease;
    }
    .q-option-btn:hover {
      transform: translateY(-2px);
      border-color: var(--primary);
    }
    .q-option-btn.selected {
      background: var(--primary-gradient);
      color: #ffffff;
      border-color: transparent;
      box-shadow: 0 8px 20px rgba(0,0,0,0.16);
    }
    .q-option-emoji { font-size: 1.3rem; flex-shrink: 0; }

    .q-text-input {
      width: 100%;
      min-height: 96px;
      padding: 14px 16px;
      border-radius: 16px;
      border: 1.5px solid var(--surface-border);
      background: var(--surface-soft);
      color: var(--text-main);
      font-family: var(--font-body);
      font-size: 0.95rem;
      resize: vertical;
      margin-bottom: 20px;
      outline: none;
    }
    .q-text-input:focus { border-color: var(--primary); }

    .q-nav-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    /* CELEBRATION VIEW */
    .celebration-badge {
      width: 72px;
      height: 72px;
      margin: 0 auto 16px;
      border-radius: 50%;
      background: var(--primary-gradient);
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 2.1rem;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.22);
    }

    .date-pass-card {
      background: var(--surface-soft);
      border: 1.5px dashed var(--primary);
      border-radius: var(--radius-md);
      padding: 18px 20px;
      margin: 20px 0 22px;
      text-align: start;
    }

    .date-pass-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--surface-border);
      padding-bottom: 10px;
      margin-bottom: 12px;
      font-size: 0.78rem;
      font-weight: 800;
      color: var(--primary);
      gap: 8px;
      flex-wrap: wrap;
    }

    .date-pass-details {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      font-size: 0.88rem;
    }

    .pass-field label {
      display: block;
      color: var(--text-light);
      font-size: 0.74rem;
      font-weight: 600;
      margin-bottom: 2px;
    }
    .pass-field span {
      color: var(--text-main);
      font-weight: 700;
    }

    .answers-summary-list {
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px solid var(--surface-border);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .answer-row-item {
      font-size: 0.85rem;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .answer-row-q { color: var(--text-light); font-size: 0.76rem; }
    .answer-row-a { color: var(--text-main); font-weight: 700; }

    .celebration-actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .btn-action-primary {
      background: var(--primary-gradient);
      color: #fff;
      border: none;
      padding: 14px 22px;
      border-radius: var(--radius-full);
      font-family: var(--font-body);
      font-size: 0.96rem;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 8px 22px rgba(0,0,0,0.18);
    }

    .btn-action-secondary {
      background: transparent;
      color: var(--text-muted);
      border: 1px solid var(--surface-border);
      padding: 11px 20px;
      border-radius: var(--radius-full);
      font-family: var(--font-body);
      font-size: 0.86rem;
      font-weight: 600;
      cursor: pointer;
    }

    .toast-notify {
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%) translateY(70px);
      background: rgba(24, 20, 24, 0.94);
      color: #fff;
      padding: 12px 22px;
      border-radius: var(--radius-full);
      font-size: 0.88rem;
      font-weight: 600;
      z-index: 120;
      opacity: 0;
      transition: all 0.35s ease;
      pointer-events: none;
      white-space: nowrap;
    }
    .toast-notify.visible {
      transform: translateX(-50%) translateY(0);
      opacity: 1;
    }

    /* PHOTO ALBUM */
    .photo-album { margin-top: 24px; text-align: center; }
    .photo-album-title {
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--text-muted);
      margin-bottom: 10px;
    }
    .album-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 9px;
    }
    .album-thumb {
      padding: 0;
      border: 2px solid var(--card-border);
      background: var(--surface-soft);
      border-radius: 14px;
      overflow: hidden;
      aspect-ratio: 1 / 1;
      cursor: pointer;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .album-thumb:hover { transform: translateY(-2px) scale(1.02); box-shadow: 0 8px 18px rgba(0,0,0,0.14); }
    .album-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .album-lightbox {
      position: fixed;
      inset: 0;
      z-index: 130;
      background: rgba(0, 0, 0, 0.84);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      cursor: zoom-out;
    }
    .album-lightbox[hidden] { display: none; }
    .album-lightbox img {
      max-width: 100%;
      max-height: 90vh;
      border-radius: 18px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
    }

    /* BACKGROUND MUSIC TOGGLE */
    .music-toggle {
      position: fixed;
      bottom: 18px;
      ${isFa ? 'right: 16px;' : 'left: 16px;'}
      z-index: 85;
      width: 46px;
      height: 46px;
      border-radius: 50%;
      background: var(--surface-soft);
      backdrop-filter: blur(10px);
      border: 1px solid var(--card-border);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 1.15rem;
      color: var(--text-main);
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.14);
      transition: transform 0.25s ease, box-shadow 0.25s ease;
    }
    .music-toggle:hover { transform: scale(1.08); }
    .music-toggle.playing {
      box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.22), 0 6px 18px rgba(0, 0, 0, 0.18);
    }

    @media (max-width: 480px) {
      .proposal-card { padding: 28px 18px 26px; border-radius: 26px; }
      .photo-frame { width: 102px; height: 126px; border-radius: 20px; }
      .date-pass-details { grid-template-columns: 1fr; }
      .album-grid { gap: 6px; }
    }
  </style>
</head>
<body>
  <div class="ambient-glow" aria-hidden="true">
    <div class="glow-blob glow-blob-1"></div>
    <div class="glow-blob glow-blob-2"></div>
    <div class="glow-blob glow-blob-3"></div>
  </div>

  <canvas id="particle-canvas" aria-hidden="true"></canvas>
  <canvas id="confetti-canvas" aria-hidden="true"></canvas>

  <button id="soundToggle" class="sound-toggle" type="button" aria-label="Sound">🔊</button>${musicHtml}

  <main class="card-wrapper">
    <div class="proposal-card align-${alignment}">
      <!-- 1. INITIAL PROPOSAL VIEW -->
      <div id="proposalState" class="step-view active">
        <div class="pill-badge" data-edit="badge">
          <span>✨</span>
          <span>${escapeHtml(config.badgeText)}</span>
          <span>✨</span>
        </div>

        <div data-edit="photos">${renderedAvatarSectionHtml}</div>

        <h1 class="proposal-headline" data-edit="headline">${headlineHtml}</h1>
        <p class="proposal-desc" data-edit="description">${descHtml}</p>

        ${perksHtml ? `<div class="cute-perks" data-edit="perks">\n          ${perksHtml}\n        </div>` : ''}

        <div class="button-group-container" id="buttonArea">
          <button type="button" class="btn-yes" id="btnYes">
            <span>${escapeHtml(config.yesButtonText)}</span>
            <span>💖</span>
          </button>
          <button type="button" class="btn-no" id="btnNo">
            <span class="btn-no-label">${escapeHtml(config.noButtonText)}</span>
          </button>
        </div>

        <p class="subtext-hint" id="subtextHint">${escapeHtml(initialHint)}</p>
        ${albumHtml}
      </div>

      <!-- 2. INTERACTIVE FOLLOW-UP QUESTIONS VIEW -->
      <div id="questionsState" class="step-view">
        <div class="progress-bar-wrap">
          <div class="progress-bar-fill" id="qProgressFill" style="width: 25%"></div>
        </div>
        <div class="q-step-meta" id="qStepMeta"></div>
        <div class="q-emoji-badge" id="qEmoji">📍</div>
        <h2 class="q-title" id="qTitle"></h2>
        <p class="q-subtitle" id="qSubtitle"></p>
        <div id="qInteractiveBody"></div>
        <div class="q-nav-row">
          <button type="button" class="btn-action-secondary" id="btnQBack">
            ${isFa ? 'قبلی' : 'Back'}
          </button>
          <button type="button" class="btn-action-primary" id="btnQNext" style="flex:1;">
            ${isFa ? 'ادامه ✨' : 'Next ✨'}
          </button>
        </div>
      </div>

      <!-- 3. FINAL CELEBRATION & PASS VIEW -->
      <div id="celebrationState" class="step-view">
        <div class="celebration-badge">🎉</div>
        <h2 class="proposal-headline">${celebTitleHtml}</h2>
        <p class="proposal-desc" style="margin-bottom:10px;">${celebMsgHtml}</p>

        <div class="date-pass-card">
          <div class="date-pass-header">
            <span>${isFa ? 'بلیت رسمی قرار عاشقانه' : 'Official Invitation Pass'}</span>
            <span>${escapeHtml(config.passCodeLabel)}</span>
          </div>
          <div class="date-pass-details">
            <div class="pass-field">
              <label>${isFa ? 'میزبان دعوت' : 'Host'}</label>
              <span>${escapeHtml(senderName)} ${senderEmoji}</span>
            </div>
            <div class="pass-field">
              <label>${isFa ? 'مهمان ویژه' : 'Special Guest'}</label>
              <span>${escapeHtml(partnerName)} ${partnerEmoji}</span>
            </div>
          </div>
          <div id="answersSummaryContainer" class="answers-summary-list" style="display:none;"></div>
        </div>

        <div class="celebration-actions">
          <button type="button" class="btn-action-primary" id="btnCopySummary">
            ${isFa ? 'کپی متن تایید و انتخاب‌ها برای ارسال 💬' : 'Copy confirmation & choices 💬'}
          </button>
          <button type="button" class="btn-action-secondary" id="btnReplay">
            ${isFa ? 'مشاهده دوباره از ابتدا 🔄' : 'Replay the magic 🔄'}
          </button>
        </div>
      </div>
    </div>
  </main>

  <div id="albumLightbox" class="album-lightbox" hidden>
    <img id="albumLightboxImg" src="" alt="" />
  </div>

  <div class="toast-notify" id="toastNotify">
    <span></span>
  </div>

  <script>
    (function() {
      const QUESTIONS = ${serializedQuestions};
      const IS_FA = ${JSON.stringify(isFa)};
      const SENDER_NAME = ${JSON.stringify(senderName)};
      const PARTNER_NAME = ${JSON.stringify(partnerName)};
      const PARTICLE_HUE = ${theme.particleHue};
      const PARTICLE_STYLE = ${JSON.stringify(effectStyle)};
      const MUSIC_PRESET = ${JSON.stringify(musicPreset)};
      const SHARE_SLUG = ${JSON.stringify(shareSlug)};
      const PREVIEW_EDITOR = ${JSON.stringify(Boolean(options?.editorMode))};
      let shareResponseSent = false;

      const proposalState = document.getElementById('proposalState');
      const questionsState = document.getElementById('questionsState');
      const celebrationState = document.getElementById('celebrationState');
      const btnYes = document.getElementById('btnYes');
      const btnNo = document.getElementById('btnNo');
      const buttonArea = document.getElementById('buttonArea');
      const subtextHint = document.getElementById('subtextHint');
      const heartBadge = document.getElementById('heartBadge');
      const soundToggle = document.getElementById('soundToggle');
      const toastNotify = document.getElementById('toastNotify');

      let soundEnabled = true;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      let audioCtx = null;

      function initAudio() {
        if (!AudioCtx) return;
        if (!audioCtx) audioCtx = new AudioCtx();
        if (audioCtx.state === 'suspended') audioCtx.resume();
      }

      function playPopSound(step) {
        if (!soundEnabled || !AudioCtx) return;
        try {
          initAudio();
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          const freq = 330 + (step || 1) * 40;
          osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.45, audioCtx.currentTime + 0.11);
          gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.11);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.12);
        } catch (_) {}
      }

      function playFanfare() {
        if (!soundEnabled || !AudioCtx) return;
        try {
          initAudio();
          [261.63, 329.63, 392.0, 523.25, 659.25, 783.99].forEach((freq, idx) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime + idx * 0.075);
            gain.gain.setValueAtTime(0.22, audioCtx.currentTime + idx * 0.075);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + idx * 0.075 + 0.48);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(audioCtx.currentTime + idx * 0.075);
            osc.stop(audioCtx.currentTime + idx * 0.075 + 0.5);
          });
        } catch (_) {}
      }

      soundToggle.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        soundToggle.textContent = soundEnabled ? '🔊' : '🔇';
      });

      // Photo album lightbox
      const albumLightbox = document.getElementById('albumLightbox');
      const albumLightboxImg = document.getElementById('albumLightboxImg');
      if (albumLightbox && albumLightboxImg) {
        document.querySelectorAll('.album-thumb').forEach((btn) => {
          btn.addEventListener('click', () => {
            const img = btn.querySelector('img');
            if (!img) return;
            albumLightboxImg.src = img.src;
            albumLightbox.hidden = false;
          });
        });
        albumLightbox.addEventListener('click', () => {
          albumLightbox.hidden = true;
          albumLightboxImg.src = '';
        });
      }

      // Optional background music / synth library (starts after first user interaction)
      const bgMusic = document.getElementById('bgMusic');
      const musicToggle = document.getElementById('musicToggle');
      const SYNTH_PRESETS = {
        'romantic-piano': { stepMs: 330, wave: 'triangle', vol: 0.11, notes: [60,64,67,72,69,67,64,60,62,65,69,74,71,69,65,62], bass: [48,45,50,43] },
        'romantic-guitar': { stepMs: 360, wave: 'sawtooth', filter: 1400, vol: 0.07, notes: [55,59,62,67,64,62,59,55,57,60,64,69,66,64,60,57], bass: [43,40,45,38] },
        'music-box': { stepMs: 240, wave: 'sine', vol: 0.1, notes: [76,79,84,79,76,72,74,76,79,84,88,84,79,76,74,72] },
        'dreamy-pad': { stepMs: 620, wave: 'sine', pad: true, vol: 0.09, notes: [60,67,64,72,60,67,64,71], bass: [36,41,38,43] },
        'lofi-rain': { stepMs: 460, wave: 'triangle', rain: true, vol: 0.09, notes: [57,64,60,67,57,62,64,60], bass: [33,36,38,35] },
        'playful-bells': { stepMs: 200, wave: 'sine', vol: 0.085, notes: [72,76,79,84,79,76,72,74,76,79,83,88,84,79,76,72] }
      };
      if (musicToggle && (bgMusic || MUSIC_PRESET)) {
        if (bgMusic) {
          bgMusic.volume = 0.5;
          const tryPlayMusic = () => {
            if (!bgMusic.paused) return;
            const promise = bgMusic.play();
            if (promise && promise.catch) promise.catch(function () {});
          };
          const onFirstMusicGesture = (e) => {
            if (e && e.target && e.target.closest && e.target.closest('#musicToggle')) return;
            tryPlayMusic();
            document.removeEventListener('pointerdown', onFirstMusicGesture);
            document.removeEventListener('touchstart', onFirstMusicGesture);
          };
          document.addEventListener('pointerdown', onFirstMusicGesture);
          document.addEventListener('touchstart', onFirstMusicGesture, { passive: true });
          musicToggle.addEventListener('click', () => {
            if (bgMusic.paused) tryPlayMusic();
            else bgMusic.pause();
          });
          bgMusic.addEventListener('play', () => {
            musicToggle.textContent = '⏸';
            musicToggle.classList.add('playing');
          });
          bgMusic.addEventListener('pause', () => {
            musicToggle.textContent = '🎵';
            musicToggle.classList.remove('playing');
          });
        } else if (MUSIC_PRESET && SYNTH_PRESETS[MUSIC_PRESET]) {
          let synthCtx = null;
          let synthMaster = null;
          let synthTimer = null;
          let synthStep = 0;
          let synthPlaying = false;
          let rainNode = null;
          const preset = SYNTH_PRESETS[MUSIC_PRESET];
          const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
          const ensureSynth = () => {
            if (synthCtx) return true;
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return false;
            synthCtx = new AC();
            synthMaster = synthCtx.createGain();
            synthMaster.gain.value = 1;
            synthMaster.connect(synthCtx.destination);
            return true;
          };
          const tone = (freq, when, dur, wave, gainValue, useFilter) => {
            if (!synthCtx) return;
            const osc = synthCtx.createOscillator();
            const g = synthCtx.createGain();
            osc.type = wave || 'sine';
            osc.frequency.setValueAtTime(freq, when);
            g.gain.setValueAtTime(0.0001, when);
            g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue), when + 0.04);
            g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
            if (useFilter) {
              const filter = synthCtx.createBiquadFilter();
              filter.type = 'lowpass';
              filter.frequency.value = useFilter;
              osc.connect(filter);
              filter.connect(g);
            } else {
              osc.connect(g);
            }
            g.connect(synthMaster);
            osc.start(when);
            osc.stop(when + dur + 0.05);
          };
          const scheduleSynthStep = () => {
            if (!synthCtx || !synthPlaying) return;
            const t = synthCtx.currentTime + 0.06;
            const note = preset.notes[synthStep % preset.notes.length];
            const stepSec = preset.stepMs / 1000;
            tone(midiToFreq(note), t, stepSec * 1.9, preset.wave, preset.vol, preset.filter || 0);
            if (preset.pad) tone(midiToFreq(note - 12), t, stepSec * 2.9, 'sine', preset.vol * 0.65, 0);
            if (preset.bass && preset.bass.length && synthStep % 4 === 0) {
              const bassNote = preset.bass[Math.floor(synthStep / 4) % preset.bass.length];
              tone(midiToFreq(bassNote), t, stepSec * 4.4, 'sine', preset.vol * 1.25, 0);
            }
            if (preset.rain && !rainNode) {
              const bufferSize = Math.floor(synthCtx.sampleRate * 2);
              const buffer = synthCtx.createBuffer(1, bufferSize, synthCtx.sampleRate);
              const data = buffer.getChannelData(0);
              for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.24;
              const src = synthCtx.createBufferSource();
              src.buffer = buffer;
              src.loop = true;
              const flt = synthCtx.createBiquadFilter();
              flt.type = 'lowpass';
              flt.frequency.value = 1100;
              const rg = synthCtx.createGain();
              rg.gain.value = 0.032;
              src.connect(flt);
              flt.connect(rg);
              rg.connect(synthMaster);
              src.start();
              rainNode = rg;
            }
            synthStep++;
          };
          const startSynth = () => {
            if (!ensureSynth()) return;
            if (synthCtx.state === 'suspended') synthCtx.resume();
            if (synthPlaying) return;
            synthPlaying = true;
            if (preset.rain && rainNode) rainNode.gain.value = 0.032;
            scheduleSynthStep();
            synthTimer = setInterval(scheduleSynthStep, preset.stepMs);
            musicToggle.classList.add('playing');
            musicToggle.textContent = '⏸';
          };
          const stopSynth = () => {
            synthPlaying = false;
            if (synthTimer) clearInterval(synthTimer);
            synthTimer = null;
            if (synthCtx && synthCtx.state === 'running') synthCtx.suspend();
            if (preset.rain && rainNode) rainNode.gain.value = 0.0001;
            musicToggle.classList.remove('playing');
            musicToggle.textContent = '🎵';
          };
          const onFirstSynthGesture = (e) => {
            if (e && e.target && e.target.closest && e.target.closest('#musicToggle')) return;
            startSynth();
            document.removeEventListener('pointerdown', onFirstSynthGesture);
            document.removeEventListener('touchstart', onFirstSynthGesture);
          };
          document.addEventListener('pointerdown', onFirstSynthGesture);
          document.addEventListener('touchstart', onFirstSynthGesture, { passive: true });
          musicToggle.addEventListener('click', () => {
            if (synthPlaying) stopSynth();
            else startSynth();
          });
        }
      }

      function spawnFloatingEmoji(e, emoji) {
        const span = document.createElement('span');
        span.textContent = emoji || '💖';
        span.style.position = 'fixed';
        span.style.pointerEvents = 'none';
        span.style.zIndex = '999';
        span.style.fontSize = '1.65rem';
        const x = e && typeof e.clientX === 'number' && e.clientX > 0 ? e.clientX : window.innerWidth / 2;
        const y = e && typeof e.clientY === 'number' && e.clientY > 0 ? e.clientY : window.innerHeight / 2;
        span.style.left = x + 'px';
        span.style.top = y + 'px';
        span.style.transform = 'translate(-50%, -50%) scale(0.6)';
        span.style.transition = 'all 0.95s cubic-bezier(0.16, 1, 0.3, 1)';
        document.body.appendChild(span);
        requestAnimationFrame(() => {
          const drift = (Math.random() - 0.5) * 90;
          span.style.transform = 'translate(calc(-50% + ' + drift + 'px), -110px) scale(1.35)';
          span.style.opacity = '0';
        });
        setTimeout(() => span.remove(), 1000);
      }

      if (heartBadge) {
        heartBadge.addEventListener('click', (e) => {
          playPopSound(3);
          spawnFloatingEmoji(e, '💖');
        });
      }

      // Offline Pure-JS Confetti Burst Engine
      const confettiCanvas = document.getElementById('confetti-canvas');
      const cCtx = confettiCanvas.getContext('2d');
      let confettiPieces = [];
      function resizeConfetti() {
        confettiCanvas.width = window.innerWidth;
        confettiCanvas.height = window.innerHeight;
      }
      window.addEventListener('resize', resizeConfetti);
      resizeConfetti();

      function launchConfetti(count) {
        const colors = ['#ff4d6d', '#fbbf24', '#ec4899', '#a855f7', '#38bdf8', '#22c55e', '#ffffff'];
        for (let i = 0; i < (count || 110); i++) {
          confettiPieces.push({
            x: window.innerWidth * (0.2 + Math.random() * 0.6),
            y: window.innerHeight * 0.55,
            vx: (Math.random() - 0.5) * 16,
            vy: -(Math.random() * 14 + 6),
            size: Math.random() * 8 + 5,
            color: colors[i % colors.length],
            rot: Math.random() * 360,
            vRot: (Math.random() - 0.5) * 12,
            life: 1,
          });
        }
      }

      function tickConfetti() {
        cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        if (confettiPieces.length > 0) {
          confettiPieces = confettiPieces.filter((p) => p.life > 0.02 && p.y < confettiCanvas.height + 40);
          confettiPieces.forEach((p) => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.32;
            p.vx *= 0.99;
            p.rot += p.vRot;
            p.life *= 0.992;
            cCtx.save();
            cCtx.translate(p.x, p.y);
            cCtx.rotate((p.rot * Math.PI) / 180);
            cCtx.globalAlpha = p.life;
            cCtx.fillStyle = p.color;
            cCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
            cCtx.restore();
          });
        }
        requestAnimationFrame(tickConfetti);
      }
      tickConfetti();

      // Multi-step Questions Logic
      let currentQIndex = 0;
      const userAnswers = {};

      function showView(viewEl) {
        [proposalState, questionsState, celebrationState].forEach((el) => el.classList.remove('active'));
        viewEl.classList.add('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      function renderQuestionStep() {
        const q = QUESTIONS[currentQIndex];
        if (!q) {
          finishToCelebration();
          return;
        }
        const pct = Math.round(((currentQIndex + 1) / QUESTIONS.length) * 100);
        document.getElementById('qProgressFill').style.width = pct + '%';
        document.getElementById('qStepMeta').textContent = IS_FA
          ? 'مرحله ' + (currentQIndex + 1) + ' از ' + QUESTIONS.length
          : 'Step ' + (currentQIndex + 1) + ' of ' + QUESTIONS.length;
        document.getElementById('qEmoji').textContent = q.emoji || '✨';
        document.getElementById('qTitle').textContent = q.title;
        document.getElementById('qSubtitle').textContent = q.subtitle || '';

        const body = document.getElementById('qInteractiveBody');
        body.innerHTML = '';

        if (q.type === 'text') {
          const area = document.createElement('textarea');
          area.className = 'q-text-input';
          area.placeholder = q.placeholder || (IS_FA ? 'پاسخ قشنگت رو اینجا بنویس...' : 'Write your sweet answer here...');
          area.value = userAnswers[q.id] || '';
          area.addEventListener('input', () => {
            userAnswers[q.id] = area.value;
          });
          body.appendChild(area);
        } else {
          const list = document.createElement('div');
          list.className = 'q-options-grid';
          const selectedSet = new Set(Array.isArray(userAnswers[q.id]) ? userAnswers[q.id] : []);

          (q.options || []).forEach((opt) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'q-option-btn' + (selectedSet.has(opt.label) ? ' selected' : '');
            btn.innerHTML = '<span class="q-option-emoji">' + (opt.emoji || '✨') + '</span><span>' + opt.label + '</span>';
            btn.addEventListener('click', (e) => {
              playPopSound(2);
              if (q.type === 'multiple') {
                if (selectedSet.has(opt.label)) selectedSet.delete(opt.label);
                else selectedSet.add(opt.label);
                userAnswers[q.id] = Array.from(selectedSet);
                renderQuestionStep();
              } else {
                userAnswers[q.id] = [opt.label];
                spawnFloatingEmoji(e, opt.emoji || '💖');
                renderQuestionStep();
              }
            });
            list.appendChild(btn);
          });
          body.appendChild(list);
        }

        const btnNext = document.getElementById('btnQNext');
        btnNext.textContent = currentQIndex === QUESTIONS.length - 1
          ? (IS_FA ? 'ثبت نهایی و دریافت بلیت قرار 🎉' : 'Finish & View Date Pass 🎉')
          : (IS_FA ? 'سوال بعدی ✨' : 'Next ✨');
      }

      document.getElementById('btnQBack').addEventListener('click', () => {
        if (currentQIndex > 0) {
          currentQIndex--;
          renderQuestionStep();
        } else {
          mechanicController.reset();
          showView(proposalState);
        }
      });

      document.getElementById('btnQNext').addEventListener('click', () => {
        const q = QUESTIONS[currentQIndex];
        if (q && q.required) {
          const ans = userAnswers[q.id];
          const hasValue = q.type === 'text'
            ? Boolean(ans && String(ans).trim())
            : Array.isArray(ans) && ans.length > 0;
          if (!hasValue) {
            showToast(IS_FA ? 'لطفاً یک گزینه رو انتخاب کن قشنگم 🌸' : 'Please pick an option first 🌸');
            return;
          }
        }
        playPopSound(4);
        if (currentQIndex < QUESTIONS.length - 1) {
          currentQIndex++;
          renderQuestionStep();
        } else {
          finishToCelebration();
        }
      });

      function onYesSelected() {
        mechanicController.cleanup();
        launchConfetti(65);
        if (QUESTIONS.length > 0) {
          playPopSound(5);
          currentQIndex = 0;
          renderQuestionStep();
          showView(questionsState);
        } else {
          finishToCelebration();
        }
      }

      function submitShareResponse() {
        if (!SHARE_SLUG || shareResponseSent) return;
        shareResponseSent = true;
        const answers = {};
        QUESTIONS.forEach((q) => {
          const val = userAnswers[q.id];
          let answer = null;
          if (Array.isArray(val)) {
            const cleaned = val.map((v) => String(v).trim()).filter(Boolean);
            if (cleaned.length > 0) answer = cleaned;
          } else if (val !== undefined && val !== null && String(val).trim()) {
            answer = String(val).trim();
          }
          if (answer) {
            answers[q.id] = {
              title: (q.emoji ? q.emoji + ' ' : '') + q.title,
              answer: answer,
            };
          }
        });
        fetch('/api/public/invitations/' + encodeURIComponent(SHARE_SLUG) + '/respond', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answers: answers }),
          keepalive: true,
        }).catch(function () {});
      }

      function finishToCelebration() {
        playFanfare();
        launchConfetti(140);
        submitShareResponse();
        const summaryBox = document.getElementById('answersSummaryContainer');
        summaryBox.innerHTML = '';

        const answeredRows = [];
        QUESTIONS.forEach((q) => {
          const val = userAnswers[q.id];
          const formatted = Array.isArray(val) ? val.join(' ، ') : (val ? String(val).trim() : '');
          if (formatted) {
            answeredRows.push({ title: (q.emoji ? q.emoji + ' ' : '') + q.title, answer: formatted });
          }
        });

        if (answeredRows.length > 0) {
          summaryBox.style.display = 'flex';
          answeredRows.forEach((row) => {
            const div = document.createElement('div');
            div.className = 'answer-row-item';
            const qSpan = document.createElement('span');
            qSpan.className = 'answer-row-q';
            qSpan.textContent = row.title;
            const aSpan = document.createElement('span');
            aSpan.className = 'answer-row-a';
            aSpan.textContent = row.answer;
            div.appendChild(qSpan);
            div.appendChild(aSpan);
            summaryBox.appendChild(div);
          });
        } else {
          summaryBox.style.display = 'none';
        }

        showView(celebrationState);
      }

      ${mechanicJs}

      const mechanicController = initMechanic({
        btnYes,
        btnNo,
        buttonArea,
        subtextHint,
        playPopSound,
        spawnFloatingEmoji,
        onYesSelected,
      });

      btnYes.addEventListener('click', onYesSelected);

      function showToast(msg) {
        toastNotify.querySelector('span').textContent = msg;
        toastNotify.classList.add('visible');
        setTimeout(() => toastNotify.classList.remove('visible'), 3000);
      }

      document.getElementById('btnCopySummary').addEventListener('click', () => {
        const lines = [];
        if (IS_FA) {
          lines.push('💖 جواب من «بله» بود ' + SENDER_NAME + ' عزیز! بی‌صبرانه منتظر قرارمونم ✨');
        } else {
          lines.push("💖 My answer is YES, " + SENDER_NAME + "! Really looking forward to our date ✨");
        }
        QUESTIONS.forEach((q) => {
          const val = userAnswers[q.id];
          const formatted = Array.isArray(val) ? val.join(', ') : (val ? String(val).trim() : '');
          if (formatted) {
            lines.push((q.emoji || '•') + ' ' + q.title + ' ⬅️ ' + formatted);
          }
        });
        const fullText = lines.join('\\n');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(fullText).then(() => {
            showToast(IS_FA ? '✨ متن کامل کپی شد! توی چت برام بفرست 💬' : '✨ Copied to clipboard! Paste it in our chat 💬');
          }).catch(() => {
            showToast(IS_FA ? '✨ قرارمون ثبت شد! 💕' : '✨ Rendezvous locked in! 💕');
          });
        } else {
          showToast(IS_FA ? '✨ قرارمون ثبت شد! 💕' : '✨ Rendezvous locked in! 💕');
        }
      });

      document.getElementById('btnReplay').addEventListener('click', () => {
        Object.keys(userAnswers).forEach((k) => delete userAnswers[k]);
        mechanicController.reset();
        showView(proposalState);
      });

      // Ambient Background Visual Effects
      const pCanvas = document.getElementById('particle-canvas');
      const pCtx = pCanvas.getContext('2d');
      let pw = 0, ph = 0;
      function resizeParticles() {
        pw = pCanvas.width = window.innerWidth;
        ph = pCanvas.height = window.innerHeight;
      }
      window.addEventListener('resize', resizeParticles);
      resizeParticles();

      const EFFECT_STYLE = PARTICLE_STYLE;
      function drawHeartShape(ctx, size) {
        const s = size;
        const tc = s * 0.3;
        ctx.beginPath();
        ctx.moveTo(0, tc);
        ctx.bezierCurveTo(-s / 2, -tc, -s, tc / 3, 0, s);
        ctx.bezierCurveTo(s, tc / 3, s / 2, -tc, 0, tc);
        ctx.closePath();
        ctx.fill();
      }
      function drawStarShape(ctx, size) {
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          ctx.lineTo(Math.cos((i * Math.PI) / 2) * size * 0.78, Math.sin((i * Math.PI) / 2) * size * 0.78);
          ctx.lineTo(Math.cos((i * Math.PI) / 2 + Math.PI / 4) * size * 0.24, Math.sin((i * Math.PI) / 2 + Math.PI / 4) * size * 0.24);
        }
        ctx.closePath();
        ctx.fill();
      }
      function drawPetalShape(ctx, size) {
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.42, size * 0.82, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (EFFECT_STYLE === 'fireworks') {
        const bursts = [];
        let lastBurstAt = 0;
        const fireworkHues = [PARTICLE_HUE, PARTICLE_HUE + 35, 330, 45, 270];
        function spawnBurst() {
          const x = pw * (0.12 + Math.random() * 0.76);
          const y = ph * (0.12 + Math.random() * 0.5);
          const hue = fireworkHues[Math.floor(Math.random() * fireworkHues.length)];
          const count = 34 + Math.floor(Math.random() * 18);
          for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + Math.random() * 0.12;
            const speed = 1.4 + Math.random() * 3.4;
            bursts.push({
              x: x,
              y: y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              life: 1,
              decay: 0.012 + Math.random() * 0.008,
              size: 1.6 + Math.random() * 2.2,
              color: 'hsl(' + (hue + Math.random() * 40) + ', 92%, ' + (60 + Math.random() * 18) + '%)',
            });
          }
        }
        function drawFireworks(now) {
          pCtx.clearRect(0, 0, pw, ph);
          if (now - lastBurstAt > 900) {
            spawnBurst();
            lastBurstAt = now;
          }
          for (let i = bursts.length - 1; i >= 0; i--) {
            const b = bursts[i];
            b.x += b.vx;
            b.y += b.vy;
            b.vy += 0.035;
            b.vx *= 0.985;
            b.vy *= 0.985;
            b.life -= b.decay;
            if (b.life <= 0) {
              bursts.splice(i, 1);
              continue;
            }
            pCtx.save();
            pCtx.globalAlpha = Math.max(0, b.life);
            pCtx.fillStyle = b.color;
            pCtx.beginPath();
            pCtx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
            pCtx.fill();
            pCtx.restore();
          }
          requestAnimationFrame(drawFireworks);
        }
        spawnBurst();
        requestAnimationFrame(drawFireworks);
      } else if (EFFECT_STYLE !== 'none') {
        const particleCount = EFFECT_STYLE === 'bubbles' ? 24 : 30;
        const particles = Array.from({ length: particleCount }, () => ({
          x: Math.random() * pw,
          y: Math.random() * ph,
          size: Math.random() * 10 + 5,
          vy: Math.random() * 0.65 + 0.3,
          vx: (Math.random() - 0.5) * 0.4,
          op: Math.random() * 0.42 + 0.2,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.02,
          alt: Math.random() > 0.45,
        }));

        function drawParticles() {
          pCtx.clearRect(0, 0, pw, ph);
          particles.forEach((p) => {
            p.y -= p.vy;
            p.x += Math.sin(p.y * 0.012) * 0.4 + p.vx;
            p.rot += p.vRot;
            if (p.y < -25) { p.y = ph + 25; p.x = Math.random() * pw; }
            pCtx.save();
            pCtx.translate(p.x, p.y);
            pCtx.rotate(p.rot);
            pCtx.globalAlpha = p.op;
            const hue = PARTICLE_HUE;
            if (EFFECT_STYLE === 'bubbles') {
              pCtx.beginPath();
              pCtx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
              pCtx.strokeStyle = 'hsl(' + hue + ', 85%, 78%)';
              pCtx.lineWidth = 1.5;
              pCtx.stroke();
            } else if (EFFECT_STYLE === 'hearts') {
              pCtx.fillStyle = 'hsl(' + hue + ', 85%, 72%)';
              drawHeartShape(pCtx, p.size);
            } else if (EFFECT_STYLE === 'petals') {
              pCtx.fillStyle = 'hsl(338, 82%, 78%)';
              drawPetalShape(pCtx, p.size);
            } else if (EFFECT_STYLE === 'stars' || EFFECT_STYLE === 'stars-gold') {
              pCtx.fillStyle = EFFECT_STYLE === 'stars-gold' ? 'hsl(44, 92%, 68%)' : 'hsl(' + hue + ', 88%, 76%)';
              drawStarShape(pCtx, p.size);
            } else if (EFFECT_STYLE === 'embers') {
              pCtx.fillStyle = 'hsl(24, 92%, 64%)';
              pCtx.beginPath();
              pCtx.arc(0, 0, p.size * 0.28, 0, Math.PI * 2);
              pCtx.fill();
            } else if (EFFECT_STYLE === 'hearts-stars') {
              pCtx.fillStyle = 'hsl(' + hue + ', 85%, 74%)';
              if (p.alt) drawHeartShape(pCtx, p.size);
              else drawStarShape(pCtx, p.size);
            } else {
              pCtx.fillStyle = 'hsl(' + hue + ', 85%, 74%)';
              drawStarShape(pCtx, p.size);
            }
            pCtx.restore();
          });
          requestAnimationFrame(drawParticles);
        }
        drawParticles();
      }

      // Interactive preview editor: hover shows a pencil badge, click jumps to settings
      if (PREVIEW_EDITOR) {
        const editBadge = document.createElement('div');
        editBadge.id = 'previewEditBadge';
        editBadge.innerHTML = '<span>✏️</span><span>' + (IS_FA ? 'ویرایش' : 'Edit') + '</span>';
        editBadge.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;display:none;align-items:center;gap:4px;padding:5px 10px;border-radius:999px;background:rgba(89,9,7,0.95);color:#fcf9f4;font-size:11px;font-weight:700;font-family:inherit;box-shadow:0 6px 18px rgba(0,0,0,0.28);white-space:nowrap;';
        document.body.appendChild(editBadge);
        let hoveredEl = null;
        const clearHover = () => {
          document.querySelectorAll('[data-edit].preview-edit-hover').forEach((node) => {
            node.classList.remove('preview-edit-hover');
            node.style.outline = '';
            node.style.outlineOffset = '';
            node.style.cursor = '';
          });
          hoveredEl = null;
          editBadge.style.display = 'none';
        };
        const highlightEl = (el) => {
          clearHover();
          if (!el) return;
          hoveredEl = el;
          el.classList.add('preview-edit-hover');
          el.style.outline = '2px dashed rgba(89,9,7,0.62)';
          el.style.outlineOffset = '5px';
          el.style.cursor = 'pointer';
          const rect = el.getBoundingClientRect();
          editBadge.style.display = 'inline-flex';
          editBadge.style.left = Math.min(window.innerWidth - 88, Math.max(8, rect.left)) + 'px';
          editBadge.style.top = Math.max(8, rect.top - 32) + 'px';
        };
        const isInteractiveTarget = (target) => {
          return Boolean(
            target && target.closest &&
              target.closest('button, a, input, textarea, #btnYes, #btnNo, #musicToggle, #soundToggle, .album-thumb, .album-lightbox')
          );
        };
        document.querySelectorAll('[data-edit]').forEach((el) => {
          el.addEventListener('pointerenter', () => highlightEl(el));
          el.addEventListener('pointerleave', () => { if (hoveredEl === el) clearHover(); });
          el.addEventListener('click', (ev) => {
            if (isInteractiveTarget(ev.target)) return;
            ev.preventDefault();
            ev.stopPropagation();
            const section = el.getAttribute('data-edit') || '';
            if (window.parent && window.parent !== window) {
              window.parent.postMessage({ source: 'letsdate-preview', type: 'edit-section', section: section }, '*');
              showToast(IS_FA ? '✏️ بخش انتخاب شد؛ برو سراغ تنظیماتش' : 'Opening editor...');
            }
          });
        });
        window.addEventListener('scroll', () => { if (hoveredEl) highlightEl(hoveredEl); }, true);
      }
    })();
  </script>
</body>
</html>`;
}
