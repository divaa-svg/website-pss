'use client';

import React, { useEffect, useState } from 'react';
import { BeritaKomentarRow } from './beritaImageUtils';

interface BeritaKomentarListProps {
  beritaId: number;
  komentarList: BeritaKomentarRow[];
  onHapusKomentar: (komentarIdx: number) => void;
  onSimpanBalasan: (komentarIdx: number, balasan: string | null) => Promise<boolean>;
}

export default function BeritaKomentarList({
  beritaId,
  komentarList,
  onHapusKomentar,
  onSimpanBalasan,
}: BeritaKomentarListProps) {
  const [replyingIdx, setReplyingIdx] = useState<number | null>(null);
  const [draftBalasan, setDraftBalasan] = useState('');
  const [savingIdx, setSavingIdx] = useState<number | null>(null);

  useEffect(() => {
    setReplyingIdx(null);
    setDraftBalasan('');
    setSavingIdx(null);
  }, [beritaId]);

  const mulaiBalas = (idx: number, komen: BeritaKomentarRow) => {
    setReplyingIdx(idx);
    setDraftBalasan(komen.balasan || '');
  };

  const batalBalas = () => {
    setReplyingIdx(null);
    setDraftBalasan('');
  };

  const handleSubmitBalasan = async (e: React.FormEvent, idx: number) => {
    e.preventDefault();
    const bersih = draftBalasan.trim();
    if (!bersih || savingIdx !== null) return;

    setSavingIdx(idx);
    const ok = await onSimpanBalasan(idx, bersih);
    setSavingIdx(null);
    if (ok) {
      batalBalas();
    }
  };

  const handleHapusBalasan = async (idx: number) => {
    if (savingIdx !== null) return;
    setSavingIdx(idx);
    const ok = await onSimpanBalasan(idx, null);
    setSavingIdx(null);
    if (ok && replyingIdx === idx) {
      batalBalas();
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 p-3 space-y-2">
      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
        Komentar Pengunjung ({komentarList.length})
      </div>

      {komentarList.length === 0 ? (
        <p className="text-xs text-slate-500">Belum ada komentar pada berita ini.</p>
      ) : (
        <div className="space-y-2">
          {komentarList.map((komen, idx) => {
            const isReplying = replyingIdx === idx;
            const isSaving = savingIdx === idx;
            const hasBalasan = Boolean(komen.balasan && komen.balasan.trim());

            return (
              <div
                key={`${beritaId}-komen-${idx}`}
                className="bg-slate-950 border border-slate-800 px-3 py-2 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-sky-300">{komen.nama}</div>
                    <p className="text-xs text-slate-300 mt-0.5 break-words">{komen.isi}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => mulaiBalas(idx, komen)}
                      className="bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-[10px] font-bold px-2.5 py-1 uppercase rounded-none"
                    >
                      {hasBalasan ? 'Edit Balasan' : 'Balas'}
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => onHapusKomentar(idx)}
                      className="bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-[10px] font-bold px-2.5 py-1 uppercase rounded-none"
                    >
                      Hapus
                    </button>
                  </div>
                </div>

                {hasBalasan && !isReplying && (
                  <div className="ml-3 pl-3 border-l-2 border-yellow-400 bg-slate-900/90 px-2.5 py-1.5 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-yellow-400">
                        Balasan Admin PSS
                      </div>
                      <p className="text-xs text-slate-200 mt-0.5 break-words">{komen.balasan}</p>
                    </div>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleHapusBalasan(idx)}
                      className="text-[10px] font-bold text-red-400 hover:text-red-300 uppercase shrink-0"
                    >
                      Hapus Balasan
                    </button>
                  </div>
                )}

                {isReplying && (
                  <form
                    onSubmit={(e) => handleSubmitBalasan(e, idx)}
                    className="ml-3 pl-3 border-l-2 border-sky-500 space-y-2 pt-1"
                  >
                    <textarea
                      value={draftBalasan}
                      onChange={(e) => setDraftBalasan(e.target.value)}
                      rows={2}
                      placeholder="Tulis balasan admin untuk komentar ini..."
                      required
                      className="w-full bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white rounded-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 text-slate-950 font-bold text-[10px] uppercase px-3 py-1 rounded-none"
                      >
                        {isSaving ? 'Menyimpan...' : 'Simpan Balasan'}
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={batalBalas}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] uppercase px-3 py-1 rounded-none"
                      >
                        Batal
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
