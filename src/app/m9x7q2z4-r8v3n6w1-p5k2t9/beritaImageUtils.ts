export interface BeritaKomentarRow {
  nama: string;
  isi: string;
  balasan?: string | null;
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

export interface DraftImageItem {
  id: string;
  originalFile: File;
  currentFile: File;
  previewUrl: string;
  edited: boolean;
  replacesExistingUrl?: string;
}

export interface ExistingImageItem {
  id: string;
  url: string;
}

export type CropAspectOption = 'free' | '16:9' | '4:3' | '1:1';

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

export function formatTanggalIndonesia(dateInput: string, waktuInput?: string): string {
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

export function parseTanggalKeInput(raw: string): { tanggal: string; waktu: string } {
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

export function parseGambarList(raw: string | string[] | null | undefined): string[] {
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

export function parseKomentarList(
  raw: BeritaKomentarRow[] | string | null | undefined
): BeritaKomentarRow[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .filter(
        (item): item is BeritaKomentarRow =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.nama === 'string' &&
          typeof item.isi === 'string'
      )
      .map((item) => ({
        nama: item.nama,
        isi: item.isi,
        balasan: typeof item.balasan === 'string' ? item.balasan : null,
      }));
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

export function getAspectRatioValue(aspect: CropAspectOption, imgW: number, imgH: number): number {
  if (aspect === '16:9') return 16 / 9;
  if (aspect === '4:3') return 4 / 3;
  if (aspect === '1:1') return 1;
  return imgW > 0 && imgH > 0 ? imgW / imgH : 16 / 9;
}

export function makeExistingImageItems(urls: string[]): ExistingImageItem[] {
  return urls.map((url, idx) => ({
    id: `existing-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    url,
  }));
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function computeCropRect(
  rotatedW: number,
  rotatedH: number,
  boxW: number,
  boxH: number,
  currentZoom: number,
  currentPan: { x: number; y: number },
  currentAspect: CropAspectOption
) {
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
}

export async function kompresGambarSebelumUpload(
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
