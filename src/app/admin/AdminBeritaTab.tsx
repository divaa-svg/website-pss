'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export interface BeritaKomentarRow {
  nama: string;
  isi: string;
}

export interface BeritaAdminRow {
  id: number;
  judul: string;
  kategori: string;
  tanggal: string;
  ringkasan: string;
  isi: string;
  gambar: string | string[] | null;
  komentar?: BeritaKomentarRow[] | string | null;
}

interface AdminBeritaTabProps {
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

const BULAN_ID: Record<string, number> = {
  januari: 0,
  februari: 1,
  maret: 2,
  april: 3,
  mei: 4,
  juni: 5,
  juli: 6,
  agustus: 7,
  september: 8,
  oktober: 9,
  november: 10,
  desember: 11,
};

function formatTanggalIndonesia(dateInput: string, waktuInput?: string): string {
  if (!dateInput) return '';
  const parts = dateInput.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateInput;

  const [year, month, day] = parts;
  const dateObj = new Date(year, month - 1, day);
  if (Number.isNaN(dateObj.getTime())) return dateInput;

  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dateObj);

  if (waktuInput && waktuInput.trim()) {
    return `${formattedDate} • ${waktuInput.trim()} WIB`;
  }
  return formattedDate;
}

function parseTanggalKeInput(raw: string): { tanggal: string; waktu: string } {
  if (!raw) return { tanggal: '', waktu: '' };

  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return { tanggal: `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`, waktu: '' };
  }

  const timeMatch = raw.match(/(\d{1,2}:\d{2})/);
  const waktu = timeMatch ? timeMatch[1].padStart(5, '0') : '';

  const idMatch = raw.toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
  if (idMatch) {
    const dayNum = Number(idMatch[1]);
    const monthIdx = BULAN_ID[idMatch[2]];
    const yearNum = Number(idMatch[3]);
    if (monthIdx !== undefined && yearNum > 1900) {
      const mm = String(monthIdx + 1).padStart(2, '0');
      const dd = String(dayNum).padStart(2, '0');
      return { tanggal: `${yearNum}-${mm}-${dd}`, waktu };
    }
  }

  return { tanggal: '', waktu };
}

function parseGambarList(raw: string | string[] | null | undefined): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === 'string' && Boolean(item.trim()));
  }
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === 'string' && Boolean(item.trim()));
      }
    } catch {
      // abaikan jika bukan JSON valid
    }
  }
  return [trimmed];
}

function parseKomentarList(raw: BeritaKomentarRow[] | string | null | undefined): BeritaKomentarRow[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.filter(
      (item): item is BeritaKomentarRow =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.nama === 'string' &&
        typeof item.isi === 'string'
    );
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      return parseKomentarList(parsed);
    } catch {
      return [];
    }
  }
  return [];
}

export default function AdminBeritaTab({
  onNotify,
  onConfirm,
  onSetConfirmProcessing,
  onClearConfirm,
}: AdminBeritaTabProps) {
  const [daftarBerita, setDaftarBerita] = useState<BeritaAdminRow[]>([]);
  const [loadingBerita, setLoadingBerita] = useState(false);

  const [editId, setEditId] = useState<number | null>(null);
  const [judulBerita, setJudulBerita] = useState('');
  const [kategoriBerita, setKategoriBerita] = useState('');
  const [tanggalBeritaInput, setTanggalBeritaInput] = useState('');
  const [waktuBeritaInput, setWaktuBeritaInput] = useState('');
  const [gambarLamaList, setGambarLamaList] = useState<string[]>([]);
  const [fileBeritaList, setFileBeritaList] = useState<File[]>([]);
  const [ringkasanBerita, setRingkasanBerita] = useState('');
  const [isiBerita, setIsiBerita] = useState('');
  const [statusBerita, setStatusBerita] = useState('');
  const [submittingBerita, setSubmittingBerita] = useState(false);

  const muatDaftarBerita = async () => {
    setLoadingBerita(true);
    const { data, error } = await supabase
      .from('berita')
      .select('id, judul, kategori, tanggal, ringkasan, isi, gambar, komentar')
      .order('id', { ascending: false });

    if (error) {
      onNotify('error', 'Gagal memuat daftar berita: ' + error.message);
    } else if (data) {
      setDaftarBerita(data as BeritaAdminRow[]);
    }
    setLoadingBerita(false);
  };

  useEffect(() => {
    muatDaftarBerita();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetFormBerita = () => {
    setEditId(null);
    setJudulBerita('');
    setKategoriBerita('');
    setTanggalBeritaInput('');
    setWaktuBeritaInput('');
    setGambarLamaList([]);
    setFileBeritaList([]);
    setRingkasanBerita('');
    setIsiBerita('');
  };

  const handleMulaiEdit = (item: BeritaAdminRow) => {
    const parsed = parseTanggalKeInput(item.tanggal);
    setEditId(item.id);
    setJudulBerita(item.judul);
    setKategoriBerita(item.kategori);
    setTanggalBeritaInput(parsed.tanggal);
    setWaktuBeritaInput(parsed.waktu);
    setGambarLamaList(parseGambarList(item.gambar));
    setFileBeritaList([]);
    setRingkasanBerita(item.ringkasan);
    setIsiBerita(item.isi);
    const infoText = parsed.tanggal
      ? `Mode edit berita #${item.id}`
      : `Mode edit berita #${item.id} (tanggal lama: "${item.tanggal}" — silakan pilih ulang di kalender)`;
    setStatusBerita(infoText);
    onNotify('info', infoText);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHapusBerita = (id: number, judul: string) => {
    onConfirm({
      title: 'Hapus Berita',
      message: `Hapus berita "${judul}"? Tindakan ini tidak dapat dibatalkan.`,
      confirmLabel: 'Hapus',
      danger: true,
      onConfirm: async () => {
        onSetConfirmProcessing(true);
        setStatusBerita('Menghapus berita...');
        const { error } = await supabase.from('berita').delete().eq('id', id);

        if (error) {
          const msg = 'Gagal menghapus berita: ' + error.message;
          setStatusBerita(msg);
          onNotify('error', msg);
        } else {
          if (editId === id) {
            resetFormBerita();
          }
          const msg = 'Berita berhasil dihapus.';
          setStatusBerita(msg);
          onNotify('success', msg);
          await muatDaftarBerita();
        }
        onSetConfirmProcessing(false);
        onClearConfirm();
      },
    });
  };

  const handleHapusKomentar = (beritaItem: BeritaAdminRow, komentarIdx: number) => {
    const daftarKomentarSaatIni = parseKomentarList(beritaItem.komentar);
    const targetKomentar = daftarKomentarSaatIni[komentarIdx];
    if (!targetKomentar) return;

    onConfirm({
      title: 'Hapus Komentar Pengunjung',
      message: `Hapus komentar dari "${targetKomentar.nama}" pada berita "${beritaItem.judul}"?`,
      confirmLabel: 'Hapus',
      danger: true,
      onConfirm: async () => {
        onSetConfirmProcessing(true);
        const komentarTerbaru = daftarKomentarSaatIni.filter((_, idx) => idx !== komentarIdx);
        const { error } = await supabase
          .from('berita')
          .update({ komentar: komentarTerbaru })
          .eq('id', beritaItem.id);

        if (error) {
          onNotify('error', 'Gagal menghapus komentar: ' + error.message);
        } else {
          setDaftarBerita((prev) =>
            prev.map((row) =>
              row.id === beritaItem.id ? { ...row, komentar: komentarTerbaru } : row
            )
          );
          onNotify('success', 'Komentar pengunjung berhasil dihapus.');
        }

        onSetConfirmProcessing(false);
        onClearConfirm();
      },
    });
  };

  const handleSimpanBerita = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tanggalBeritaInput) {
      const msg = 'Silakan pilih tanggal pada kalender terlebih dahulu.';
      setStatusBerita(msg);
      onNotify('info', msg);
      return;
    }

    setSubmittingBerita(true);
    const prosesText =
      fileBeritaList.length > 0
        ? `Mengunggah ${fileBeritaList.length} gambar...`
        : editId
        ? 'Menyimpan perubahan berita...'
        : 'Menyimpan berita...';
    setStatusBerita(prosesText);

    const uploadedUrls: string[] = [];

    for (let i = 0; i < fileBeritaList.length; i++) {
      const file = fileBeritaList[i];
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileName = `berita-${Date.now()}-${i}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from('berita-images')
        .upload(fileName, file);
      if (uploadError) {
        const msg = `Gagal upload gambar ke-${i + 1}: ${uploadError.message}`;
        setStatusBerita(msg);
        onNotify('error', msg);
        setSubmittingBerita(false);
        return;
      }

      const { data: publicURLData } = supabase.storage
        .from('berita-images')
        .getPublicUrl(fileName);
      if (publicURLData?.publicUrl) {
        uploadedUrls.push(publicURLData.publicUrl);
      }
    }

    let finalImages: string[] = [];
    if (uploadedUrls.length > 0) {
      finalImages = uploadedUrls;
    } else if (editId && gambarLamaList.length > 0) {
      finalImages = gambarLamaList;
    } else {
      finalImages = ['/assets/01.jpeg'];
    }

    const tanggalTerformat = formatTanggalIndonesia(tanggalBeritaInput, waktuBeritaInput);

    const payload = {
      judul: judulBerita,
      kategori: kategoriBerita,
      tanggal: tanggalTerformat,
      ringkasan: ringkasanBerita,
      isi: isiBerita,
      gambar: JSON.stringify(finalImages),
    };

    const { error } = editId
      ? await supabase.from('berita').update(payload).eq('id', editId)
      : await supabase.from('berita').insert([payload]);

    if (error) {
      const msg = 'Gagal menyimpan berita: ' + error.message;
      setStatusBerita(msg);
      onNotify('error', msg);
    } else {
      const msg = editId
        ? 'Perubahan berita berhasil disimpan!'
        : 'Berita berhasil dipublikasikan!';
      setStatusBerita(msg);
      onNotify('success', msg);
      resetFormBerita();
      await muatDaftarBerita();
    }
    setSubmittingBerita(false);
  };

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSimpanBerita}
        className="bg-slate-950 p-4 sm:p-6 rounded-none border border-slate-800 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-sky-400">
            {editId ? `Edit Berita #${editId}` : 'Tambah Berita Baru'}
          </h2>
          {editId && (
            <button
              type="button"
              onClick={resetFormBerita}
              className="text-xs text-slate-400 hover:text-white underline"
            >
              Batal Edit
            </button>
          )}
        </div>

        <input
          value={judulBerita}
          onChange={(e) => setJudulBerita(e.target.value)}
          placeholder="Judul Berita"
          required
          className="w-full bg-slate-900 border border-slate-700 rounded-none p-3 text-xs text-white"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            value={kategoriBerita}
            onChange={(e) => setKategoriBerita(e.target.value)}
            placeholder="Kategori"
            required
            className="w-full bg-slate-900 border border-slate-700 rounded-none p-3 text-xs text-white"
          />

          <div className="space-y-1">
            <label className="block text-[11px] text-slate-400">Hari, Tanggal &amp; Tahun</label>
            <input
              type="date"
              value={tanggalBeritaInput}
              onChange={(e) => setTanggalBeritaInput(e.target.value)}
              required
              className="w-full bg-slate-900 border border-slate-700 rounded-none p-2.5 text-xs text-white"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] text-slate-400">Waktu / Jam (Opsional)</label>
            <input
              type="time"
              value={waktuBeritaInput}
              onChange={(e) => setWaktuBeritaInput(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-none p-2.5 text-xs text-white"
            />
          </div>
        </div>

        {tanggalBeritaInput && (
          <p className="text-[11px] text-slate-400">
            Pratinjau tampil:{' '}
            <span className="text-yellow-400 font-semibold">
              {formatTanggalIndonesia(tanggalBeritaInput, waktuBeritaInput)}
            </span>
          </p>
        )}

        <div className="space-y-1.5">
          <label className="block text-[11px] text-slate-400">
            Gambar Berita (Bisa pilih lebih dari 1 gambar untuk slider otomatis)
          </label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => setFileBeritaList(Array.from(e.target.files || []))}
            className="w-full bg-slate-900 border border-slate-700 rounded-none p-2 text-xs text-slate-300"
          />
          {fileBeritaList.length > 0 && (
            <p className="text-[11px] text-sky-400">
              {fileBeritaList.length} gambar baru dipilih ({fileBeritaList.map((f) => f.name).join(', ')}).
            </p>
          )}
          {editId && gambarLamaList.length > 0 && fileBeritaList.length === 0 && (
            <p className="text-[11px] text-slate-400">
              Saat ini memakai {gambarLamaList.length} gambar tersimpan (tetap dipakai jika tidak memilih file baru).
            </p>
          )}
        </div>

        <textarea
          value={ringkasanBerita}
          onChange={(e) => setRingkasanBerita(e.target.value)}
          rows={2}
          placeholder="Ringkasan Singkat"
          required
          className="w-full bg-slate-900 border border-slate-700 rounded-none p-3 text-xs text-white"
        />
        <textarea
          value={isiBerita}
          onChange={(e) => setIsiBerita(e.target.value)}
          rows={4}
          placeholder="Isi Berita Lengkap"
          required
          className="w-full bg-slate-900 border border-slate-700 rounded-none p-3 text-xs text-white font-mono"
        />
        <button
          type="submit"
          disabled={submittingBerita}
          className="w-full bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold text-xs uppercase py-3 rounded-none disabled:opacity-60"
        >
          {submittingBerita
            ? 'Memproses...'
            : editId
            ? 'Simpan Perubahan Berita'
            : 'Publikasikan Berita'}
        </button>
        {statusBerita && (
          <p className="text-xs text-center text-sky-400 font-bold">{statusBerita}</p>
        )}
      </form>

      <div className="bg-slate-950 p-4 sm:p-6 rounded-none border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-yellow-400">
            Daftar Berita Tersimpan
          </h2>
          <button
            type="button"
            onClick={muatDaftarBerita}
            className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1 rounded-none"
          >
            Refresh
          </button>
        </div>

        {loadingBerita ? (
          <p className="text-xs text-slate-400">Memuat daftar berita...</p>
        ) : daftarBerita.length === 0 ? (
          <p className="text-xs text-slate-400">Belum ada berita di database.</p>
        ) : (
          <div className="divide-y divide-slate-800">
            {daftarBerita.map((item) => {
              const jumlahFoto = parseGambarList(item.gambar).length;
              const komentarList = parseKomentarList(item.komentar);

              return (
                <div key={item.id} className="py-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] text-sky-400 font-semibold uppercase">
                        {item.kategori} •{' '}
                        <span className="text-slate-400 font-normal">{item.tanggal}</span>
                        {jumlahFoto > 1 && (
                          <span className="ml-2 text-yellow-400 font-bold">({jumlahFoto} foto)</span>
                        )}
                        <span className="ml-2 text-slate-300 font-bold">
                          • {komentarList.length} komentar
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-white truncate">{item.judul}</h3>
                      <p className="text-xs text-slate-400 line-clamp-1">{item.ringkasan}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMulaiEdit(item)}
                        className="bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 text-xs font-bold px-3 py-1.5 rounded-none"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHapusBerita(item.id, item.judul)}
                        className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 text-xs font-bold px-3 py-1.5 rounded-none"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>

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
                            key={`${item.id}-komen-${idx}`}
                            className="bg-slate-950 border border-slate-800 px-3 py-2 flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-sky-300">{komen.nama}</div>
                              <p className="text-xs text-slate-300 mt-0.5 break-words">
                                {komen.isi}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleHapusKomentar(item, idx)}
                              className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold px-2.5 py-1 uppercase shrink-0 rounded-none"
                            >
                              Hapus
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
