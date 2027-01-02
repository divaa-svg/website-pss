'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import BeritaImageEditor from './BeritaImageEditor';
import BeritaKomentarList from './BeritaKomentarList';
import {
  BeritaAdminRow,
  BeritaKomentarRow,
  computeCropRect,
  CropAspectOption,
  DraftImageItem,
  ExistingImageItem,
  formatTanggalIndonesia,
  kompresGambarSebelumUpload,
  makeExistingImageItems,
  parseGambarList,
  parseKomentarList,
  parseTanggalKeInput,
} from './beritaImageUtils';

export type { BeritaAdminRow, BeritaKomentarRow };

interface BeritaSortableRow extends BeritaAdminRow {
  urutan?: number | null;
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

export default function AdminBeritaTab({
  onNotify,
  onConfirm,
  onSetConfirmProcessing,
  onClearConfirm,
}: AdminBeritaTabProps) {
  const [daftarBerita, setDaftarBerita] = useState<BeritaSortableRow[]>([]);
  const [loadingBerita, setLoadingBerita] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  // State drag-and-drop antrean berita
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);

  const [editId, setEditId] = useState<number | null>(null);
  const [judulBerita, setJudulBerita] = useState('');
  const [kategoriBerita, setKategoriBerita] = useState('');
  const [tanggalBeritaInput, setTanggalBeritaInput] = useState('');
  const [waktuBeritaInput, setWaktuBeritaInput] = useState('');
  const [gambarLamaList, setGambarLamaList] = useState<ExistingImageItem[]>([]);
  const [draftImages, setDraftImages] = useState<DraftImageItem[]>([]);
  const [ringkasanBerita, setRingkasanBerita] = useState('');
  const [isiBerita, setIsiBerita] = useState('');
  const [statusBerita, setStatusBerita] = useState('');
  const [submittingBerita, setSubmittingBerita] = useState(false);

  // State editor gambar
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [editingExistingUrl, setEditingExistingUrl] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState<string>('');
  const [editorSourceUrl, setEditorSourceUrl] = useState<string>('');
  const [editorIsBlobUrl, setEditorIsBlobUrl] = useState<boolean>(false);
  const [editorImgSize, setEditorImgSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  const [aspectRatio, setAspectRatio] = useState<CropAspectOption>('free');
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [applyingEdit, setApplyingEdit] = useState<boolean>(false);

  const draftImagesRef = useRef<DraftImageItem[]>([]);
  const editorSourceUrlRef = useRef<string>('');
  const editorIsBlobUrlRef = useRef<boolean>(false);

  useEffect(() => {
    draftImagesRef.current = draftImages;
  }, [draftImages]);

  useEffect(() => {
    editorSourceUrlRef.current = editorSourceUrl;
    editorIsBlobUrlRef.current = editorIsBlobUrl;
  }, [editorSourceUrl, editorIsBlobUrl]);

  useEffect(() => {
    return () => {
      draftImagesRef.current.forEach((d) => URL.revokeObjectURL(d.previewUrl));
      if (editorSourceUrlRef.current && editorIsBlobUrlRef.current) {
        URL.revokeObjectURL(editorSourceUrlRef.current);
      }
    };
  }, []);

  const muatDaftarBerita = async () => {
    setLoadingBerita(true);

    const withOrder = await supabase
      .from('berita')
      .select('id, judul, kategori, tanggal, ringkasan, isi, gambar, komentar, urutan')
      .order('urutan', { ascending: true, nullsFirst: false })
      .order('id', { ascending: false });

    if (!withOrder.error && withOrder.data) {
      setDaftarBerita(withOrder.data as BeritaSortableRow[]);
      setLoadingBerita(false);
      return;
    }

    // Fallback jika kolom `urutan` belum ada di tabel
    const { data, error } = await supabase
      .from('berita')
      .select('id, judul, kategori, tanggal, ringkasan, isi, gambar, komentar')
      .order('id', { ascending: false });

    if (error) {
      onNotify('error', 'Gagal memuat daftar berita: ' + error.message);
    } else if (data) {
      setDaftarBerita(data as BeritaSortableRow[]);
    }
    setLoadingBerita(false);
  };

  useEffect(() => {
    muatDaftarBerita();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const simpanUrutanKeSupabase = async (orderedList: BeritaSortableRow[]) => {
    setSavingOrder(true);
    try {
      for (let idx = 0; idx < orderedList.length; idx++) {
        const row = orderedList[idx];
        const nextUrutan = idx + 1;
        const { error } = await supabase
          .from('berita')
          .update({ urutan: nextUrutan })
          .eq('id', row.id);

        if (error) {
          onNotify(
            'error',
            'Gagal menyimpan urutan ke database (pastikan kolom `urutan` bertipe integer sudah ada di tabel `berita`): ' +
              error.message
          );
          setSavingOrder(false);
          return;
        }
      }

      setDaftarBerita((prev) =>
        orderedList.map((item, idx) => ({
          ...item,
          urutan: idx + 1,
        }))
      );
      onNotify('success', 'Urutan antrean berita berhasil disimpan.');
    } finally {
      setSavingOrder(false);
    }
  };

  const pindahkanBerita = async (sourceId: number, targetId: number) => {
    if (sourceId === targetId) return;
    const fromIndex = daftarBerita.findIndex((b) => b.id === sourceId);
    const toIndex = daftarBerita.findIndex((b) => b.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const updated = [...daftarBerita];
    const [movedItem] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, movedItem);

    setDaftarBerita(updated);
    await simpanUrutanKeSupabase(updated);
  };

  const resetEditorTransform = () => {
    setZoom(1);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setAspectRatio('free');
    setPan({ x: 0, y: 0 });
  };

  const tutupEditorGambar = useCallback(() => {
    if (editorSourceUrlRef.current && editorIsBlobUrlRef.current) {
      URL.revokeObjectURL(editorSourceUrlRef.current);
    }
    setEditingDraftId(null);
    setEditingExistingUrl(null);
    setEditingLabel('');
    setEditorSourceUrl('');
    setEditorIsBlobUrl(false);
    setEditorImgSize({ w: 0, h: 0 });
    setZoom(1);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setAspectRatio('free');
    setPan({ x: 0, y: 0 });
  }, []);

  const bukaEditorDraft = (item: DraftImageItem) => {
    if (editorSourceUrlRef.current && editorIsBlobUrlRef.current) {
      URL.revokeObjectURL(editorSourceUrlRef.current);
    }
    const url = URL.createObjectURL(item.currentFile);
    setEditingDraftId(item.id);
    setEditingExistingUrl(null);
    setEditingLabel(item.currentFile.name);
    setEditorSourceUrl(url);
    setEditorIsBlobUrl(true);
    resetEditorTransform();
  };

  const bukaEditorGambarTersimpan = (item: ExistingImageItem, index: number) => {
    if (editorSourceUrlRef.current && editorIsBlobUrlRef.current) {
      URL.revokeObjectURL(editorSourceUrlRef.current);
    }
    setEditingDraftId(null);
    setEditingExistingUrl(item.url);
    setEditingLabel(`Foto Tersimpan #${index + 1}`);
    setEditorSourceUrl(item.url);
    setEditorIsBlobUrl(false);
    resetEditorTransform();
  };

  const handlePilihFileGambar = (filesList: FileList | null) => {
    const selected = Array.from(filesList || []).filter((f) => f.type.startsWith('image/'));
    if (selected.length === 0) return;

    const baru: DraftImageItem[] = selected.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      originalFile: file,
      currentFile: file,
      previewUrl: URL.createObjectURL(file),
      edited: false,
    }));

    setDraftImages((prev) => {
      const next = [...prev, ...baru];
      if (!editingDraftId && !editingExistingUrl && baru.length > 0) {
        const first = baru[0];
        const url = URL.createObjectURL(first.currentFile);
        if (editorSourceUrlRef.current && editorIsBlobUrlRef.current) {
          URL.revokeObjectURL(editorSourceUrlRef.current);
        }
        setEditingDraftId(first.id);
        setEditingExistingUrl(null);
        setEditingLabel(first.currentFile.name);
        setEditorSourceUrl(url);
        setEditorIsBlobUrl(true);
        resetEditorTransform();
      }
      return next;
    });
  };

  const hapusDraftGambar = (id: string) => {
    setDraftImages((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
    if (editingDraftId === id) {
      tutupEditorGambar();
    }
  };

  const hapusGambarTersimpan = (id: string, url: string) => {
    setGambarLamaList((prev) => prev.filter((item) => item.id !== id));
    setDraftImages((prev) => prev.filter((d) => d.replacesExistingUrl !== url));
    if (editingExistingUrl === url) {
      tutupEditorGambar();
    }
  };

  const resetKeFileAsli = (id: string) => {
    setDraftImages((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        URL.revokeObjectURL(item.previewUrl);
        const freshUrl = URL.createObjectURL(item.originalFile);
        if (editingDraftId === id) {
          if (editorSourceUrlRef.current && editorIsBlobUrlRef.current) {
            URL.revokeObjectURL(editorSourceUrlRef.current);
          }
          setEditingLabel(item.originalFile.name);
          setEditorSourceUrl(freshUrl);
          setEditorIsBlobUrl(true);
          resetEditorTransform();
        }
        return {
          ...item,
          currentFile: item.originalFile,
          previewUrl: freshUrl,
          edited: false,
        };
      })
    );
  };

  const terapkanHasilEditGambar = async ({ boxW, boxH }: { boxW: number; boxH: number }) => {
    if ((!editingDraftId && !editingExistingUrl) || !editorSourceUrl) return;
    setApplyingEdit(true);

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () =>
          reject(
            new Error(
              'Gagal memuat gambar ke kanvas (pastikan akses CORS gambar diizinkan)'
            )
          );
        img.src = editorSourceUrl;
      });

      const natW = img.naturalWidth || img.width || 1200;
      const natH = img.naturalHeight || img.height || 800;

      const rad = (rotation * Math.PI) / 180;
      const isSwapped = rotation % 180 !== 0;
      const rotatedW = isSwapped ? natH : natW;
      const rotatedH = isSwapped ? natW : natH;

      const { sx, sy, cropW, cropH } = computeCropRect(
        rotatedW,
        rotatedH,
        boxW,
        boxH,
        zoom,
        pan,
        aspectRatio
      );

      const fullCanvas = document.createElement('canvas');
      fullCanvas.width = rotatedW;
      fullCanvas.height = rotatedH;
      const fullCtx = fullCanvas.getContext('2d');
      if (!fullCtx) throw new Error('Canvas tidak didukung browser');

      fullCtx.save();
      fullCtx.translate(rotatedW / 2, rotatedH / 2);
      fullCtx.rotate(rad);
      fullCtx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      fullCtx.drawImage(img, -natW / 2, -natH / 2, natW, natH);
      fullCtx.restore();

      const maxOutSide = 1600;
      const scaleOut = Math.min(1, maxOutSide / Math.max(cropW, cropH));
      const outW = Math.max(1, Math.round(cropW * scaleOut));
      const outH = Math.max(1, Math.round(cropH * scaleOut));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const outCtx = outCanvas.getContext('2d');
      if (!outCtx) throw new Error('Canvas output gagal dibuat');

      outCtx.drawImage(fullCanvas, sx, sy, cropW, cropH, 0, 0, outW, outH);

      const targetDraft = editingDraftId
        ? draftImages.find((d) => d.id === editingDraftId)
        : undefined;
      const usePng =
        targetDraft?.originalFile.type === 'image/png' ||
        /\.png(\?|$)/i.test(editorSourceUrl);
      const mimeType = usePng ? 'image/png' : 'image/jpeg';
      const quality = usePng ? undefined : 0.84;

      const blob = await new Promise<Blob | null>((resolve, reject) => {
        try {
          outCanvas.toBlob(resolve, mimeType, quality);
        } catch {
          reject(
            new Error(
              'Browser memblokir ekspor gambar lintas asal (CORS). Cek pengaturan CORS bucket gambar.'
            )
          );
        }
      });
      if (!blob) throw new Error('Gagal mengekspor hasil edit gambar');

      const ext = usePng ? 'png' : 'jpg';

      if (editingDraftId && targetDraft) {
        const baseName = targetDraft.originalFile.name.replace(/\.[^/.]+$/, '');
        const editedFile = new File([blob], `${baseName}-edit.${ext}`, { type: mimeType });
        const newPreviewUrl = URL.createObjectURL(editedFile);

        setDraftImages((prev) =>
          prev.map((item) => {
            if (item.id !== editingDraftId) return item;
            URL.revokeObjectURL(item.previewUrl);
            return {
              ...item,
              currentFile: editedFile,
              previewUrl: newPreviewUrl,
              edited: true,
            };
          })
        );
      } else if (editingExistingUrl) {
        const editedFile = new File([blob], `gambar-berita-edit.${ext}`, { type: mimeType });
        const newPreviewUrl = URL.createObjectURL(editedFile);
        const existingUrlToReplace = editingExistingUrl;

        setDraftImages((prev) => {
          const filtered = prev.filter((d) => {
            if (d.replacesExistingUrl === existingUrlToReplace) {
              URL.revokeObjectURL(d.previewUrl);
              return false;
            }
            return true;
          });
          return [
            ...filtered,
            {
              id: `${Date.now()}-reedit-${Math.random().toString(36).slice(2, 7)}`,
              originalFile: editedFile,
              currentFile: editedFile,
              previewUrl: newPreviewUrl,
              edited: true,
              replacesExistingUrl: existingUrlToReplace,
            },
          ];
        });
      }

      onNotify(
        'success',
        'Hasil edit gambar siap. Klik "Simpan Perubahan Berita" untuk memperbarui berita.'
      );
      tutupEditorGambar();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memproses gambar';
      onNotify('error', msg);
    } finally {
      setApplyingEdit(false);
    }
  };

  const resetFormBerita = () => {
    draftImages.forEach((d) => URL.revokeObjectURL(d.previewUrl));
    tutupEditorGambar();
    setEditId(null);
    setJudulBerita('');
    setKategoriBerita('');
    setTanggalBeritaInput('');
    setWaktuBeritaInput('');
    setGambarLamaList([]);
    setDraftImages([]);
    setRingkasanBerita('');
    setIsiBerita('');
  };

  const handleMulaiEdit = (item: BeritaAdminRow) => {
    draftImages.forEach((d) => URL.revokeObjectURL(d.previewUrl));
    tutupEditorGambar();
    const parsed = parseTanggalKeInput(item.tanggal);
    const existingUrls = parseGambarList(item.gambar);
    const existingItems = makeExistingImageItems(existingUrls);
    setEditId(item.id);
    setJudulBerita(item.judul);
    setKategoriBerita(item.kategori || '');
    setTanggalBeritaInput(parsed.tanggal);
    setWaktuBeritaInput(parsed.waktu);
    setGambarLamaList(existingItems);
    setDraftImages([]);
    setRingkasanBerita(item.ringkasan);
    setIsiBerita(item.isi);

    if (existingItems.length > 0) {
      bukaEditorGambarTersimpan(existingItems[0], 0);
    }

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

  const handleSimpanBalasanKomentar = async (
    beritaItem: BeritaAdminRow,
    komentarIdx: number,
    balasan: string | null
  ): Promise<boolean> => {
    const daftarKomentarSaatIni = parseKomentarList(beritaItem.komentar);
    if (!daftarKomentarSaatIni[komentarIdx]) return false;

    const komentarTerbaru = daftarKomentarSaatIni.map((item, idx) =>
      idx === komentarIdx ? { ...item, balasan } : item
    );

    const { error } = await supabase
      .from('berita')
      .update({ komentar: komentarTerbaru })
      .eq('id', beritaItem.id);

    if (error) {
      onNotify('error', 'Gagal menyimpan balasan admin: ' + error.message);
      return false;
    }

    setDaftarBerita((prev) =>
      prev.map((row) =>
        row.id === beritaItem.id ? { ...row, komentar: komentarTerbaru } : row
      )
    );
    onNotify(
      'success',
      balasan ? 'Balasan admin berhasil disimpan.' : 'Balasan admin berhasil dihapus.'
    );
    return true;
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
      draftImages.length > 0
        ? `Mengompres & mengunggah ${draftImages.length} gambar...`
        : editId
        ? 'Menyimpan perubahan berita...'
        : 'Menyimpan berita...';
    setStatusBerita(prosesText);

    const uploadedByDraftId = new Map<string, string>();

    for (let i = 0; i < draftImages.length; i++) {
      const draft = draftImages[i];
      const fileSiapUpload = await kompresGambarSebelumUpload(draft.currentFile);
      const safeName = fileSiapUpload.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileName = `berita-${Date.now()}-${i}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from('berita-images')
        .upload(fileName, fileSiapUpload);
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
        uploadedByDraftId.set(draft.id, publicURLData.publicUrl);
      }
    }

    let finalImages: string[] = [];

    if (editId) {
      const replacedUrls = new Set<string>();
      const additionalUploadedUrls: string[] = [];

      draftImages.forEach((d) => {
        const uploadedUrl = uploadedByDraftId.get(d.id);
        if (!uploadedUrl) return;
        if (d.replacesExistingUrl) {
          replacedUrls.add(d.replacesExistingUrl);
        } else {
          additionalUploadedUrls.push(uploadedUrl);
        }
      });

      const mergedExisting = gambarLamaList.map((existing) => {
        const replacementDraft = draftImages.find(
          (d) => d.replacesExistingUrl === existing.url
        );
        if (replacementDraft && uploadedByDraftId.has(replacementDraft.id)) {
          return uploadedByDraftId.get(replacementDraft.id)!;
        }
        return existing.url;
      });

      finalImages = [
        ...mergedExisting.filter((u) => !replacedUrls.has(u) || mergedExisting.includes(u)),
        ...additionalUploadedUrls,
      ];

      if (finalImages.length === 0) {
        finalImages = ['/assets/01.jpeg'];
      }
    } else {
      const newUrls = draftImages
        .map((d) => uploadedByDraftId.get(d.id))
        .filter((u): u is string => Boolean(u));
      finalImages = newUrls.length > 0 ? newUrls : ['/assets/01.jpeg'];
    }

    const tanggalTerformat = formatTanggalIndonesia(tanggalBeritaInput, waktuBeritaInput);
    const kategoriFinal = kategoriBerita.trim() || 'UMUM';

    const minUrutan =
      daftarBerita.length > 0
        ? Math.min(...daftarBerita.map((b, idx) => b.urutan ?? idx + 1)) - 1
        : 1;

    const payload: Record<string, unknown> = {
      judul: judulBerita,
      kategori: kategoriFinal,
      tanggal: tanggalTerformat,
      ringkasan: ringkasanBerita,
      isi: isiBerita,
      gambar: JSON.stringify(finalImages),
    };

    if (!editId) {
      payload.urutan = minUrutan;
    }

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

  const activeDraft = editingDraftId
    ? draftImages.find((d) => d.id === editingDraftId) || null
    : null;
  const isEditorOpen = Boolean(editorSourceUrl && (activeDraft || editingExistingUrl));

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
            placeholder="Kategori (Opsional, default: UMUM)"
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

        <div className="space-y-3 bg-slate-900/60 border border-slate-800 p-3.5">
          {editId && gambarLamaList.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-yellow-400">
                Gambar Tersimpan Saat Ini (Klik &ldquo;Edit Gambar&rdquo; langsung tanpa upload file baru)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {gambarLamaList.map((item, idx) => {
                  const pendingReplacement = draftImages.find(
                    (d) => d.replacesExistingUrl === item.url
                  );
                  const isCurrentlyEditing = editingExistingUrl === item.url;
                  const thumbSrc = pendingReplacement ? pendingReplacement.previewUrl : item.url;

                  return (
                    <div
                      key={item.id}
                      className={`bg-slate-950 border p-2 space-y-2 ${
                        isCurrentlyEditing ? 'border-sky-400' : 'border-slate-800'
                      }`}
                    >
                      <div className="relative aspect-video bg-slate-900 overflow-hidden">
                        <img
                          src={thumbSrc}
                          alt={`Foto tersimpan ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-1 left-1 bg-slate-950/85 text-yellow-400 text-[10px] font-bold px-1.5 py-0.5">
                          #{idx + 1}
                        </span>
                        {pendingReplacement && (
                          <span className="absolute top-1 right-1 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 uppercase">
                            Diedit
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          onClick={() => bukaEditorGambarTersimpan(item, idx)}
                          className="flex-1 bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-bold py-1 px-1.5 uppercase"
                        >
                          Edit Gambar
                        </button>
                        <button
                          type="button"
                          onClick={() => hapusGambarTersimpan(item.id, item.url)}
                          className="bg-red-600/80 hover:bg-red-600 text-white text-[10px] font-bold py-1 px-1.5 uppercase"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-slate-300">
              {editId
                ? 'Tambah / Unggah Gambar Baru (Opsional)'
                : 'Gambar Berita (Bisa pilih lebih dari 1 gambar & edit sebelum diunggah)'}
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                handlePilihFileGambar(e.target.files);
                e.currentTarget.value = '';
              }}
              className="w-full bg-slate-900 border border-slate-700 rounded-none p-2 text-xs text-slate-300"
            />
          </div>

          {draftImages.filter((d) => !d.replacesExistingUrl).length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              {draftImages
                .filter((d) => !d.replacesExistingUrl)
                .map((item, idx) => (
                  <div
                    key={item.id}
                    className={`bg-slate-950 border p-2 space-y-2 ${
                      editingDraftId === item.id ? 'border-sky-400' : 'border-slate-800'
                    }`}
                  >
                    <div className="relative aspect-video bg-slate-900 overflow-hidden">
                      <img
                        src={item.previewUrl}
                        alt={item.currentFile.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-1 left-1 bg-slate-950/85 text-yellow-400 text-[10px] font-bold px-1.5 py-0.5">
                        Baru #{idx + 1}
                      </span>
                      {item.edited && (
                        <span className="absolute top-1 right-1 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 uppercase">
                          Diedit
                        </span>
                      )}
                    </div>
                    <p
                      className="text-[10px] text-slate-300 truncate"
                      title={item.currentFile.name}
                    >
                      {item.currentFile.name}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => bukaEditorDraft(item)}
                        className="flex-1 bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-bold py-1 px-1.5 uppercase"
                      >
                        Edit
                      </button>
                      {item.edited && (
                        <button
                          type="button"
                          onClick={() => resetKeFileAsli(item.id)}
                          title="Kembalikan ke gambar asli"
                          className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold py-1 px-1.5"
                        >
                          Reset
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => hapusDraftGambar(item.id)}
                        className="bg-red-600/80 hover:bg-red-600 text-white text-[10px] font-bold py-1 px-1.5 uppercase"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {isEditorOpen && (
            <BeritaImageEditor
              editingLabel={editingLabel}
              editorSourceUrl={editorSourceUrl}
              editorImgSize={editorImgSize}
              onSetEditorImgSize={setEditorImgSize}
              zoom={zoom}
              onChangeZoom={setZoom}
              rotation={rotation}
              onChangeRotation={setRotation}
              flipH={flipH}
              onToggleFlipH={() => setFlipH((f) => !f)}
              flipV={flipV}
              onToggleFlipV={() => setFlipV((f) => !f)}
              aspectRatio={aspectRatio}
              onChangeAspectRatio={setAspectRatio}
              pan={pan}
              onChangePan={setPan}
              onResetTransform={resetEditorTransform}
              onClose={tutupEditorGambar}
              applyingEdit={applyingEdit}
              onApply={terapkanHasilEditGambar}
            />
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-yellow-400">
              Daftar Berita Tersimpan
            </h2>
            <p className="text-[11px] text-slate-400">
              Seret ikon <span className="font-mono text-sky-300">⋮⋮</span> ke atas atau ke bawah untuk mengatur urutan antrean berita.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {savingOrder && (
              <span className="text-[11px] text-sky-400 font-semibold">Menyimpan urutan...</span>
            )}
            <button
              type="button"
              onClick={muatDaftarBerita}
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1 rounded-none"
            >
              Refresh
            </button>
          </div>
        </div>

        {loadingBerita ? (
          <p className="text-xs text-slate-400">Memuat daftar berita...</p>
        ) : daftarBerita.length === 0 ? (
          <p className="text-xs text-slate-400">Belum ada berita di database.</p>
        ) : (
          <div className="divide-y divide-slate-800">
            {daftarBerita.map((item, index) => {
              const jumlahFoto = parseGambarList(item.gambar).length;
              const komentarList = parseKomentarList(item.komentar);
              const isDragTarget = dragOverId === item.id && draggedId !== item.id;

              return (
                <div
                  key={item.id}
                  draggable={!savingOrder}
                  onDragStart={(e) => {
                    setDraggedId(item.id);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(item.id));
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverId !== item.id) {
                      setDragOverId(item.id);
                    }
                  }}
                  onDrop={async (e) => {
                    e.preventDefault();
                    const rawSource = e.dataTransfer.getData('text/plain');
                    const sourceId = draggedId ?? Number(rawSource);
                    setDraggedId(null);
                    setDragOverId(null);
                    if (sourceId && !Number.isNaN(sourceId)) {
                      await pindahkanBerita(sourceId, item.id);
                    }
                  }}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                  className={`py-4 space-y-3 transition-colors ${
                    draggedId === item.id ? 'opacity-60 bg-slate-900/70' : ''
                  } ${
                    isDragTarget
                      ? 'border-t-2 border-t-yellow-400 bg-sky-950/20'
                      : ''
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        title="Geser ke atas atau ke bawah"
                        aria-label={`Geser posisi berita ${item.judul}`}
                        className="mt-0.5 px-1.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-yellow-400 text-xs font-mono cursor-grab active:cursor-grabbing shrink-0 select-none"
                      >
                        ⋮⋮
                      </button>

                      <div className="min-w-0">
                        <div className="text-[11px] text-sky-400 font-semibold uppercase flex flex-wrap items-center gap-x-1.5">
                          <span className="text-yellow-400 font-mono">#{index + 1}</span>
                          <span>•</span>
                          <span>{item.kategori || 'UMUM'}</span>
                          <span>•</span>
                          <span className="text-slate-400 font-normal">{item.tanggal}</span>
                          {jumlahFoto > 1 && (
                            <span className="text-yellow-400 font-bold">({jumlahFoto} foto)</span>
                          )}
                          <span className="text-slate-300 font-bold">
                            • {komentarList.length} komentar
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-white truncate">{item.judul}</h3>
                        <p className="text-xs text-slate-400 line-clamp-1">{item.ringkasan}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 sm:ml-2">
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

                  <BeritaKomentarList
                    beritaId={item.id}
                    komentarList={komentarList}
                    onHapusKomentar={(idx) => handleHapusKomentar(item, idx)}
                    onSimpanBalasan={(idx, balasan) =>
                      handleSimpanBalasanKomentar(item, idx, balasan)
                    }
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
