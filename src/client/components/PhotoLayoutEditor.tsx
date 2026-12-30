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
  getConfigPhotos,
  isAllowedPhotoPreset,
  syncPhotoLayout,
} from '../../shared/presets/photoLayoutPresets';

interface PhotoLayoutEditorProps {
  open: boolean;
  onClose: () => void;
  config: InvitationConfig;
  theme: ThemePalette;
  onChangeLayout: (layout: PhotoLayoutConfig) => void;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const PhotoLayoutEditor: React.FC<PhotoLayoutEditorProps> = ({
  open,
  onClose,
  config,
  theme,
  onChangeLayout,
}) => {
  const photos = useMemo(() => getConfigPhotos(config), [config]);
  const photoIds = useMemo(() => photos.map((p) => p.id), [photos]);
  const preset = isAllowedPhotoPreset(config.photoLayout?.preset)
    ? (config.photoLayout!.preset as string)
    : 'classic';

  const layout = useMemo(
    () => syncPhotoLayout(config.photoLayout, photoIds, preset),
    [config.photoLayout, photoIds, preset]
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
      prev && photoIds.includes(prev) ? prev : photoIds[0] || null
    );
  }, [open, photoIds]);

  if (!open) return null;

  const emitItems = (nextItems: Record<string, PhotoLayoutItem>) => {
    onChangeLayout({ preset, items: nextItems });
  };

  const applyPreset = (presetId: string) => {
    const nextItems = buildLayoutItems(presetId, photoIds);
    onChangeLayout({ preset: presetId, items: nextItems });
    setSelectedId(photoIds[0] || null);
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
    if ((e.target as HTMLElement).closest('.photo-controls')) return;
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
  const selectedPhoto = photos.find((p) => p.id === selectedId);
  const zValues = Object.values(items).map((i) => i.z);
  const maxZ = zValues.length ? Math.max(...zValues) : 1;
  const minZ = zValues.length ? Math.min(...zValues) : 1;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-sand-50 border border-sand-300 rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="p-5 bg-burgundy text-sand-50 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>چیدمان و ویرایش عکس‌ها</span>
            </h3>
            <p className="text-[11px] text-sand-200/85 mt-1">
              تم چیدمان را انتخاب کن، عکس‌ها را با انگشت یا موس جابه‌جا کن و اندازه و زاویه‌شان را
              تغییر بده.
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
          {/* Live layout canvas */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap gap-2 mb-3">
              {PHOTO_LAYOUT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  title={p.descriptionFa}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[11px] font-bold transition ${
                    preset === p.id
                      ? 'bg-burgundy text-sand-50 border-burgundy shadow-sm'
                      : 'bg-white text-burgundy-900 border-sand-300 hover:bg-sand-100'
                  }`}
                >
                  <span>{p.emoji}</span>
                  <span>{p.titleFa}</span>
                </button>
              ))}
            </div>

            <div
              ref={stageRef}
              className="relative w-full mx-auto rounded-3xl overflow-hidden border border-sand-300 shadow-inner select-none"
              style={{
                aspectRatio: '4 / 3',
                background: theme.bgGradient || '#f7efe3',
                touchAction: 'none',
              }}
            >
              {photos.map((photo) => {
                const item = items[photo.id];
                if (!item) return null;
                const isSelected = selectedId === photo.id;
                return (
                  <div
                    key={photo.id}
                    onPointerDown={(e) => startDrag(e, photo.id)}
                    onPointerMove={moveDrag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    className={`absolute overflow-hidden cursor-grab active:cursor-grabbing ${
                      isSelected ? 'ring-2 ring-burgundy ring-offset-2' : ''
                    }`}
                    style={{
                      left: `${item.x}%`,
                      top: `${item.y}%`,
                      width: `${item.w}%`,
                      zIndex: item.z,
                      transform: `translate(-50%, -50%) rotate(${item.rot}deg)`,
                      aspectRatio: preset === 'circles' ? '1 / 1' : '4 / 5',
                      borderRadius:
                        preset === 'circles' ? '9999px' : preset === 'polaroid' ? '6px' : '14px',
                      background: preset === 'polaroid' ? '#ffffff' : undefined,
                      padding: preset === 'polaroid' ? '4px 4px 16px' : undefined,
                      boxShadow: '0 10px 24px rgba(0,0,0,0.20)',
                      touchAction: 'none',
                    }}
                  >
                    <img
                      src={photo.src}
                      alt={photo.label}
                      draggable={false}
                      className="w-full h-full object-cover pointer-events-none"
                      style={{
                        borderRadius:
                          preset === 'circles' ? '9999px' : preset === 'polaroid' ? '3px' : '10px',
                      }}
                    />
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-sage-600 text-center mt-3">
              عکس‌ها را بکش و جابه‌جا کن؛ برای تنظیم دقیق‌تر، عکس را انتخاب کن.
            </p>
          </div>

          {/* Controls */}
          <div className="lg:col-span-5 space-y-4">
            {!selectedItem || !selectedPhoto ? (
              <div className="p-6 rounded-2xl bg-white border border-dashed border-sage/50 text-center text-xs text-sage-600">
                برای ویرایش، یک عکس را انتخاب کن.
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-white border border-sand-300 space-y-4">
                <div className="flex items-center gap-2 text-xs font-extrabold text-burgundy">
                  <span className="w-9 h-9 rounded-xl overflow-hidden border border-sand-200 shrink-0">
                    <img src={selectedPhoto.src} alt="" className="w-full h-full object-cover" />
                  </span>
                  <span>{selectedPhoto.label}</span>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-burgundy-800 mb-1.5">
                    <span className="flex items-center gap-1">
                      <Move className="w-3.5 h-3.5" />
                      موقعیت
                    </span>
                    <span className="text-sage-600 font-mono">
                      X {Math.round(selectedItem.x)}% • Y {Math.round(selectedItem.y)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-[10px] font-bold text-sage-600">
                      افقی (X)
                      <input
                        type="range"
                        min={4}
                        max={96}
                        step={1}
                        value={selectedItem.x}
                        onChange={(e) =>
                          updateItem(selectedPhoto.id, { x: Number(e.target.value) })
                        }
                        className="w-full accent-burgundy mt-1"
                      />
                    </label>
                    <label className="text-[10px] font-bold text-sage-600">
                      عمودی (Y)
                      <input
                        type="range"
                        min={4}
                        max={96}
                        step={1}
                        value={selectedItem.y}
                        onChange={(e) =>
                          updateItem(selectedPhoto.id, { y: Number(e.target.value) })
                        }
                        className="w-full accent-burgundy mt-1"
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
                    <span className="text-sage-600 font-mono">{Math.round(selectedItem.w)}%</span>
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
                    className="w-full accent-burgundy"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-burgundy-800 mb-1">
                    <span className="flex items-center gap-1">
                      <RotateCw className="w-3.5 h-3.5" />
                      زاویه چرخش
                    </span>
                    <span className="text-sage-600 font-mono">{selectedItem.rot}°</span>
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
                    className="w-full accent-burgundy"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateItem(selectedPhoto.id, { z: maxZ + 1 })}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sand-100 hover:bg-sand-200 text-burgundy text-[11px] font-bold transition"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>بیاور جلو</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateItem(selectedPhoto.id, { z: minZ - 1 })}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sand-100 hover:bg-sand-200 text-burgundy text-[11px] font-bold transition"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>ببر عقب</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="w-full px-3 py-2 rounded-xl border border-sage/40 hover:bg-sand-100 text-sage-700 text-[11px] font-bold transition"
                >
                  بازنشانی به چیدمان «{PHOTO_LAYOUT_PRESETS.find((p) => p.id === preset)?.titleFa}»
                </button>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-sand-100 border border-sand-200 text-[11px] text-sage-700 leading-relaxed">
              <div className="flex flex-wrap gap-1.5 mb-2">
                {photos.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${
                      selectedId === p.id
                        ? 'bg-burgundy text-sand-50 border-burgundy'
                        : 'bg-white text-burgundy-900 border-sand-300 hover:bg-sand-50'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              همین چیدمان دقیقاً توی فایل نهایی و لینک اشتراک‌گذاری هم نمایش داده می‌شود.
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-sand-200 bg-sand-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-burgundy text-sand-50 hover:bg-burgundy-600 text-xs font-bold transition"
          >
            ذخیره و بستن
          </button>
        </div>
      </div>
    </div>
  );
};
