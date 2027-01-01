'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface MitraRow {
  id: number;
  nama: string;
  kategori: string;
  kota: string;
  tahun: string;
  bentuk_kerjasama: string;
}

interface ConfirmPayload {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
}

interface AdminTabProps {
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
  onConfirm: (state: ConfirmPayload | null) => void;
  onSetConfirmProcessing: (processing: boolean) => void;
  onClearConfirm: () => void;
}

function parseDaftarNama(raw: string): string[] {
  const parts = raw
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter(Boolean);

  return Array.from(new Set(parts));
}

function sortMitraByNama(list: MitraRow[]): MitraRow[] {
  return [...list].sort((a, b) =>
    a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' })
  );
}

export default function AdminMitraTab({
  onNotify,
  onConfirm,
  onSetConfirmProcessing,
  onClearConfirm,
}: AdminTabProps) {
  const [items, setItems] = useState<MitraRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [daftarNamaRaw, setDaftarNamaRaw] = useState('');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editNama, setEditNama] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('mitra')
      .select('*')
      .order('nama', { ascending: true });

    if (error) {
      onNotify('error', 'Gagal memuat data jaringan: ' + error.message);
    } else if (data) {
      setItems(sortMitraByNama(data as MitraRow[]));
    }
    setLoading(false);
  }, [onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const namaTerbaca = parseDaftarNama(daftarNamaRaw);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (namaTerbaca.length === 0) return;

    setSubmitting(true);

    const rowsToInsert = namaTerbaca.map((namaItem) => ({
      nama: namaItem,
      kategori: 'Jaringan / Organisasi',
      kota: 'Pacitan',
      tahun: '2026',
      bentuk_kerjasama: 'Kolaborasi / Jaringan Kegiatan PSS',
    }));

    const { error } = await supabase.from('mitra').insert(rowsToInsert);

    if (error) {
      onNotify('error', 'Gagal menambah jaringan: ' + error.message);
    } else {
      setDaftarNamaRaw('');
      onNotify(
        'success',
        `${rowsToInsert.length} nama jaringan berhasil ditambahkan.`
      );
      await loadData();
    }
    setSubmitting(false);
  };

  const mulaiEdit = (item: MitraRow) => {
    setEditingId(item.id);
    setEditNama(item.nama);
  };

  const batalEdit = () => {
    setEditingId(null);
    setEditNama('');
  };

  const simpanEdit = async (e: React.FormEvent, item: MitraRow) => {
    e.preventDefault();
    const namaBersih = editNama.trim();
    if (!namaBersih) return;

    setSavingEdit(true);
    const { error } = await supabase
      .from('mitra')
      .update({ nama: namaBersih })
      .eq('id', item.id);

    if (error) {
      onNotify('error', 'Gagal memperbarui nama jaringan: ' + error.message);
    } else {
      setItems((prev) =>
        sortMitraByNama(
          prev.map((row) => (row.id === item.id ? { ...row, nama: namaBersih } : row))
        )
      );
      onNotify('success', 'Nama jaringan berhasil diperbarui.');
      batalEdit();
    }
    setSavingEdit(false);
  };

  const requestDelete = (item: MitraRow) => {
    onConfirm({
      title: 'Hapus Jaringan',
      message: `Hapus "${item.nama}" dari daftar jaringan PSS?`,
      confirmLabel: 'Ya, Hapus',
      danger: true,
      onConfirm: async () => {
        onSetConfirmProcessing(true);
        const { error } = await supabase.from('mitra').delete().eq('id', item.id);
        onSetConfirmProcessing(false);
        onClearConfirm();

        if (error) {
          onNotify('error', 'Gagal menghapus jaringan: ' + error.message);
        } else {
          if (editingId === item.id) {
            batalEdit();
          }
          setItems((prev) => prev.filter((row) => row.id !== item.id));
          onNotify('success', 'Data jaringan dihapus.');
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="bg-slate-950 border border-slate-800 p-5 space-y-3 rounded-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading font-bold text-sm uppercase text-yellow-400">
            Tambah Jaringan / Organisasi (Bisa Banyak Sekaligus)
          </h3>
          {namaTerbaca.length > 0 && (
            <span className="text-[11px] font-bold text-sky-400">
              {namaTerbaca.length} nama terdeteksi
            </span>
          )}
        </div>

        <textarea
          value={daftarNamaRaw}
          onChange={(e) => setDaftarNamaRaw(e.target.value)}
          rows={5}
          placeholder={
            'Masukkan nama organisasi, mapala, atau instansi.\nBisa satu nama per baris atau dipisah koma, contoh:\nMapala Pasca\nMapala Kalapathar, BPBD Pacitan'
          }
          required
          className="w-full bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white rounded-lg focus:outline-none focus:border-sky-500"
        />

        <button
          type="submit"
          disabled={submitting || namaTerbaca.length === 0}
          className="bg-yellow-400 hover:bg-yellow-500 text-slate-950 font-bold text-xs uppercase px-5 py-2 rounded-lg transition disabled:opacity-60"
        >
          {submitting
            ? 'Menyimpan...'
            : namaTerbaca.length > 1
              ? `Tambah ${namaTerbaca.length} Jaringan`
              : 'Tambah Jaringan'}
        </button>
      </form>

      <div className="bg-slate-950 border border-slate-800 p-5 rounded-xl">
        <h3 className="font-heading font-bold text-sm uppercase text-slate-200 mb-4">
          Daftar Jaringan Tersimpan ({items.length})
        </h3>
        {loading ? (
          <p className="text-xs text-slate-400">Memuat data...</p>
        ) : items.length === 0 ? (
          <p className="text-xs text-slate-500">Belum ada data jaringan tersimpan.</p>
        ) : (
          <div className="space-y-2.5">
            {items.map((item, idx) => {
              const isEditing = editingId === item.id;

              return (
                <div
                  key={item.id}
                  className="border border-slate-800 bg-slate-900 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg"
                >
                  {isEditing ? (
                    <form
                      onSubmit={(e) => simpanEdit(e, item)}
                      className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-2"
                    >
                      <span className="text-xs font-bold text-slate-400 tabular-nums shrink-0">
                        {idx + 1}.
                      </span>
                      <input
                        value={editNama}
                        onChange={(e) => setEditNama(e.target.value)}
                        placeholder="Nama jaringan / organisasi"
                        required
                        className="flex-1 bg-slate-950 border border-sky-500/70 px-3 py-1.5 text-xs text-white rounded-lg focus:outline-none"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="submit"
                          disabled={savingEdit}
                          className="bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-bold px-3 py-1.5 uppercase rounded-lg transition disabled:opacity-60"
                        >
                          {savingEdit ? 'Menyimpan...' : 'Simpan'}
                        </button>
                        <button
                          type="button"
                          onClick={batalEdit}
                          disabled={savingEdit}
                          className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold px-3 py-1.5 uppercase rounded-lg transition"
                        >
                          Batal
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="text-xs font-bold text-white">
                        <span className="text-slate-400 mr-2 tabular-nums">{idx + 1}.</span>
                        {item.nama}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => mulaiEdit(item)}
                          className="bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 text-[10px] font-bold px-3 py-1.5 uppercase rounded-lg transition"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => requestDelete(item)}
                          className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold px-3 py-1.5 h-fit uppercase rounded-lg transition"
                        >
                          Hapus
                        </button>
                      </div>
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
