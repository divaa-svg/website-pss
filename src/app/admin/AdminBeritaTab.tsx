'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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

interface DraftImageItem {
  id: string;
  originalFile: File;
  currentFile: File;
  previewUrl: string;
  edited: boolean;
  replacesExistingUrl?: string;
}

interface ExistingImageItem {
  id: string;
  url: string;
}

type CropAspectOption = 'free' | '16:9' | '4:3' | '1:1';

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

function getAspectRatioValue(aspect: CropAspectOption, imgW: number, imgH: number): number {
  if (aspect === '16:9') return 16 / 9;
  if (aspect === '4:3') return 4 / 3;
  if (aspect === '1:1') return 1;
  return imgW > 0 && imgH > 0 ? imgW / imgH : 16 / 9;
}

function makeExistingImageItems(urls: string[]): ExistingImageItem[] {
  return urls.map((url, idx) => ({
    id: `existing-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    url,
  }));
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

async function kompresGambarSebelumUpload(
  file: File,
  maxSide = 1600,
  jpegQuality = 0.82
): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    return file;
  }

  if (file.size <= 400 * 1024) {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Gagal membaca gambar untuk dikompres'));
      img.src = objectUrl;
    });

    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) return file;

    const scale = Math.min(1, maxSide / Math.max(natW, natH));
    const targetW = Math.max(1, Math.round(natW * scale));
    const targetH = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((resolve) => {
      try {
        canvas.toBlob(
          resolve,
          outputMime,
          outputMime === 'image/jpeg' ? jpegQuality : undefined
        );
      } catch {
        resolve(null);
      }
    });

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const ext = outputMime === 'image/png' ? 'png' : 'jpg';
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    return new File([blob], `${baseName}.${ext}`, { type: outputMime });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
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
  const [isDraggingPan, setIsDraggingPan] = useState<boolean>(false);
  const [applyingEdit, setApplyingEdit] = useState<boolean>(false);

  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const previewBoxRef = useRef<HTMLDivElement | null>(null);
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
    setIsDraggingPan(false);
    dragStartRef.current = null;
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

  const computeCropRect = (
    rotatedW: number,
    rotatedH: number,
    boxW: number,
    boxH: number,
    currentZoom: number,
    currentPan: { x: number; y: number },
    currentAspect: CropAspectOption
  ) => {
    const baseScale = Math.min(boxW / rotatedW, boxH / rotatedH);
    const baseDispW = rotatedW * baseScale;
    const baseDispH = rotatedH * baseScale;

    const zoomedDispW = baseDispW * currentZoom;
    const zoomedDispH = baseDispH * currentZoom;

    const maxPanX = Math.max(0, (zoomedDispW - boxW) / 2);
    const maxPanY = Math.max(0, (zoomedDispH - boxH) / 2);

    const clampedPanX = clamp(currentPan.x, -maxPanX, maxPanX);
    const clampedPanY = clamp(currentPan.y, -maxPanY, maxPanY);

    const targetRatio =
      currentAspect === 'free'
        ? boxW / boxH
        : getAspectRatioValue(currentAspect, rotatedW, rotatedH);

    let cropW = (boxW / zoomedDispW) * rotatedW;
    let cropH = (boxH / zoomedDispH) * rotatedH;

    if (cropW / cropH > targetRatio) {
      cropW = cropH * targetRatio;
    } else if (cropW / cropH < targetRatio) {
      cropH = cropW / targetRatio;
    }

    cropW = clamp(cropW, 10, rotatedW);
    cropH = clamp(cropH, 10, rotatedH);

    const pxToRotX = rotatedW / Math.max(1, zoomedDispW);
    const pxToRotY = rotatedH / Math.max(1, zoomedDispH);

    const centerX = rotatedW / 2 - clampedPanX * pxToRotX;
    const centerY = rotatedH / 2 - clampedPanY * pxToRotY;

    const sx = clamp(centerX - cropW / 2, 0, Math.max(0, rotatedW - cropW));
    const sy = clamp(centerY - cropH / 2, 0, Math.max(0, rotatedH - cropH));

    return {
      sx,
      sy,
      cropW,
      cropH,
      maxPanX,
      maxPanY,
      clampedPanX,
      clampedPanY,
    };
  };

  const terapkanHasilEditGambar = async () => {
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

      const boxRect = previewBoxRef.current?.getBoundingClientRect();
      const boxW = Math.max(120, boxRect?.width || 400);
      const boxH = Math.max(120, boxRect?.height || 260);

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

    const payload = {
      judul: judulBerita,
      kategori: kategoriFinal,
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

  const activeDraft = editingDraftId
    ? draftImages.find((d) => d.id === editingDraftId) || null
    : null;
  const isEditorOpen = Boolean(editorSourceUrl && (activeDraft || editingExistingUrl));
  const isRotated90or270 = rotation % 180 !== 0;
  const displayAspect =
    aspectRatio === 'free'
      ? editorImgSize.w > 0 && editorImgSize.h > 0
        ? isRotated90or270
          ? `${editorImgSize.h} / ${editorImgSize.w}`
          : `${editorImgSize.w} / ${editorImgSize.h}`
        : '16 / 9'
      : aspectRatio.replace(':', ' / ');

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
            <div className="bg-slate-950 border border-sky-500/50 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 block">
                    Studio Edit Gambar (Crop, Zoom, Geser, Putar, Balik)
                  </span>
                  <span className="text-xs font-semibold text-white">{editingLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={tutupEditorGambar}
                  className="text-xs text-slate-400 hover:text-white px-2 py-1 border border-slate-700"
                >
                  Tutup Editor
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400 mr-1">Rasio Crop:</span>
                {(['free', '16:9', '4:3', '1:1'] as CropAspectOption[]).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => {
                      setAspectRatio(ratio);
                      setPan({ x: 0, y: 0 });
                    }}
                    className={`text-[11px] font-bold px-2.5 py-1 border ${
                      aspectRatio === ratio
                        ? 'bg-yellow-400 text-slate-950 border-yellow-400'
                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    {ratio === 'free' ? 'Asli / Bebas' : ratio}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 270) % 360)}
                  className="bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold px-2.5 py-1.5 border border-slate-700"
                >
                  Putar Kiri (-90°)
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold px-2.5 py-1.5 border border-slate-700"
                >
                  Putar Kanan (+90°)
                </button>
                <button
                  type="button"
                  onClick={() => setFlipH((f) => !f)}
                  className={`text-[11px] font-bold px-2.5 py-1.5 border ${
                    flipH
                      ? 'bg-sky-600 text-white border-sky-500'
                      : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                  }`}
                >
                  Balik Horizontal
                </button>
                <button
                  type="button"
                  onClick={() => setFlipV((f) => !f)}
                  className={`text-[11px] font-bold px-2.5 py-1.5 border ${
                    flipV
                      ? 'bg-sky-600 text-white border-sky-500'
                      : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                  }`}
                >
                  Balik Vertikal
                </button>
                <button
                  type="button"
                  onClick={resetEditorTransform}
                  className="bg-slate-900 hover:bg-slate-800 text-amber-300 text-[11px] font-bold px-2.5 py-1.5 border border-slate-700"
                >
                  Atur Ulang
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>Zoom / Perbesaran</span>
                  <span className="font-mono text-yellow-400">{zoom.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => {
                    const nextZoom = Number(e.target.value);
                    setZoom(nextZoom);
                    const boxRect = previewBoxRef.current?.getBoundingClientRect();
                    const boxW = Math.max(120, boxRect?.width || 400);
                    const boxH = Math.max(120, boxRect?.height || 260);
                    const natW = editorImgSize.w || 1200;
                    const natH = editorImgSize.h || 800;
                    const rotW = rotation % 180 !== 0 ? natH : natW;
                    const rotH = rotation % 180 !== 0 ? natW : natH;
                    const baseScale = Math.min(boxW / rotW, boxH / rotH);
                    const maxX = Math.max(0, (rotW * baseScale * nextZoom - boxW) / 2);
                    const maxY = Math.max(0, (rotH * baseScale * nextZoom - boxH) / 2);
                    setPan((prev) => ({
                      x: clamp(prev.x, -maxX, maxX),
                      y: clamp(prev.y, -maxY, maxY),
                    }));
                  }}
                  className="w-full accent-yellow-400 cursor-pointer"
                />
                <p className="text-[10px] text-slate-400">
                  Tip: Perbesar (zoom) lalu geser/drag gambar untuk memilih bagian yang ingin dipertahankan.
                </p>
              </div>

              <div className="flex justify-center bg-slate-900/90 border border-slate-800 p-3">
                <div
                  ref={previewBoxRef}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setIsDraggingPan(true);
                    dragStartRef.current = {
                      x: e.clientX,
                      y: e.clientY,
                      panX: pan.x,
                      panY: pan.y,
                    };
                  }}
                  onPointerMove={(e) => {
                    if (!isDraggingPan || !dragStartRef.current) return;
                    const boxRect = previewBoxRef.current?.getBoundingClientRect();
                    const boxW = Math.max(120, boxRect?.width || 400);
                    const boxH = Math.max(120, boxRect?.height || 260);
                    const natW = editorImgSize.w || 1200;
                    const natH = editorImgSize.h || 800;
                    const rotW = rotation % 180 !== 0 ? natH : natW;
                    const rotH = rotation % 180 !== 0 ? natW : natH;
                    const baseScale = Math.min(boxW / rotW, boxH / rotH);
                    const maxX = Math.max(0, (rotW * baseScale * zoom - boxW) / 2);
                    const maxY = Math.max(0, (rotH * baseScale * zoom - boxH) / 2);

                    const dx = e.clientX - dragStartRef.current.x;
                    const dy = e.clientY - dragStartRef.current.y;
                    setPan({
                      x: clamp(dragStartRef.current.panX + dx, -maxX, maxX),
                      y: clamp(dragStartRef.current.panY + dy, -maxY, maxY),
                    });
                  }}
                  onPointerUp={() => {
                    setIsDraggingPan(false);
                    dragStartRef.current = null;
                  }}
                  onPointerCancel={() => {
                    setIsDraggingPan(false);
                    dragStartRef.current = null;
                  }}
                  style={{ aspectRatio: displayAspect }}
                  className="relative w-full max-w-md max-h-72 overflow-hidden bg-black border-2 border-dashed border-yellow-400/80 cursor-grab active:cursor-grabbing select-none touch-none flex items-center justify-center"
                >
                  <img
                    src={editorSourceUrl}
                    alt="Pratinjau Edit"
                    crossOrigin="anonymous"
                    onLoad={(e) =>
                      setEditorImgSize({
                        w: e.currentTarget.naturalWidth,
                        h: e.currentTarget.naturalHeight,
                      })
                    }
                    draggable={false}
                    style={{
                      transform: `translate(${pan.x}px, ${pan.y}px) rotate(${rotation}deg) scale(${
                        zoom * (flipH ? -1 : 1)
                      }, ${zoom * (flipV ? -1 : 1)})`,
                      transformOrigin: 'center center',
                    }}
                    className="w-full h-full object-contain pointer-events-none transition-transform duration-75"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={tutupEditorGambar}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-4 py-2"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={applyingEdit}
                  onClick={terapkanHasilEditGambar}
                  className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold px-4 py-2 uppercase disabled:opacity-60"
                >
                  {applyingEdit ? 'Memproses...' : 'Terapkan Edit Gambar'}
                </button>
              </div>
            </div>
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
                        {item.kategori || 'UMUM'} •{' '}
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
