'use client';

import React, { useMemo } from 'react';
import type { MitraItem } from '@/data/pssData';

interface MitraViewProps {
  items: MitraItem[];
  loading: boolean;
}

export default function MitraView({ items, loading }: MitraViewProps) {
  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) =>
      a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' })
    );
  }, [items]);

  return (
    <div className="fade-in bg-white p-4 sm:p-6 shadow-sm border border-slate-200">
      <div className="border-b border-slate-200 pb-3 mb-4">
        <span className="text-[10px] font-bold text-sky-600 uppercase tracking-widest">
          Komunitas &amp; Kolaborasi
        </span>
        <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 mt-0.5 font-heading">
          Jaringan PSS
        </h2>
        <p className="text-xs text-slate-600 mt-1">
          Daftar organisasi, mapala, dan instansi yang pernah menggandeng Pacitan Speleology
          Society dalam kegiatan.
        </p>
      </div>

      {loading ? (
        <p className="text-xs text-slate-500 py-6 text-center">Memuat daftar jaringan...</p>
      ) : sortedItems.length === 0 ? (
        <p className="text-xs text-slate-500 py-6 text-center">
          Belum ada data jaringan yang terdaftar.
        </p>
      ) : (
        <ol className="divide-y divide-slate-200 border border-slate-200 bg-slate-50/60 text-xs sm:text-sm text-slate-800">
          {sortedItems.map((item, idx) => (
            <li
              key={`${item.nama}-${idx}`}
              className="flex items-baseline gap-3 px-3.5 py-2 hover:bg-slate-100/80 transition"
            >
              <span className="text-xs font-bold text-slate-400 w-5 shrink-0 tabular-nums">
                {idx + 1}.
              </span>
              <span className="font-semibold text-slate-900">{item.nama}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
