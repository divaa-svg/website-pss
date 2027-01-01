'use client';

import React from 'react';
import { BeritaItem } from '@/data/pssData';
import InstagramSlider from './InstagramSlider';

interface BeritaViewProps {
  items: BeritaItem[];
  onOpenDetailBerita: (id: number) => void;
  getBeritaImages: (item: BeritaItem) => string[];
}

export default function BeritaView({
  items,
  onOpenDetailBerita,
  getBeritaImages,
}: BeritaViewProps) {
  return (
    <div className="fade-in bg-white p-4 sm:p-8 shadow-sm border border-slate-200">
      <div className="border-b border-slate-200 pb-4 mb-6">
        <span className="text-xs font-bold text-sky-600 uppercase tracking-widest">
          Informasi &amp; Jurnal
        </span>
        <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 mt-1 font-heading">
          Berita &amp; Laporan Kegiatan PSS
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {items.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between"
          >
            <div>
              <InstagramSlider
                images={getBeritaImages(item)}
                alt={item.judul}
                className="w-full h-48"
                autoSlide
                intervalMs={3600}
                onImageClick={() => onOpenDetailBerita(item.id)}
              />
              <div className="p-4 sm:p-5">
                <div className="text-[11px] text-slate-500 mb-2">{item.tanggal}</div>
                <h3
                  onClick={() => onOpenDetailBerita(item.id)}
                  className="font-bold text-slate-900 text-base sm:text-lg mb-2 hover:text-sky-600 cursor-pointer leading-snug"
                >
                  {item.judul}
                </h3>
                <p className="text-slate-600 text-xs line-clamp-3 mb-4">{item.ringkasan}</p>
              </div>
            </div>
            <div className="p-4 sm:p-5 pt-0">
              <button
                type="button"
                onClick={() => onOpenDetailBerita(item.id)}
                className="w-full text-center bg-slate-900 hover:bg-yellow-400 hover:text-slate-900 text-white font-bold text-xs uppercase py-2.5 transition"
              >
                Baca Selengkapnya &rarr;
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
