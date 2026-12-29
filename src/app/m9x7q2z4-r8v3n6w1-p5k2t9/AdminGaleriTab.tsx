'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export interface GaleriAdminRow {
  id: number;
  judul: string;
  kategori: string;
  tanggal: string;
  gambar: string;
}

interface AdminGaleriTabProps {
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
  onConfirm: (config: {
    title: string;
    message: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => void | Promise<void>;
  }) => void;
  onSetConfirmProcessing: (loading: boolean) => void;
  onClearConfirm: () => void;
}

function formatTanggalIndonesia(dateInput: string): string {
  if (!dateInput) return '';
  const parts = dateInput.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateInput;

  const [year, month, day] = parts;
  const dateObj = new Date(year, month - 1, day);
  if (Number.isNaN(dateObj.getTime())) return dateInput;

  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dateObj);
}

export default function AdminGaleriTab({
  onNotify,
  onConfirm,
  onSetConfirmProcessing,
  onClearConfirm,
}: AdminGaleriTabProps) {
  const [daftarGaleri, setDaftarGaleri] = useState<GaleriAdminRow[]>([]);
  const [loadingGaleri, setLoadingGaleri] = useState(false);

  const [judulGaleri, setJudulGaleri] = useState('');
  const [kategoriGaleri, setKategoriGaleri] = useState('');
  const [tanggalGaleriInput, setTanggalGaleriInput] = useState('');
  const [fileGaleri, setFileGaleri] = useState<File | null>(null);
  const [statusGaleri, setStatusGaleri] = useState('');
  const [submittingGaleri, setSubmittingGaleri] = useState(false);

  const muatDaftarGaleri = async () => {
    setLoadingGaleri(true);
    const { data, error } = await supabase
      .from('dokumentasi')
      .select('id, judul, kategori, tanggal, gambar')
      .order('id', { ascending: false });

    if (error) {
      onNotify('error', 'Gagal memuat foto galeri: ' + error.message);
    } else if (data) {
      setDaftarGaleri(data as GaleriAdminRow[]);
    }
    setLoadingGaleri(false);
  };

  useEffect(() => {
    muatDaftarGaleri();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleHapusGaleri = (id: number, judul: string) => {
    onConfirm({
      title: 'Hapus Foto Galeri',
      message: `Hapus foto galeri "${judul}"? Tindakan ini tidak dapat dibatalkan.`,
      confirmLabel: 'Hapus Foto',
      danger: true,
      onConfirm: async () => {
        onSetConfirmProcessing(true);
        setStatusGaleri('Menghapus foto galeri...');
        const { error } = await supabase.from('dokumentasi').delete().eq('id', id);

        if (error) {
          const msg = 'Gagal menghapus foto galeri: ' + error.message;
          setStatusGaleri(msg);
          onNotify('error', msg);
        } else {
          const msg = 'Foto galeri berhasil dihapus.';
          setStatusGaleri(msg);
          onNotify('success', msg);
          await muatDaftarGaleri();
        }
        onSetConfirmProcessing(false);
        onClearConfirm();
      },
    });
  };

  const handleSimpanGaleri = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileGaleri) {
      onNotify('info', 'Silakan pilih file foto galeri terlebih dahulu.');
      return;
    }
    if (!tanggalGaleriInput) {
      const msg = 'Silakan pilih tanggal kegiatan pada kalender.';
      setStatusGaleri(msg);
      onNotify('info', msg);
      return;
    }

    setSubmittingGaleri(true);
    setStatusGaleri('Mengunggah foto galeri...');

    const safeName = fileGaleri.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileName = `galeri-${Date.now()}-${safeName}`;
    const { error: uploadError } = await supabase.storage
      .from('berita-images')
      .upload(fileName, fileGaleri);
    if (uploadError) {
      const msg = 'Gagal upload foto: ' + uploadError.message;
      setStatusGaleri(msg);
      onNotify('error', msg);
      setSubmittingGaleri(false);
      return;
    }
    const { data: publicURLData } = supabase.storage
      .from('berita-images')
      .getPublicUrl(fileName);

    const { error } = await supabase.from('dokumentasi').insert([
      {
        judul: judulGaleri,
        kategori: kategoriGaleri,
        tanggal: formatTanggalIndonesia(tanggalGaleriInput),
        gambar: publicURLData.publicUrl,
      },
    ]);

    if (error) {
      const msg = 'Gagal menyimpan galeri: ' + error.message;
      setStatusGaleri(msg);
      onNotify('error', msg);
    } else {
      const msg = 'Foto galeri berhasil diunggah!';
      setStatusGaleri(msg);
      onNotify('success', msg);
      setJudulGaleri('');
      setKategoriGaleri('');
      setTanggalGaleriInput('');
      setFileGaleri(null);
      await muatDaftarGaleri();
    }
    setSubmittingGaleri(false);
  };

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSimpanGaleri}
        className="bg-slate-950 p-4 sm:p-6 rounded-none border border-slate-800 space-y-4"
      >
        <input
          value={judulGaleri}
          onChange={(e) => setJudulGaleri(e.target.value)}
          placeholder="Judul / Keterangan Foto"
          required
          className="w-full bg-slate-900 border border-slate-700 rounded-none p-3 text-xs text-white"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            value={kategoriGaleri}
            onChange={(e) => setKategoriGaleri(e.target.value)}
            placeholder="Kategori Galeri"
            required
            className="w-full bg-slate-900 border border-slate-700 rounded-none p-3 text-xs text-white"
          />
          <div className="space-y-1">
            <label className="block text-[11px] text-slate-400">
              Hari, Tanggal &amp; Tahun Kegiatan
            </label>
            <input
              type="date"
              value={tanggalGaleriInput}
              onChange={(e) => setTanggalGaleriInput(e.target.value)}
              required
              className="w-full bg-slate-900 border border-slate-700 rounded-none p-2.5 text-xs text-white"
            />
          </div>
        </div>

        {tanggalGaleriInput && (
          <p className="text-[11px] text-slate-400">
            Pratinjau tampil:{' '}
            <span className="text-yellow-400 font-semibold">
              {formatTanggalIndonesia(tanggalGaleriInput)}
            </span>
          </p>
        )}

        <input
          type="file"
          accept="image/*"
          required
          onChange={(e) => setFileGaleri(e.target.files?.[0] || null)}
          className="w-full bg-slate-900 border border-slate-700 rounded-none p-2 text-xs text-slate-300"
        />
        <button
          type="submit"
          disabled={submittingGaleri}
          className="w-full bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold text-xs uppercase py-3 rounded-none disabled:opacity-60"
        >
          {submittingGaleri ? 'Mengunggah...' : 'Upload Foto ke Galeri'}
        </button>
        {statusGaleri && (
          <p className="text-xs text-center text-sky-400 font-bold">{statusGaleri}</p>
        )}
      </form>

      <div className="bg-slate-950 p-4 sm:p-6 rounded-none border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-yellow-400">
            Daftar Foto Galeri Tersimpan
          </h2>
          <button
            type="button"
            onClick={muatDaftarGaleri}
            className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1 rounded-none"
          >
            Refresh
          </button>
        </div>

        {loadingGaleri ? (
          <p className="text-xs text-slate-400">Memuat foto galeri...</p>
        ) : daftarGaleri.length === 0 ? (
          <p className="text-xs text-slate-400">Belum ada foto galeri di database.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {daftarGaleri.map((item) => (
              <div
                key={item.id}
                className="bg-slate-900 border border-slate-800 rounded-none overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <img
                    src={item.gambar}
                    alt={item.judul}
                    className="w-full h-36 object-cover bg-slate-950"
                  />
                  <div className="p-3 space-y-1">
                    <div className="text-[10px] font-bold uppercase text-sky-400">
                      {item.kategori} •{' '}
                      <span className="text-slate-400 font-normal">{item.tanggal}</span>
                    </div>
                    <h3 className="text-xs font-bold text-white line-clamp-1">{item.judul}</h3>
                  </div>
                </div>
                <div className="px-3 pb-3">
                  <button
                    type="button"
                    onClick={() => handleHapusGaleri(item.id, item.judul)}
                    className="w-full bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 text-xs font-bold py-1.5 rounded-none"
                  >
                    Hapus Foto
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
