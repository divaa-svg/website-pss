'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type PosisiHierarki =
  | 'penasihat'
  | 'ketua_umum'
  | 'korlap'
  | 'sekretaris'
  | 'bendahara'
  | 'dokumentasi_publikasi'
  | 'anggota';

export interface StrukturOrganisasiRow {
  id: number;
  nama: string;
  jabatan: string;
  instagram: string | null;
  instagram_url: string | null;
  urutan: number;
}

const OPSI_POSISI: { value: PosisiHierarki; label: string; defaultJabatan: string }[] = [
  { value: 'penasihat', label: '1. Penasihat (Paling Atas)', defaultJabatan: 'Penasihat' },
  { value: 'ketua_umum', label: '2. Ketua Umum (Bawah Penasihat)', defaultJabatan: 'Ketua Umum' },
  {
    value: 'korlap',
    label: '3. Koordinator Lapangan (Bawah Ketua Umum)',
    defaultJabatan: 'Koordinator Lapangan',
  },
  {
    value: 'sekretaris',
    label: '4a. Sekretaris (Kiri Sejajar Bendahara)',
    defaultJabatan: 'Sekretaris',
  },
  {
    value: 'bendahara',
    label: '4b. Bendahara (Kanan Sejajar Sekretaris)',
    defaultJabatan: 'Bendahara',
  },
  {
    value: 'dokumentasi_publikasi',
    label: '5. Dokumentasi & Publikasi (Bawah Sekretaris & Bendahara)',
    defaultJabatan: 'Dokumentasi & Publikasi',
  },
  {
    value: 'anggota',
    label: '6. Anggota PSS (Di Bawah Sekat ANGGOTA PSS)',
    defaultJabatan: 'Anggota',
  },
];

function deteksiPosisiDariJabatan(jabatan: string): PosisiHierarki {
  const j = jabatan.trim().toLowerCase();
  if (j === 'penasihat') return 'penasihat';
  if (j === 'ketua umum' || j === 'ketum') return 'ketua_umum';
  if (j === 'koordinator lapangan' || j === 'korlap') return 'korlap';
  if (j === 'sekretaris' || j === 'sekertaris') return 'sekretaris';
  if (j === 'bendahara') return 'bendahara';
  if (
    j === 'dokumentasi & publikasi' ||
    j === 'dokumentasi dan publikasi' ||
    j === 'dokpub'
  ) {
    return 'dokumentasi_publikasi';
  }
  return 'anggota';
}

export default function AdminStrukturTab() {
  const [items, setItems] = useState<StrukturOrganisasiRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [nama, setNama] = useState('');
  const [posisi, setPosisi] = useState<PosisiHierarki>('anggota');
  const [jabatan, setJabatan] = useState('Anggota');
  const [instagram, setInstagram] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [urutan, setUrutan] = useState<number>(1);

  const muatStruktur = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('struktur_organisasi')
      .select('id, nama, jabatan, instagram, instagram_url, urutan')
      .order('urutan', { ascending: true })
      .order('id', { ascending: true });

    if (error) {
      setFeedback({ type: 'err', msg: `Gagal memuat data: ${error.message}` });
    } else {
      const rows = (data || []) as StrukturOrganisasiRow[];
      setItems(rows);
      if (editingId === null) {
        setUrutan(rows.length + 1);
      }
    }
    setLoading(false);
  }, [editingId]);

  useEffect(() => {
    muatStruktur();
  }, [muatStruktur]);

  const resetForm = (nextUrutan = items.length + 1) => {
    setEditingId(null);
    setNama('');
    setPosisi('anggota');
    setJabatan('Anggota');
    setInstagram('');
    setInstagramUrl('');
    setUrutan(nextUrutan);
  };

  const handlePilihPosisi = (nextPosisi: PosisiHierarki) => {
    setPosisi(nextPosisi);
    const found = OPSI_POSISI.find((o) => o.value === nextPosisi);
    if (found) {
      setJabatan(found.defaultJabatan);
    }
  };

  const mulaiEdit = (row: StrukturOrganisasiRow) => {
    setFeedback(null);
    setEditingId(row.id);
    setNama(row.nama);
    setPosisi(deteksiPosisiDariJabatan(row.jabatan));
    setJabatan(row.jabatan);
    setInstagram(row.instagram || '');
    setInstagramUrl(row.instagram_url || '');
    setUrutan(row.urutan ?? 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) return;

    setSaving(true);
    setFeedback(null);

    const foundPos = OPSI_POSISI.find((o) => o.value === posisi);
    const jabatanFinal = jabatan.trim() || foundPos?.defaultJabatan || 'Anggota';

    const payload = {
      nama: nama.trim(),
      jabatan: jabatanFinal,
      instagram: instagram.trim().replace(/^@/, '') || null,
      instagram_url: instagramUrl.trim() || null,
      urutan: Number.isFinite(Number(urutan)) ? Number(urutan) : 0,
    };

    if (editingId !== null) {
      const { error } = await supabase
        .from('struktur_organisasi')
        .update(payload)
        .eq('id', editingId);

      if (error) {
        setFeedback({ type: 'err', msg: `Gagal memperbarui data: ${error.message}` });
      } else {
        setFeedback({ type: 'ok', msg: 'Data struktur berhasil diperbarui.' });
        resetForm();
        await muatStruktur();
      }
    } else {
      const { error } = await supabase.from('struktur_organisasi').insert(payload);

      if (error) {
        setFeedback({ type: 'err', msg: `Gagal menambah data: ${error.message}` });
      } else {
        setFeedback({ type: 'ok', msg: 'Data struktur berhasil ditambahkan.' });
        resetForm(items.length + 2);
        await muatStruktur();
      }
    }

    setSaving(false);
  };

  const handleHapus = async (row: StrukturOrganisasiRow) => {
    setFeedback(null);
    const { error } = await supabase
      .from('struktur_organisasi')
      .delete()
      .eq('id', row.id);

    if (error) {
      setFeedback({ type: 'err', msg: `Gagal menghapus data: ${error.message}` });
    } else {
      setFeedback({ type: 'ok', msg: `"${row.nama}" berhasil dihapus.` });
      if (editingId === row.id) {
        resetForm(Math.max(1, items.length - 1));
      }
      await muatStruktur();
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              {editingId !== null ? 'Edit Posisi Hierarki' : 'Tambah ke Struktur Hierarki'}
            </h2>
            <p className="text-xs text-slate-500">
              Susunan bagan dikunci: Penasihat &rarr; Ketua Umum &rarr; Koordinator Lapangan
              &rarr; Sekretaris (kiri) &amp; Bendahara (kanan) &rarr; Dokumentasi &amp; Publikasi
              &rarr; sekat ANGGOTA PSS.
            </p>
          </div>
          {editingId !== null && (
            <button
              type="button"
              onClick={() => resetForm()}
              className="text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5"
            >
              Batal Edit
            </button>
          )}
        </div>

        {feedback && (
          <div
            className={`mb-4 px-3.5 py-2.5 text-xs font-semibold border ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-800 border-red-200'
            }`}
          >
            {feedback.msg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
              Nama Lengkap *
            </label>
            <input
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Budi Santoso"
              className="w-full border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
              Posisi di Hierarki *
            </label>
            <select
              value={posisi}
              onChange={(e) => handlePilihPosisi(e.target.value as PosisiHierarki)}
              className="w-full border border-slate-300 px-3 py-2 text-xs text-slate-900 bg-white"
            >
              {OPSI_POSISI.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
              Label Jabatan *
            </label>
            <input
              type="text"
              required
              value={jabatan}
              onChange={(e) => setJabatan(e.target.value)}
              placeholder="Anggota"
              className="w-full border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
              Urutan Tampil
            </label>
            <input
              type="number"
              value={urutan}
              onChange={(e) => setUrutan(Number(e.target.value))}
              className="w-full border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
              Username IG
            </label>
            <input
              type="text"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="username_ig"
              className="w-full border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
              Link IG (Opsional)
            </label>
            <input
              type="text"
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/..."
              className="w-full border border-slate-300 px-3 py-2 text-xs text-slate-900"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-6 flex justify-end pt-1">
            <button
              type="submit"
              disabled={saving}
              className="bg-slate-900 hover:bg-yellow-400 hover:text-slate-900 text-yellow-400 font-bold text-xs uppercase px-5 py-2.5 transition disabled:opacity-50"
            >
              {saving
                ? 'Menyimpan...'
                : editingId !== null
                  ? 'Simpan Perubahan'
                  : 'Tambah ke Struktur'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white border border-slate-200 p-4 sm:p-6 shadow-sm">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-800 mb-3">
          Daftar Struktur Tersimpan ({items.length})
        </h3>

        {loading ? (
          <p className="text-xs text-slate-500 py-6">Memuat daftar struktur...</p>
        ) : items.length === 0 ? (
          <p className="text-xs text-slate-500 py-6">
            Belum ada data di tabel <code>struktur_organisasi</code>. Selama kosong, halaman
            publik akan menampilkan data bawaan.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                  <th className="py-2 pr-3">Urutan</th>
                  <th className="py-2 pr-3">Nama</th>
                  <th className="py-2 pr-3">Posisi Hierarki</th>
                  <th className="py-2 pr-3">Label Jabatan</th>
                  <th className="py-2 pr-3">Instagram</th>
                  <th className="py-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => {
                  const posKey = deteksiPosisiDariJabatan(row.jabatan);
                  const posLabel =
                    OPSI_POSISI.find((o) => o.value === posKey)?.label || '6. Anggota PSS';

                  return (
                    <tr key={row.id} className="border-b border-slate-100">
                      <td className="py-2.5 pr-3 font-semibold text-slate-600">{row.urutan}</td>
                      <td className="py-2.5 pr-3 font-bold text-slate-900">{row.nama}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{posLabel}</td>
                      <td className="py-2.5 pr-3 text-slate-700">{row.jabatan}</td>
                      <td className="py-2.5 pr-3 text-sky-700">
                        {row.instagram ? `@${row.instagram.replace(/^@/, '')}` : '-'}
                      </td>
                      <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => mulaiEdit(row)}
                          className="bg-sky-100 hover:bg-sky-200 text-sky-800 font-bold px-2.5 py-1 text-[11px]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleHapus(row)}
                          className="bg-red-100 hover:bg-red-200 text-red-800 font-bold px-2.5 py-1 text-[11px]"
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
