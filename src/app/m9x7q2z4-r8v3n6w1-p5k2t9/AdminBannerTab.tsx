'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  BannerSlotConfig,
  DEFAULT_BANNER_SLOTS,
  normalizeBannerSlots,
} from '@/components/Navbar';

interface AdminBannerTabProps {
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export default function AdminBannerTab({ onNotify }: AdminBannerTabProps) {
  const [bannerSlots, setBannerSlots] = useState<BannerSlotConfig[]>(DEFAULT_BANNER_SLOTS);
  const [bannerFiles, setBannerFiles] = useState<(File | null)[]>([null, null, null, null]);
  const [statusBanner, setStatusBanner] = useState('');
  const [savingBanner, setSavingBanner] = useState(false);

  useEffect(() => {
    let active = true;

    async function muatPengaturanBanner() {
      const { data, error } = await supabase
        .from('pengaturan_banner')
        .select('items')
        .eq('id', 1)
        .maybeSingle();

      if (!active) return;

      if (error) {
        onNotify('error', 'Gagal memuat pengaturan banner: ' + error.message);
        return;
      }

      if (data?.items) {
        setBannerSlots(normalizeBannerSlots(data.items));
      }
    }

    muatPengaturanBanner();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateSlotField = (
    index: number,
    field: keyof BannerSlotConfig,
    value: string | number
  ) => {
    setBannerSlots((prev) =>
      prev.map((slot, idx) => (idx === index ? { ...slot, [field]: value } : slot))
    );
  };

  const handleSimpanBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBanner(true);
    setStatusBanner('Menyimpan konfigurasi banner...');

    const nextSlots = [...bannerSlots];

    for (let i = 0; i < nextSlots.length; i++) {
      const file = bannerFiles[i];
      if (!file) continue;

      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileName = `banner-slot-${i + 1}-${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage
        .from('berita-images')
        .upload(fileName, file);

      if (uploadError) {
        const msg = `Gagal upload gambar kotak #${i + 1}: ${uploadError.message}`;
        setStatusBanner(msg);
        onNotify('error', msg);
        setSavingBanner(false);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from('berita-images')
        .getPublicUrl(fileName);

      if (publicUrlData?.publicUrl) {
        nextSlots[i] = {
          ...nextSlots[i],
          url: publicUrlData.publicUrl,
        };
      }
    }

    const normalizedToSave = normalizeBannerSlots(nextSlots);

    const { error } = await supabase
      .from('pengaturan_banner')
      .upsert(
        { id: 1, items: normalizedToSave, updated_at: new Date().toISOString() },
        { onConflict: 'id' }
      );

    if (error) {
      const msg = 'Gagal menyimpan banner: ' + error.message;
      setStatusBanner(msg);
      onNotify('error', msg);
    } else {
      setBannerSlots(normalizedToSave);
      setBannerFiles([null, null, null, null]);
      const msg = 'Pengaturan 4 kotak banner berhasil disimpan!';
      setStatusBanner(msg);
      onNotify('success', msg);
    }

    setSavingBanner(false);
  };

  return (
    <form
      onSubmit={handleSimpanBanner}
      className="bg-slate-950 p-4 sm:p-6 rounded-none border border-slate-800 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-sky-400">
            Pengaturan 4 Kotak Header (Zoom &amp; Crop)
          </h2>
          <p className="text-[11px] text-slate-400">
            Ganti gambar tiap kotak, atur zoom, dan geser posisi X/Y untuk menentukan bagian yang ter-crop.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setBannerSlots(DEFAULT_BANNER_SLOTS);
            setBannerFiles([null, null, null, null]);
            onNotify('info', 'Pengaturan banner dikembalikan ke default.');
          }}
          className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-none shrink-0"
        >
          Reset Default
        </button>
      </div>

      <div className="space-y-2">
        <span className="text-[11px] font-bold uppercase text-slate-400 block">
          Pratinjau Kotak di Header
        </span>
        <div className="w-full max-w-[34rem] h-28 overflow-hidden relative rounded-xl border border-slate-700 bg-slate-900">
          <div className="grid grid-cols-4 gap-1.5 w-full h-full banner-slanted rounded-xl overflow-hidden p-0.5 bg-slate-950/60">
            {bannerSlots.map((slot, idx) => (
              <div
                key={idx}
                className="w-full h-full overflow-hidden bg-slate-950 rounded-md relative"
              >
                <img
                  src={slot.url}
                  alt={`Preview Kotak ${idx + 1}`}
                  style={{
                    objectPosition: `${slot.posX}% ${slot.posY}%`,
                    transform: `scale(${slot.scale})`,
                    transformOrigin: `${slot.posX}% ${slot.posY}%`,
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {bannerSlots.map((slot, idx) => (
          <div
            key={idx}
            className="bg-slate-900 border border-slate-800 rounded-none p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-yellow-400 uppercase">
                Kotak #{idx + 1}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Zoom {slot.scale.toFixed(1)}x • X {slot.posX}% / Y {slot.posY}%
              </span>
            </div>

            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const chosen = e.target.files?.[0] || null;
                setBannerFiles((prev) => prev.map((f, i) => (i === idx ? chosen : f)));
                if (chosen) {
                  const previewUrl = URL.createObjectURL(chosen);
                  updateSlotField(idx, 'url', previewUrl);
                }
              }}
              className="w-full bg-slate-950 border border-slate-700 rounded-none p-2 text-xs text-slate-300"
            />

            <div className="space-y-2 text-[11px]">
              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Zoom (Perbesar)</span>
                  <span>{slot.scale.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={2.5}
                  step={0.1}
                  value={slot.scale}
                  onChange={(e) => updateSlotField(idx, 'scale', Number(e.target.value))}
                  className="w-full accent-yellow-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Geser Horizontal / Crop Kiri-Kanan</span>
                  <span>{slot.posX}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={slot.posX}
                  onChange={(e) => updateSlotField(idx, 'posX', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Geser Vertikal / Crop Atas-Bawah</span>
                  <span>{slot.posY}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={slot.posY}
                  onChange={(e) => updateSlotField(idx, 'posY', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        type="submit"
        disabled={savingBanner}
        className="w-full bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold text-xs uppercase py-3 rounded-none disabled:opacity-60"
      >
        {savingBanner ? 'Menyimpan Banner...' : 'Simpan Pengaturan 4 Kotak Banner'}
      </button>

      {statusBanner && (
        <p className="text-xs text-center text-sky-400 font-bold">{statusBanner}</p>
      )}
    </form>
  );
}
