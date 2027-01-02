'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { BeritaItem, Komentar } from '@/data/pssData';
import Modal from './Modal';
import InstagramSlider from './InstagramSlider';

const STORAGE_KEY_KOMENTAR = 'pss_own_komentar_map';

function bacaOwnKomentarMap(): Record<string, string[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_KOMENTAR);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function simpanOwnKomentarMap(map: Record<string, string[]>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_KOMENTAR, JSON.stringify(map));
  } catch {
    // abaikan jika storage penuh/diblokir
  }
}

function formatIsiBerita(rawIsi: string): string {
  const trimmed = (rawIsi || '').trim();
  if (!trimmed) return '';

  if (/<(p|br|div|ul|ol|li|h[1-6]|blockquote)\b/i.test(trimmed)) {
    return trimmed;
  }

  const paragraphs = trimmed
    .split(/\r?\n\s*\r?\n|\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return paragraphs.map((p) => `<p class="mb-4 last:mb-0">${p}</p>`).join('');
}

interface BeritaDetailModalProps {
  berita: BeritaItem | null;
  onClose: () => void;
  onUpdateKomentar: (beritaId: number, updatedKomentar: Komentar[]) => void;
  getBeritaImages: (item: BeritaItem) => string[];
}

export default function BeritaDetailModal({
  berita,
  onClose,
  onUpdateKomentar,
  getBeritaImages,
}: BeritaDetailModalProps) {
  const [namaPengirim, setNamaPengirim] = useState('');
  const [isiKomentar, setIsiKomentar] = useState('');
  const [ownKomentarMap, setOwnKomentarMap] = useState<Record<string, string[]>>({});
  const [editingKomentarIdx, setEditingKomentarIdx] = useState<number | null>(null);
  const [editNamaKomentar, setEditNamaKomentar] = useState('');
  const [editIsiKomentar, setEditIsiKomentar] = useState('');

  useEffect(() => {
    setOwnKomentarMap(bacaOwnKomentarMap());
  }, []);

  useEffect(() => {
    setEditingKomentarIdx(null);
    setEditNamaKomentar('');
    setEditIsiKomentar('');
  }, [berita?.id]);

  const handleKirimKomentar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!berita || !namaPengirim.trim() || !isiKomentar.trim()) return;

    const namaClean = namaPengirim.trim();
    const isiClean = isiKomentar.trim();
    const komentarBaru: Komentar = { nama: namaClean, isi: isiClean, balasan: null };
    const updatedKomentar = [...berita.komentar, komentarBaru];

    const keyBerita = String(berita.id);
    const tokenKomentar = `${namaClean}::${isiClean}`;
    setOwnKomentarMap((prev) => {
      const next = {
        ...prev,
        [keyBerita]: [...(prev[keyBerita] || []), tokenKomentar],
      };
      simpanOwnKomentarMap(next);
      return next;
    });

    onUpdateKomentar(berita.id, updatedKomentar);
    setNamaPengirim('');
    setIsiKomentar('');

    await supabase.from('berita').update({ komentar: updatedKomentar }).eq('id', berita.id);
  };

  const mulaiEditKomentar = (idx: number, k: Komentar) => {
    setEditingKomentarIdx(idx);
    setEditNamaKomentar(k.nama);
    setEditIsiKomentar(k.isi);
  };

  const batalEditKomentar = () => {
    setEditingKomentarIdx(null);
    setEditNamaKomentar('');
    setEditIsiKomentar('');
  };

  const simpanEditKomentar = async (e: React.FormEvent, idx: number) => {
    e.preventDefault();
    if (!berita || !editNamaKomentar.trim() || !editIsiKomentar.trim()) return;

    const lama = berita.komentar[idx];
    const namaBaru = editNamaKomentar.trim();
    const isiBaru = editIsiKomentar.trim();
    const updatedKomentar = berita.komentar.map((item, i) =>
      i === idx ? { ...item, nama: namaBaru, isi: isiBaru } : item
    );

    if (lama) {
      const keyBerita = String(berita.id);
      const tokenLama = `${lama.nama}::${lama.isi}`;
      const tokenBaru = `${namaBaru}::${isiBaru}`;
      setOwnKomentarMap((prev) => {
        const currentTokens = [...(prev[keyBerita] || [])];
        const pos = currentTokens.indexOf(tokenLama);
        if (pos !== -1) {
          currentTokens[pos] = tokenBaru;
        } else {
          currentTokens.push(tokenBaru);
        }
        const next = { ...prev, [keyBerita]: currentTokens };
        simpanOwnKomentarMap(next);
        return next;
      });
    }

    onUpdateKomentar(berita.id, updatedKomentar);
    batalEditKomentar();

    await supabase.from('berita').update({ komentar: updatedKomentar }).eq('id', berita.id);
  };

  const hapusKomentar = async (idx: number) => {
    if (!berita) return;
    const target = berita.komentar[idx];
    const updatedKomentar = berita.komentar.filter((_, i) => i !== idx);

    if (target) {
      const keyBerita = String(berita.id);
      const tokenTarget = `${target.nama}::${target.isi}`;
      setOwnKomentarMap((prev) => {
        const currentTokens = [...(prev[keyBerita] || [])];
        const pos = currentTokens.indexOf(tokenTarget);
        if (pos !== -1) {
          currentTokens.splice(pos, 1);
        }
        const next = { ...prev, [keyBerita]: currentTokens };
        simpanOwnKomentarMap(next);
        return next;
      });
    }

    if (editingKomentarIdx === idx) {
      batalEditKomentar();
    }

    onUpdateKomentar(berita.id, updatedKomentar);

    await supabase.from('berita').update({ komentar: updatedKomentar }).eq('id', berita.id);
  };

  return (
    <Modal isOpen={Boolean(berita)} onClose={onClose} wide>
      {berita && (
        <div className="space-y-6">
          <div>
            <span className="bg-sky-100 text-sky-700 text-xs font-bold uppercase px-3 py-1 inline-block mb-3">
              {berita.kategori}
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 font-heading">
              {berita.judul}
            </h2>
            <p className="text-xs text-slate-500 mt-1">{berita.tanggal}</p>
          </div>
          <InstagramSlider
            images={getBeritaImages(berita)}
            alt={berita.judul}
            className="w-full h-64 sm:h-96"
            autoSlide
            intervalMs={3500}
          />
          <div
            className="text-slate-700 text-xs sm:text-sm leading-relaxed"
            dangerouslySetInnerHTML={{ __html: formatIsiBerita(berita.isiLengkap) }}
          />

          {berita.komentar.length > 0 && (
            <div className="space-y-2.5 border-t border-slate-200 pt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Saran &amp; Masukan ({berita.komentar.length})
              </h4>
              {berita.komentar.map((k, i) => {
                const ownTokens = ownKomentarMap[String(berita.id)] || [];
                const isOwnComment = ownTokens.includes(`${k.nama}::${k.isi}`);
                const isEditingComment = editingKomentarIdx === i;

                return (
                  <div key={i} className="bg-slate-50 border border-slate-200 p-3 space-y-2">
                    {isEditingComment ? (
                      <form onSubmit={(e) => simpanEditKomentar(e, i)} className="space-y-2">
                        <input
                          value={editNamaKomentar}
                          onChange={(e) => setEditNamaKomentar(e.target.value)}
                          placeholder="Nama Anda / Instansi"
                          required
                          className="w-full border border-slate-300 px-3 py-1.5 text-xs bg-white text-slate-800"
                        />
                        <textarea
                          value={editIsiKomentar}
                          onChange={(e) => setEditIsiKomentar(e.target.value)}
                          rows={2}
                          required
                          className="w-full border border-slate-300 px-3 py-1.5 text-xs bg-white text-slate-800"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] uppercase px-3 py-1 transition"
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={batalEditKomentar}
                            className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-[11px] uppercase px-3 py-1 transition"
                          >
                            Batal
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-bold text-slate-900">{k.nama}</div>
                          {isOwnComment && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => mulaiEditKomentar(i, k)}
                                className="text-[11px] font-bold text-sky-700 hover:text-sky-900 bg-sky-100 hover:bg-sky-200 px-2 py-0.5 transition"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => hapusKomentar(i)}
                                className="text-[11px] font-bold text-red-700 hover:text-red-900 bg-red-100 hover:bg-red-200 px-2 py-0.5 transition"
                              >
                                Hapus
                              </button>
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-slate-700 mt-0.5">{k.isi}</p>
                        {k.balasan && k.balasan.trim() && (
                          <div className="ml-3 pl-3 border-l-2 border-sky-600 bg-sky-50/90 px-3 py-2">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-800">
                              Balasan Admin PSS
                            </div>
                            <p className="text-xs text-slate-800 mt-0.5 whitespace-pre-line">
                              {k.balasan}
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <form onSubmit={handleKirimKomentar} className="bg-slate-100 p-4 space-y-3">
            <input
              value={namaPengirim}
              onChange={(e) => setNamaPengirim(e.target.value)}
              placeholder="Nama Anda / Instansi"
              required
              className="w-full border border-slate-300 px-3 py-2 text-xs bg-white text-slate-800"
            />
            <textarea
              value={isiKomentar}
              onChange={(e) => setIsiKomentar(e.target.value)}
              rows={3}
              placeholder="Tuliskan masukan atau saran..."
              required
              className="w-full border border-slate-300 px-3 py-2 text-xs bg-white text-slate-800"
            />
            <button
              type="submit"
              className="bg-sky-600 text-white font-bold text-xs uppercase px-5 py-2"
            >
              Kirim Saran
            </button>
          </form>
        </div>
      )}
    </Modal>
  );
}
