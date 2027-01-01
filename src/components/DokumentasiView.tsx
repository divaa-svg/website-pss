'use client';

import React from 'react';
import { DokumentasiItem } from '@/data/pssData';

interface DokumentasiViewProps {
  items: DokumentasiItem[];
  loading: boolean;
  onZoomItem: (item: DokumentasiItem) => void;
}

export default function DokumentasiView({
  items,
  loading,
  onZoomItem,
}: DokumentasiViewProps) {
  return (
    <div className="space-y-6 fade-in">
      <div className="bg-white p-4 sm:p-6 shadow-sm border border-slate-200">
        <h1 className="text-xl sm:text-2xl font-bold font-heading text-slate-900 mb-2">
          Dokumentasi &amp; Galeri PSS
        </h1>
        <p className="text-xs sm:text-sm text-slate-600">
          Dokumentasi kegiatan penelusuran goa, ekspedisi ilmiah, dan riset kawasan karst oleh
          Pacitan Speleology Society.
        </p>
      </div>
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <div className="w-10 h-10 border-4 border-slate-200 border-t-sky-500 rounded-full animate-spin"></div>
          <p className="text-xs font-semibold text-slate-500 uppercase">Memuat foto galeri...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white overflow-hidden shadow-sm border border-slate-200 hover:shadow-lg transition"
            >
              <img
                src={item.gambar}
                alt={item.judul}
                onClick={() => onZoomItem(item)}
                className="w-full h-48 object-cover cursor-pointer hover:scale-105 transition duration-300 ease-out"
              />
              <div className="p-4">
                <span className="text-[10px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 uppercase">
                  {item.kategori}
                </span>
                <h3 className="font-bold text-slate-900 text-sm mt-2 mb-1">{item.judul}</h3>
                <p className="text-xs text-slate-500">{item.tanggal}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
