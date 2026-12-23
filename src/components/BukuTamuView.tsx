'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { BukuTamuItem, MitraItem } from '@/data/pssData';

interface BukuTamuViewProps {
  items: BukuTamuItem[];
  mitraItems?: MitraItem[];
  onAdded: (newItem: BukuTamuItem) => void;
  onUpdated: (updatedItem: BukuTamuItem) => void;
  onDeleted: (id: number) => void;
  onJaringanAdded?: (newMitra: MitraItem) => void;
}

const STORAGE_KEY_BUKU_TAMU = 'pss_own_buku_tamu_ids';

function getTodayDateInput(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTanggalIndonesia(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    const [year, month, day] = parts;
    const dateObj = new Date(year, month - 1, day);
    if (!Number.isNaN(dateObj.getTime())) {
      return dateObj.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    }
  }

  return new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function normalisasiNama(val: string): string {
  return val.trim().replace(/\s+/g, ' ').toLowerCase();
}

function bacaOwnIds(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_BUKU_TAMU);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((n) => Number(n)).filter((n) => !Number.isNaN(n));
  } catch {
    return [];
  }
}

function simpanOwnIds(ids: number[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_BUKU_TAMU, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // abaikan jika storage penuh/diblokir
  }
}

export default function BukuTamuView({
  items,
  mitraItems = [],
  onAdded,
  onUpdated,
  onDeleted,
  onJaringanAdded,
}: BukuTamuViewProps) {
  const [namaList, setNamaList] = useState<string[]>(['']);
  const [tamuAsal, setTamuAsal] = useState('');
  const [tamuTanggal, setTamuTanggal] = useState<string>(() => getTodayDateInput());
  const [tamuPesan, setTamuPesan] = useState('');
  const [kirimLoading, setKirimLoading] = useState(false);

  const [ownIds, setOwnIds] = useState<number[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editNama, setEditNama] = useState('');
  const [editAsal, setEditAsal] = useState('');
  const [editPesan, setEditPesan] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    setOwnIds(bacaOwnIds());
  }, []);

  const tandaiMilikSendiri = (id: number) => {
    setOwnIds((prev) => {
      const next = Array.from(new Set([...prev, id]));
      simpanOwnIds(next);
      return next;
    });
  };

  const hapusTandaMilik = (id: number) => {
    setOwnIds((prev) => {
      const next = prev.filter((itemId) => itemId !== id);
      simpanOwnIds(next);
      return next;
    });
  };

  const handleNamaChange = (index: number, value: string) => {
    setNamaList((prev) => prev.map((n, i) => (i === index ? value : n)));
  };

  const handleTambahNama = () => {
    setNamaList((prev) => [...prev, '']);
  };

  const handleHapusNama = (index: number) => {
    setNamaList((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const sinkronkanKeJaringan = async (asalRaw: string) => {
    const asalBersih = asalRaw.trim().replace(/\s+/g, ' ');
    const kunciAsal = normalisasiNama(asalBersih);

    if (!asalBersih || kunciAsal === 'umum') return;

    const sudahAdaDiState = mitraItems.some(
      (m) => normalisasiNama(m.nama) === kunciAsal
    );
    if (sudahAdaDiState) return;

    const { data: existingRows, error: selectError } = await supabase
      .from('mitra')
      .select('nama');

    if (selectError) return;

    const sudahAdaDiDb = (existingRows || []).some(
      (row) => typeof row.nama === 'string' && normalisasiNama(row.nama) === kunciAsal
    );
    if (sudahAdaDiDb) return;

    const mitraBaruDb = {
      nama: asalBersih,
      kategori: 'Jaringan / Organisasi',
      kota: 'Pacitan',
      tahun: String(new Date().getFullYear()),
      bentuk_kerjasama: 'Terdaftar otomatis dari Buku Tamu PSS',
    };

    const { data: inserted, error: insertError } = await supabase
      .from('mitra')
      .insert([mitraBaruDb])
      .select()
      .single();

    if (!insertError && inserted && onJaringanAdded) {
      onJaringanAdded({
        nama: inserted.nama,
        kategori: inserted.kategori,
        kota: inserted.kota,
        tahun: inserted.tahun,
        bentukKerjasama: inserted.bentuk_kerjasama,
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const namaBersih = namaList.map((n) => n.trim()).filter(Boolean);
    if (namaBersih.length === 0 || !tamuPesan.trim()) return;

    setKirimLoading(true);

    const tanggal = formatTanggalIndonesia(tamuTanggal);
    const gabunganNama = namaBersih.join(', ');
    const asalFinal = tamuAsal.trim() || 'Umum';

    const { data, error } = await supabase
      .from('buku_tamu')
      .insert([
        {
          nama: gabunganNama,
          asal: asalFinal,
          pesan: tamuPesan.trim(),
          tanggal,
        },
      ])
      .select()
      .single();

    if (!error && data) {
      const created = data as BukuTamuItem;
      tandaiMilikSendiri(created.id);
      onAdded(created);
      await sinkronkanKeJaringan(asalFinal);
      setNamaList(['']);
      setTamuAsal('');
      setTamuTanggal(getTodayDateInput());
      setTamuPesan('');
    }

    setKirimLoading(false);
  };

  const mulaiEdit = (item: BukuTamuItem) => {
    setEditingId(item.id);
    setEditNama(item.nama);
    setEditAsal(item.asal === 'Umum' ? '' : item.asal);
    setEditPesan(item.pesan);
  };

  const batalEdit = () => {
    setEditingId(null);
    setEditNama('');
    setEditAsal('');
    setEditPesan('');
  };

  const simpanEdit = async (e: React.FormEvent, item: BukuTamuItem) => {
    e.preventDefault();
    if (!editNama.trim() || !editPesan.trim()) return;

    setSavingEdit(true);
    const namaFinal = editNama.trim();
    const asalFinal = editAsal.trim() || 'Umum';
    const pesanFinal = editPesan.trim();

    const { data, error } = await supabase
      .from('buku_tamu')
      .update({
        nama: namaFinal,
        asal: asalFinal,
        pesan: pesanFinal,
      })
      .eq('id', item.id)
      .select()
      .single();

    if (!error) {
      const updated: BukuTamuItem = (data as BukuTamuItem) || {
        ...item,
        nama: namaFinal,
        asal: asalFinal,
        pesan: pesanFinal,
      };
      onUpdated(updated);
      await sinkronkanKeJaringan(asalFinal);
      batalEdit();
    }

    setSavingEdit(false);
  };

  const hapusCatatan = async (id: number) => {
    setDeletingId(id);
    const { error } = await supabase.from('buku_tamu').delete().eq('id', id);
    if (!error) {
      if (editingId === id) {
        batalEdit();
      }
      hapusTandaMilik(id);
      onDeleted(id);
    }
    setDeletingId(null);
  };

  return (
    <div className="fade-in grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="md:col-span-1 bg-white p-5 shadow-sm border border-slate-200 border-t-4 border-t-yellow-400 h-fit">
        <span className="text-[10px] font-bold text-sky-600 uppercase tracking-widest">
          Komunitas
        </span>
        <h2 className="text-lg font-extrabold text-slate-900 font-heading mt-0.5 mb-4">
          Tulis Buku Tamu
        </h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-2">
            {namaList.map((nama, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  value={nama}
                  onChange={(e) => handleNamaChange(idx, e.target.value)}
                  placeholder={idx === 0 ? 'Nama Anda' : `Nama ke-${idx + 1}`}
                  required={idx === 0}
                  className="w-full border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-sky-500"
                />
                {namaList.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleHapusNama(idx)}
                    aria-label="Hapus nama"
                    className="px-2.5 py-2 text-xs font-bold bg-slate-100 hover:bg-red-100 text-slate-500 hover:text-red-600 border border-slate-300 shrink-0 transition"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={handleTambahNama}
              className="w-full text-center text-[11px] font-bold text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 border border-dashed border-sky-300 py-1.5 transition"
            >
              + Tambah Nama Lain
            </button>
          </div>

          <input
            value={tamuAsal}
            onChange={(e) => setTamuAsal(e.target.value)}
            placeholder="Asal Mapala / Komunitas / Instansi"
            className="w-full border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-sky-500"
          />
          <input
            type="date"
            value={tamuTanggal}
            onChange={(e) => setTamuTanggal(e.target.value)}
            aria-label="Tanggal Kunjungan"
            required
            className="w-full border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-sky-500"
          />
          <textarea
            value={tamuPesan}
            onChange={(e) => setTamuPesan(e.target.value)}
            rows={4}
            placeholder="Tuliskan salam, pesan, atau kesan..."
            required
            className="w-full border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            disabled={kirimLoading}
            className="w-full bg-slate-900 hover:bg-yellow-400 hover:text-slate-900 text-white font-bold text-xs uppercase py-2.5 transition disabled:opacity-60"
          >
            {kirimLoading ? 'Mengirim...' : 'Kirim Pesan'}
          </button>
        </form>
      </div>

      <div className="md:col-span-2 bg-white p-5 sm:p-6 shadow-sm border border-slate-200">
        <div className="border-b border-slate-200 pb-3 mb-4 flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 font-heading">
            Daftar Catatan Kunjungan
          </h2>
          <span className="text-xs font-bold bg-slate-100 text-slate-600 px-2.5 py-1 border border-slate-200">
            {items.length} Pesan
          </span>
        </div>
        {items.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            Belum ada catatan kunjungan.
          </p>
        ) : (
          <div className="space-y-4">
            {items.map((item) => {
              const isOwn = ownIds.includes(item.id);
              const isEditing = editingId === item.id;

              return (
                <div
                  key={item.id}
                  className="border-l-4 border-sky-500 bg-slate-50 p-4 border border-slate-200"
                >
                  {isEditing ? (
                    <form onSubmit={(e) => simpanEdit(e, item)} className="space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          value={editNama}
                          onChange={(e) => setEditNama(e.target.value)}
                          placeholder="Nama"
                          required
                          className="border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-sky-500"
                        />
                        <input
                          value={editAsal}
                          onChange={(e) => setEditAsal(e.target.value)}
                          placeholder="Asal Mapala / Komunitas / Instansi"
                          className="border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-sky-500"
                        />
                      </div>
                      <textarea
                        value={editPesan}
                        onChange={(e) => setEditPesan(e.target.value)}
                        rows={3}
                        required
                        className="w-full border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-sky-500"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={savingEdit}
                          className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] uppercase px-3.5 py-1.5 transition disabled:opacity-60"
                        >
                          {savingEdit ? 'Menyimpan...' : 'Simpan'}
                        </button>
                        <button
                          type="button"
                          onClick={batalEdit}
                          disabled={savingEdit}
                          className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-[11px] uppercase px-3 py-1.5 transition"
                        >
                          Batal
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <div>
                          <span className="font-bold text-sm text-slate-900">{item.nama}</span>
                          <span className="text-xs text-sky-600 font-semibold ml-2">
                            • {item.asal}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-400">{item.tanggal}</span>
                          {isOwn && (
                            <>
                              <button
                                type="button"
                                onClick={() => mulaiEdit(item)}
                                className="text-[11px] font-bold text-sky-700 hover:text-sky-900 bg-sky-100 hover:bg-sky-200 px-2 py-0.5 transition"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => hapusCatatan(item.id)}
                                disabled={deletingId === item.id}
                                className="text-[11px] font-bold text-red-700 hover:text-red-900 bg-red-100 hover:bg-red-200 px-2 py-0.5 transition disabled:opacity-60"
                              >
                                {deletingId === item.id ? 'Menghapus...' : 'Hapus'}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{item.pesan}</p>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
