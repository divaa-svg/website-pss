'use client';

import React from 'react';
import { pssData } from '@/data/pssData';

interface SrawungViewProps {
  onOpenKontak: () => void;
}

export default function SrawungView({ onOpenKontak }: SrawungViewProps) {
  return (
    <div className="fade-in bg-white p-4 sm:p-8 shadow-sm border border-slate-200">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="border-b border-slate-200 pb-4">
          <span className="text-xs font-bold text-sky-600 uppercase tracking-widest">
            Silaturahmi &amp; Diskusi
          </span>
          <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 mt-1 font-heading">
            {pssData.srawung.judul}
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
          {pssData.srawung.deskripsi}
        </p>
        <div className="bg-slate-50 border border-slate-200 p-5 border-l-4 border-l-yellow-400">
          <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-800 mb-3">
            Yang Bisa Dilakukan Saat Srawung
          </h3>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
            {pssData.srawung.kegiatan.map((k, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <i className="fas fa-check text-sky-600 mt-1 text-xs"></i>
                <span>{k}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-slate-600 italic">{pssData.srawung.catatan}</p>
        <div className="flex flex-wrap gap-3">
          <a
            href={pssData.info.mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="bg-slate-900 hover:bg-slate-800 text-yellow-400 text-xs font-bold uppercase px-5 py-2.5 transition"
          >
            <i className="fas fa-map-marked-alt mr-1.5"></i> Lokasi Sekretariat
          </a>
          <button
            type="button"
            onClick={onOpenKontak}
            className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold uppercase px-5 py-2.5 transition"
          >
            <i className="fab fa-whatsapp mr-1.5"></i> Hubungi Narahubung
          </button>
        </div>
      </div>
    </div>
  );
}
