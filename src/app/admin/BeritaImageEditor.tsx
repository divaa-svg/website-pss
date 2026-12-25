'use client';

import React, { useRef, useState } from 'react';
import { clamp, CropAspectOption } from './beritaImageUtils';

interface BeritaImageEditorProps {
  editingLabel: string;
  editorSourceUrl: string;
  editorImgSize: { w: number; h: number };
  onSetEditorImgSize: (size: { w: number; h: number }) => void;
  zoom: number;
  onChangeZoom: (nextZoom: number) => void;
  rotation: number;
  onChangeRotation: (nextRotation: number) => void;
  flipH: boolean;
  onToggleFlipH: () => void;
  flipV: boolean;
  onToggleFlipV: () => void;
  aspectRatio: CropAspectOption;
  onChangeAspectRatio: (nextAspect: CropAspectOption) => void;
  pan: { x: number; y: number };
  onChangePan: (nextPan: { x: number; y: number }) => void;
  onResetTransform: () => void;
  onClose: () => void;
  applyingEdit: boolean;
  onApply: (boxSize: { boxW: number; boxH: number }) => void | Promise<void>;
}

export default function BeritaImageEditor({
  editingLabel,
  editorSourceUrl,
  editorImgSize,
  onSetEditorImgSize,
  zoom,
  onChangeZoom,
  rotation,
  onChangeRotation,
  flipH,
  onToggleFlipH,
  flipV,
  onToggleFlipV,
  aspectRatio,
  onChangeAspectRatio,
  pan,
  onChangePan,
  onResetTransform,
  onClose,
  applyingEdit,
  onApply,
}: BeritaImageEditorProps) {
  const [isDraggingPan, setIsDraggingPan] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const previewBoxRef = useRef<HTMLDivElement | null>(null);

  const getBounds = (targetZoom: number) => {
    const boxRect = previewBoxRef.current?.getBoundingClientRect();
    const boxW = Math.max(120, boxRect?.width || 400);
    const boxH = Math.max(120, boxRect?.height || 260);
    const natW = editorImgSize.w || 1200;
    const natH = editorImgSize.h || 800;
    const rotW = rotation % 180 !== 0 ? natH : natW;
    const rotH = rotation % 180 !== 0 ? natW : natH;
    const baseScale = Math.min(boxW / rotW, boxH / rotH);
    const maxX = Math.max(0, (rotW * baseScale * targetZoom - boxW) / 2);
    const maxY = Math.max(0, (rotH * baseScale * targetZoom - boxH) / 2);
    return { boxW, boxH, maxX, maxY };
  };

  const isRotated90or270 = rotation % 180 !== 0;
  const displayAspect =
    aspectRatio === 'free'
      ? editorImgSize.w > 0 && editorImgSize.h > 0
        ? isRotated90or270
          ? `${editorImgSize.h} / ${editorImgSize.w}`
          : `${editorImgSize.w} / ${editorImgSize.h}`
        : '16 / 9'
      : aspectRatio.replace(':', ' / ');

  return (
    <div className="bg-slate-950 border border-sky-500/50 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 block">
            Studio Edit Gambar (Crop, Zoom, Geser, Putar, Balik)
          </span>
          <span className="text-xs font-semibold text-white">{editingLabel}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-slate-400 hover:text-white px-2 py-1 border border-slate-700"
        >
          Tutup Editor
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-slate-400 mr-1">Rasio Crop:</span>
        {(['free', '16:9', '4:3', '1:1'] as CropAspectOption[]).map((ratio) => (
          <button
            key={ratio}
            type="button"
            onClick={() => {
              onChangeAspectRatio(ratio);
              onChangePan({ x: 0, y: 0 });
            }}
            className={`text-[11px] font-bold px-2.5 py-1 border ${
              aspectRatio === ratio
                ? 'bg-yellow-400 text-slate-950 border-yellow-400'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
            }`}
          >
            {ratio === 'free' ? 'Asli / Bebas' : ratio}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onChangeRotation((rotation + 270) % 360)}
          className="bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold px-2.5 py-1.5 border border-slate-700"
        >
          Putar Kiri (-90°)
        </button>
        <button
          type="button"
          onClick={() => onChangeRotation((rotation + 90) % 360)}
          className="bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold px-2.5 py-1.5 border border-slate-700"
        >
          Putar Kanan (+90°)
        </button>
        <button
          type="button"
          onClick={onToggleFlipH}
          className={`text-[11px] font-bold px-2.5 py-1.5 border ${
            flipH
              ? 'bg-sky-600 text-white border-sky-500'
              : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
          }`}
        >
          Balik Horizontal
        </button>
        <button
          type="button"
          onClick={onToggleFlipV}
          className={`text-[11px] font-bold px-2.5 py-1.5 border ${
            flipV
              ? 'bg-sky-600 text-white border-sky-500'
              : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
          }`}
        >
          Balik Vertikal
        </button>
        <button
          type="button"
          onClick={onResetTransform}
          className="bg-slate-900 hover:bg-slate-800 text-amber-300 text-[11px] font-bold px-2.5 py-1.5 border border-slate-700"
        >
          Atur Ulang
        </button>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] text-slate-300">
          <span>Zoom / Perbesaran</span>
          <span className="font-mono text-yellow-400">{zoom.toFixed(2)}x</span>
        </div>
        <input
          type="range"
          min={1}
          max={3}
          step={0.05}
          value={zoom}
          onChange={(e) => {
            const nextZoom = Number(e.target.value);
            onChangeZoom(nextZoom);
            const { maxX, maxY } = getBounds(nextZoom);
            onChangePan({
              x: clamp(pan.x, -maxX, maxX),
              y: clamp(pan.y, -maxY, maxY),
            });
          }}
          className="w-full accent-yellow-400 cursor-pointer"
        />
        <p className="text-[10px] text-slate-400">
          Tip: Perbesar (zoom) lalu geser/drag gambar untuk memilih bagian yang ingin dipertahankan.
        </p>
      </div>

      <div className="flex justify-center bg-slate-900/90 border border-slate-800 p-3">
        <div
          ref={previewBoxRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setIsDraggingPan(true);
            dragStartRef.current = {
              x: e.clientX,
              y: e.clientY,
              panX: pan.x,
              panY: pan.y,
            };
          }}
          onPointerMove={(e) => {
            if (!isDraggingPan || !dragStartRef.current) return;
            const { maxX, maxY } = getBounds(zoom);
            const dx = e.clientX - dragStartRef.current.x;
            const dy = e.clientY - dragStartRef.current.y;
            onChangePan({
              x: clamp(dragStartRef.current.panX + dx, -maxX, maxX),
              y: clamp(dragStartRef.current.panY + dy, -maxY, maxY),
            });
          }}
          onPointerUp={() => {
            setIsDraggingPan(false);
            dragStartRef.current = null;
          }}
          onPointerCancel={() => {
            setIsDraggingPan(false);
            dragStartRef.current = null;
          }}
          style={{ aspectRatio: displayAspect }}
          className="relative w-full max-w-md max-h-72 overflow-hidden bg-black border-2 border-dashed border-yellow-400/80 cursor-grab active:cursor-grabbing select-none touch-none flex items-center justify-center"
        >
          <img
            src={editorSourceUrl}
            alt="Pratinjau Edit"
            crossOrigin="anonymous"
            onLoad={(e) =>
              onSetEditorImgSize({
                w: e.currentTarget.naturalWidth,
                h: e.currentTarget.naturalHeight,
              })
            }
            draggable={false}
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) rotate(${rotation}deg) scale(${
                zoom * (flipH ? -1 : 1)
              }, ${zoom * (flipV ? -1 : 1)})`,
              transformOrigin: 'center center',
            }}
            className="w-full h-full object-contain pointer-events-none transition-transform duration-75"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-4 py-2"
        >
          Batal
        </button>
        <button
          type="button"
          disabled={applyingEdit}
          onClick={() => {
            const { boxW, boxH } = getBounds(zoom);
            onApply({ boxW, boxH });
          }}
          className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold px-4 py-2 uppercase disabled:opacity-60"
        >
          {applyingEdit ? 'Memproses...' : 'Terapkan Edit Gambar'}
        </button>
      </div>
    </div>
  );
}
