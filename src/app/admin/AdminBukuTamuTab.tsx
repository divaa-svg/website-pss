'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface BukuTamuRow {
  id: number;
  nama: string;
  asal: string;
  pesan: string;
  tanggal: string;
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

export default function AdminBukuTamuTab({
  onNotify,
  onConfirm,
  onSetConfirmProcessing,
  onClearConfirm,
}: AdminTabProps) {
  const [items, setItems] = useState<BukuTamuRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [nama, setNama] = useState('');
  const [asal, setAsal] = useState('Admin PSS');
  const [tanggalInput, setTanggalInput] = useState<string>(() => getTodayDateInput());
  const [pesan, setPesan] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('buku_tamu')
      .select('*')
      .order('id', { ascending: false });

    if (error) {
      onNotify('error', 'Gagal memuat buku tamu: ' + error.message);
    } else if (data) {
      setItems(data as BukuTamuRow[]);
    }
    setLoading(false);
  }, [onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim() || !pesan.trim()) return;
    setSubmitting(true);

    const tanggal = formatTanggalIndonesia(tanggalInput);

    const { error } = await supabase.from('buku_tamu').insert([
      {
        nama: nama.trim(),
        asal: asal.trim() || 'Admin PSS',
        pesan: pesan.trim(),
        tanggal,
      },
    ]);

    if (error) {
      onNotify('error', 'Gagal menyimpan catatan buku tamu: ' + error.message);
    } else {
      setNama('');
      setAsal('Admin PSS');
      setTanggalInput(getTodayDateInput());
      setPesan('');
      onNotify('success', 'Catatan buku tamu berhasil ditambahkan.');
      loadData();
    }
    setSubmitting(false);
  };

  const requestDelete = (item: BukuTamuRow) => {
    onConfirm({
      title: 'Hapus Catatan Buku Tamu',
      message: `Hapus pesan dari "${item.nama}"? Tindakan ini tidak bisa dibatalkan.`,
      confirmLabel: 'Ya, Hapus',
      danger: true,
      onConfirm: async () => {
        onSetConfirmProcessing(true);
        const { error } = await supabase.from('buku_tamu').delete().eq('id', item.id);
        onSetConfirmProcessing(false);
        onClearConfirm();

        if (error) {
          onNotify('error', 'Gagal menghapus pesan: ' + error.message);
        } else {
          setItems((prev) => prev.filter((row) => row.id !== item.id));
          onNotify('success', 'Catatan buku tamu dihapus.');
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-slate-950 border border-slate-800 p-5 space-y-3 rounded-none">
        <h3 className="font-heading font-bold text-sm uppercase text-yellow-400">
          Tambah Catatan Buku Tamu (Admin)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Nama Pengirim"
            required
            className="bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white rounded-none focus:outline-none focus:border-sky-500"
          />
          <input
            value={asal}
            onChange={(e) => setAsal(e.target.value)}
            placeholder="Asal / Instansi"
            className="bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white rounded-none focus:outline-none focus:border-sky-500"
          />
          <input
            type="date"
            value={tanggalInput}
            onChange={(e) => setTanggalInput(e.target.value)}
            aria-label="Tanggal Buku Tamu"
            required
            className="bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white rounded-none focus:outline-none focus:border-sky-500"
          />
        </div>
        <textarea
          value={pesan}
          onChange={(e) => setPesan(e.target.value)}
          rows={3}
          placeholder="Isi pesan buku tamu..."
          required
          className="w-full bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white rounded-none focus:outline-none focus:border-sky-500"
        />
        <button
          type="submit"
          disabled={submitting}
          className="bg-yellow-400 hover:bg-yellow-500 text-slate-950 font-bold text-xs uppercase px-5 py-2 rounded-none transition disabled:opacity-60"
        >
          {submitting ? 'Menyimpan...' : 'Simpan ke Buku Tamu'}
        </button>
      </form>

      <div className="bg-slate-950 border border-slate-800 p-5 rounded-none">
        <h3 className="font-heading font-bold text-sm uppercase text-slate-200 mb-4">
          Daftar Buku Tamu ({items.length})
        </h3>
        {loading ? (
          <p className="text-xs text-slate-400">Memuat data...</p>
        ) : items.length === 0 ? (
          <p className="text-xs text-slate-500">Belum ada catatan buku tamu.</p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="border border-slate-800 bg-slate-900 p-3.5 flex justify-between gap-4 rounded-none">
                <div>
                  <div className="text-xs font-bold text-white">
                    {item.nama} <span className="text-sky-400 font-normal">• {item.asal}</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{item.pesan}</p>
                  <span className="text-[10px] text-slate-500 block mt-1">{item.tanggal}</span>
                </div>
                <button
                  type="button"
                  onClick={() => requestDelete(item)}
                  className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold px-3 py-1.5 h-fit uppercase shrink-0 rounded-none"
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
}
