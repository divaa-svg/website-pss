'use client';

import { useEffect, useRef, useState } from 'react';

interface InstagramSliderProps {
  images: string[];
  alt: string;
  className?: string;
  autoSlide?: boolean;
  intervalMs?: number;
  onImageClick?: (url: string, index: number) => void;
}

export default function InstagramSlider({
  images,
  alt,
  className = 'w-full h-64 sm:h-80',
  autoSlide = true,
  intervalMs = 3500,
  onImageClick,
}: InstagramSliderProps) {
  const validImages = images.filter(Boolean);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const total = validImages.length;

  useEffect(() => {
    setCurrent(0);
  }, [total]);

  useEffect(() => {
    if (!autoSlide || paused || total <= 1) return;

    const timer = window.setInterval(() => {
      setCurrent((prev) => (prev + 1) % total);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [autoSlide, paused, total, intervalMs]);

  if (total === 0) return null;

  const goPrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrent((prev) => (prev - 1 + total) % total);
  };

  const goNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrent((prev) => (prev + 1) % total);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setPaused(true);
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;

    if (startX !== null && endX !== null) {
      const diff = startX - endX;
      if (Math.abs(diff) > 40) {
        if (diff > 0) {
          goNext();
        } else {
          goPrev();
        }
      }
    }

    setPaused(false);
  };

  return (
    <div
      className={`relative overflow-hidden select-none bg-slate-900 ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="flex h-full transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {validImages.map((src, idx) => (
          <div key={`${src}-${idx}`} className="w-full h-full shrink-0">
            <img
              src={src}
              alt={`${alt} (${idx + 1}/${total})`}
              onClick={() => onImageClick?.(src, idx)}
              className={`w-full h-full object-cover ${onImageClick ? 'cursor-pointer' : ''}`}
              draggable={false}
            />
          </div>
        ))}
      </div>

      {total > 1 && (
        <>
          <div className="absolute top-2.5 right-2.5 bg-slate-950/75 text-white text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-sm">
            {current + 1} / {total}
          </div>

          <button
            type="button"
            onClick={goPrev}
            aria-label="Gambar sebelumnya"
            className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-950/65 hover:bg-slate-950/90 text-white items-center justify-center text-xs transition"
          >
            &lsaquo;
          </button>

          <button
            type="button"
            onClick={goNext}
            aria-label="Gambar berikutnya"
            className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-950/65 hover:bg-slate-950/90 text-white items-center justify-center text-xs transition"
          >
            &rsaquo;
          </button>

          <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5">
            {validImages.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrent(idx);
                }}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === current ? 'w-4 bg-yellow-400' : 'w-1.5 bg-white/70 hover:bg-white'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
