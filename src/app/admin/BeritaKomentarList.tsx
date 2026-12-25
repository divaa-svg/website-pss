'use client';

import React from 'react';
import { BeritaKomentarRow } from './beritaImageUtils';

interface BeritaKomentarListProps {
  beritaId: number;
  komentarList: BeritaKomentarRow[];
  onHapusKomentar: (komentarIdx: number) => void;
}

export default function BeritaKomentarList({
  beritaId,
  komentarList,
  onHapusKomentar,
}: BeritaKomentarListProps) {
  return (
    <div className="bg-slate-900 border border-slate-800 p-3 space-y-2">
      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
        Komentar Pengunjung ({komentarList.length})
      </div>

      {komentarList.length === 0 ? (
        <p className="text-xs text-slate-500">Belum ada komentar pada berita ini.</p>
      ) : (
        <div className="space-y-2">
          {komentarList.map((komen, idx) => (
            <div
              key={`${beritaId}-komen-${idx}`}
              className="bg-slate-950 border border-slate-800 px-3 py-2 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-sky-300">{komen.nama}</div>
                <p className="text-xs text-slate-300 mt-0.5 break-words">{komen.isi}</p>
              </div>
              <button
                type="button"
                onClick={() => onHapusKomentar(idx)}
                className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold px-2.5 py-1 uppercase shrink-0 rounded-none"
              >
                Hapus
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
