import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Move,
  RotateCw,
  Maximize2,
  ArrowUp,
  ArrowDown,
  Sparkles,
} from 'lucide-react';
import type {
  InvitationConfig,
  PhotoLayoutConfig,
  PhotoLayoutItem,
  ThemePalette,
} from '../../shared/types/domain';
import {
  PHOTO_LAYOUT_PRESETS,
  buildLayoutItems,
  getAlbumPhotoIds,
  getConfigPhotos,
  getTopPhotoIds,
  isAllowedPhotoPreset,
  syncPhotoLayout,
} from '../../shared/presets/photoLayoutPresets';

interface PhotoLayoutEditorProps {
  open: boolean;
  onClose: () => void;
  config: InvitationConfig;
  theme: ThemePalette;
  onChangeLayout: (layout: PhotoLayoutConfig) => void;
  onTogglePlacement: (photoId: string, area: 'top' | 'album', enabled: boolean) => void;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const HEART_MASK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 29.6'%3E%3Cpath d='M23.6 0c-3.4 0-6.3 2.7-7.6 5.6C14.7 2.7 11.8 0 8.4 0 3.8 0 0 3.8 0 8.4c0 9.4 9.5 11.9 16 21.2 6.1-9.3 16-12.1 16-21.2C32 3.8 28.2 0 23.6 0z'/%3E%3C/svg%3E\")";

export const PhotoLayoutEditor: React.FC<PhotoLayoutEditorProps> = ({
  open,
  onClose,
  config,
  theme,
  onChangeLayout,
  onTogglePlacement,
}) => {
  const photos = useMemo(() => getConfigPhotos(config), [config]);
  const topIds = useMemo(() => getTopPhotoIds(config), [config]);
  const albumIds = useMemo(() => getAlbumPhotoIds(config), [config]);
  const topPhotos = useMemo(
    () => photos.filter((p) => topIds.includes(p.id)),
    [photos, topIds]
  );
  const topIdList = useMemo(() => topPhotos.map((p) => p.id), [topPhotos]);
  const preset = isAllowedPhotoPreset(config.photoLayout?.preset)
    ? (config.photoLayout!.preset as string)
    : 'classic';

  const layout = useMemo(
    () => syncPhotoLayout(config.photoLayout, topIdList, preset),
    [config.photoLayout, topIdList, preset]
  );
  const items = layout?.items || {};

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    stageW: number;
    stageH: number;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedId((prev) =>
      prev && topIdList.includes(prev) ? prev : topIdList[0] || null
    );
  }, [open, topIdList]);

  if (!open) return null;

  const emitItems = (nextItems: Record<string, PhotoLayoutItem>) => {
    onChangeLayout({ preset, items: nextItems });
  };

  const applyPreset = (presetId: string) => {
    if (topIdList.length === 0) return;
    const nextItems = buildLayoutItems(presetId, topIdList);
    onChangeLayout({ preset: presetId, items: nextItems });
    setSelectedId(topIdList[0] || null);
  };

  const updateItem = (id: string, partial: Partial<PhotoLayoutItem>) => {
    const current = itemsRef.current[id];
    if (!current) return;
    emitItems({ ...itemsRef.current, [id]: { ...current, ...partial } });
  };

  const startDrag = (e: React.PointerEvent<HTMLDivElement>, id: string) => {
    const stage = stageRef.current;
    const item = itemsRef.current[id];
    if (!stage || !item) return;
    e.preventDefault();
    setSelectedId(id);
    const rect = stage.getBoundingClientRect();
    dragRef.current = {
      id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: item.x,
      startY: item.y,
      stageW: rect.width,
      stageH: rect.height,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture failures
    }
  };

  const moveDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = ((e.clientX - drag.startClientX) / drag.stageW) * 100;
    const dy = ((e.clientY - drag.startClientY) / drag.stageH) * 100;
    const current = itemsRef.current[drag.id];
    if (!current) return;
    emitItems({
      ...itemsRef.current,
      [drag.id]: {
        ...current,
        x: Math.round(clamp(drag.startX + dx, 4, 96) * 10) / 10,
        y: Math.round(clamp(drag.startY + dy, 4, 96) * 10) / 10,
      },
    });
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const selectedItem = selectedId ? items[selectedId] : null;
  const selectedPhoto = topPhotos.find((p) => p.id === selectedId);
  const zValues = Object.values(items).map((i) => i.z);
  const maxZ = zValues.length ? Math.max(...zValues) : 1;
  const minZ = zValues.length ? Math.min(...zValues) : 1;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-[#fdfaf7] border border-sand-300 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        <div
          className="p-5 text-sand-50 flex items-center justify-between gap-3"
          style={{
            background: 'linear-gradient(135deg, #590907 0%, #8a1730 55%, #b33456 100%)',
          }}
        >
          <div>
            <h3 className="font-extrabold text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>استودیوی عکس‌ها</span>
            </h3>
            <p className="text-[11px] text-sand-100/85 mt-1 leading-relaxed">
              یه تم چیدمان انتخاب کن، عکس‌ها رو بکش و هر جا دوست داشتی بذار؛ اندازه و زاویه‌شون
              هم دست خودته.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition shrink-0"
            title="بستن"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Stage */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap gap-2">
              {PHOTO_LAYOUT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  disabled={topIdList.length === 0}
                  title={p.descriptionFa}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl border text-[11px] font-bold transition disabled:opacity-45 ${
                    preset === p.id
                      ? 'text-white border-transparent shadow-md'
                      : 'bg-white text-burgundy-900 border-rose-100 hover:border-rose-300 hover:bg-rose-50/60'
                  }`}
                  style={
                    preset === p.id
                      ? { background: 'linear-gradient(135deg, #8a1730, #c23d63)' }
                      : undefined
                  }
                >
                  <span>{p.emoji}</span>
                  <span>{p.titleFa}</span>
                </button>
              ))}
            </div>

            <div
              ref={stageRef}
              className="relative w-full mx-auto rounded-3xl overflow-hidden border border-rose-100 shadow-inner select-none"
              style={{
                aspectRatio: '4 / 3',
                background: theme.bgGradient || '#f7efe3',
                touchAction: 'none',
              }}
            >
              {topPhotos.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
                  <div className="w-12 h-12 rounded-2xl bg-white/80 shadow-sm flex items-center justify-center text-2xl mb-2">
                    🖼️
                  </div>
                  <div className="text-xs font-extrabold text-burgundy-900">
                    عکسی برای نمایش بالا انتخاب نشده
                  </div>
                  <p className="text-[11px] text-sage-700 mt-1 max-w-xs leading-relaxed">
                    از لیست کنار، عکس‌هایی که می‌خوای کنار متن دیده بشن رو روشن کن.
                  </p>
                </div>
              )}
              {topPhotos.map((photo) => {
                const item = items[photo.id];
                if (!item) return null;
                const isSelected = selectedId === photo.id;
                const heart = preset === 'hearts';
                return (
                  <div
                    key={photo.id}
                    onPointerDown={(e) => startDrag(e, photo.id)}
                    onPointerMove={moveDrag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    className={`absolute overflow-hidden cursor-grab active:cursor-grabbing ${
                      isSelected ? 'ring-2 ring-[#c23d63] ring-offset-2' : ''
                    }`}
                    style={{
                      left: `${item.x}%`,
                      top: `${item.y}%`,
                      width: `${item.w}%`,
                      zIndex: item.z,
                      transform: `translate(-50%, -50%) rotate(${item.rot}deg)`,
                      aspectRatio: heart ? '1 / 1' : preset === 'circles' ? '1 / 1' : '4 / 5',
                      ...(heart
                        ? {
                            borderRadius: 0,
                            background: 'transparent',
                            padding: 0,
                            boxShadow: 'none',
                            WebkitMaskImage: HEART_MASK,
                            maskImage: HEART_MASK,
                            WebkitMaskSize: '100% 100%',
                            maskSize: '100% 100%',
                            WebkitMaskRepeat: 'no-repeat',
                            maskRepeat: 'no-repeat',
                          }
                        : {
                            borderRadius:
                              preset === 'circles' ? '9999px' : preset === 'polaroid' ? '6px' : '14px',
                            background: preset === 'polaroid' ? '#ffffff' : undefined,
                            padding: preset === 'polaroid' ? '4px 4px 16px' : undefined,
                            boxShadow: '0 10px 24px rgba(0,0,0,0.20)',
                          }),
                      touchAction: 'none',
                    }}
                  >
                    <img
                      src={photo.src}
                      alt={photo.label}
                      draggable={false}
                      className="w-full h-full object-cover pointer-events-none"
                      style={{
                        borderRadius: heart
                          ? 0
                          : preset === 'circles'
                          ? '9999px'
                          : preset === 'polaroid'
                          ? '3px'
                          : '10px',
                      }}
                    />
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-sage-600 text-center">
              عکس‌ها را بکش و جابه‌جا کن؛ برای تنظیم دقیق‌تر، عکس را انتخاب کن.
            </p>

            {/* Placement manager */}
            <div className="p-3.5 rounded-3xl border border-rose-100 bg-gradient-to-bl from-[#fff5f7] via-white to-[#fdf9f0] space-y-2.5">
              <div>
                <h4 className="text-xs font-extrabold text-burgundy">عکس‌ها کجا دیده بشن؟</h4>
                <p className="text-[10px] text-sage-600 mt-1 leading-relaxed">
                  هر عکس می‌تونه بالا کنار متن باشه، توی آلبوم پایین، یا هر دو؛ هر کدوم رو
                  نخواستی خاموشش کن.
                </p>
              </div>
              <div className="space-y-2">
                {photos.map((photo) => {
                  const inTop = topIds.includes(photo.id);
                  const inAlbum = albumIds.includes(photo.id);
                  return (
                    <div
                      key={photo.id}
                      className="flex items-center gap-2 p-2 rounded-2xl bg-white border border-rose-100/80 shadow-sm"
                    >
                      <img
                        src={photo.src}
                        alt={photo.label}
                        className="w-9 h-9 object-cover shrink-0 rounded-xl"
                      />
                      <span className="text-[11px] font-bold text-burgundy-900 flex-1 truncate">
                        {photo.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => onTogglePlacement(photo.id, 'top', !inTop)}
                        className={`px-2.5 py-1.5 rounded-full text-[10px] font-bold border transition ${
                          inTop
                            ? 'bg-[#b33456] text-white border-transparent shadow-sm'
                            : 'bg-white text-burgundy-800 border-sand-300 hover:bg-rose-50'
                        }`}
                      >
                        بالای کارت
                      </button>
                      <button
                        type="button"
                        onClick={() => onTogglePlacement(photo.id, 'album', !inAlbum)}
                        className={`px-2.5 py-1.5 rounded-full text-[10px] font-bold border transition ${
                          inAlbum
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                            : 'bg-white text-burgundy-800 border-sand-300 hover:bg-emerald-50'
                        }`}
                      >
                        آلبوم پایین
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="lg:col-span-5 space-y-4">
            {!selectedItem || !selectedPhoto ? (
              <div className="p-6 rounded-3xl bg-gradient-to-bl from-[#fff5f7] to-white border border-rose-100 text-center">
                <div className="text-2xl mb-1.5">🎯</div>
                <div className="text-xs font-extrabold text-burgundy-900">
                  یه عکس رو از بالا انتخاب کن
                </div>
                <p className="text-[11px] text-sage-600 mt-1 leading-relaxed">
                  بعد از روشن کردن «بالای کارت»، می‌تونی جای دقیق، اندازه و زاویه‌ش رو تنظیم کنی.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-3xl bg-white border border-rose-100 shadow-sm space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-2xl overflow-hidden border border-rose-100 shrink-0 shadow-sm">
                    <img src={selectedPhoto.src} alt="" className="w-full h-full object-cover" />
                  </span>
                  <div>
                    <div className="text-[10px] font-bold text-sage-600">در حال ویرایش</div>
                    <div className="text-xs font-extrabold text-burgundy-900">
                      {selectedPhoto.label}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-burgundy-800 mb-1.5">
                    <span className="flex items-center gap-1">
                      <Move className="w-3.5 h-3.5" />
                      موقعیت روی کادر
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-50 text-[#8a1730] font-mono">
                      {Math.round(selectedItem.x)}% ، {Math.round(selectedItem.y)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-[10px] font-bold text-sage-600">
                      افقی
                      <input
                        type="range"
                        min={4}
                        max={96}
                        step={1}
                        value={selectedItem.x}
                        onChange={(e) =>
                          updateItem(selectedPhoto.id, { x: Number(e.target.value) })
                        }
                        className="w-full accent-[#b33456] mt-1"
                      />
                    </label>
                    <label className="text-[10px] font-bold text-sage-600">
                      عمودی
                      <input
                        type="range"
                        min={4}
                        max={96}
                        step={1}
                        value={selectedItem.y}
                        onChange={(e) =>
                          updateItem(selectedPhoto.id, { y: Number(e.target.value) })
                        }
                        className="w-full accent-[#b33456] mt-1"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-burgundy-800 mb-1">
                    <span className="flex items-center gap-1">
                      <Maximize2 className="w-3.5 h-3.5" />
                      اندازه
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-50 text-[#8a1730] font-mono">
                      {Math.round(selectedItem.w)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={75}
                    step={1}
                    value={selectedItem.w}
                    onChange={(e) =>
                      updateItem(selectedPhoto.id, { w: Number(e.target.value) })
                    }
                    className="w-full accent-[#b33456]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-burgundy-800 mb-1">
                    <span className="flex items-center gap-1">
                      <RotateCw className="w-3.5 h-3.5" />
                      زاویه چرخش
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-50 text-[#8a1730] font-mono">
                      {selectedItem.rot}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={selectedItem.rot}
                    onChange={(e) =>
                      updateItem(selectedPhoto.id, { rot: Number(e.target.value) })
                    }
                    className="w-full accent-[#b33456]"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateItem(selectedPhoto.id, { z: maxZ + 1 })}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#8a1730] text-[11px] font-bold transition"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>بیاور جلو</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateItem(selectedPhoto.id, { z: minZ - 1 })}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#8a1730] text-[11px] font-bold transition"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>ببر عقب</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="w-full px-3 py-2 rounded-xl border border-rose-100 hover:bg-rose-50 text-sage-700 text-[11px] font-bold transition"
                >
                  بازنشانی به چیدمان «
                  {PHOTO_LAYOUT_PRESETS.find((p) => p.id === preset)?.titleFa}»
                </button>
              </div>
            )}

            <div className="p-3.5 rounded-3xl bg-gradient-to-bl from-[#fff5f7] to-[#fdf9f0] border border-rose-100 text-[11px] text-sage-700 leading-relaxed">
              <span className="font-bold text-[#8a1730]">یه نکته:</span> همین چیدمان دقیقاً توی
              پیش‌نمایش، فایل HTML و لینک اشتراک‌گذاری نمایش داده می‌شه.
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-rose-100 bg-[#fdfaf7] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-7 py-2.5 rounded-2xl text-sand-50 text-xs font-bold transition shadow-md hover:brightness-110"
            style={{ background: 'linear-gradient(135deg, #8a1730, #c23d63)' }}
          >
            ذخیره و بستن
          </button>
        </div>
      </div>
    </div>
  );
};
