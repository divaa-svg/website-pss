'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  BeritaItem,
  BukuTamuItem,
  DokumentasiItem,
  Komentar,
  MitraItem,
  pssData,
} from '@/data/pssData';
import Navbar, { PageType } from './Navbar';
import Footer from './Footer';
import Modal from './Modal';
import InstagramSlider from './InstagramSlider';
import KomunitasDrawer from './KomunitasDrawer';
import StrukturView, { PengurusWithIg } from './StrukturView';
import BukuTamuView from './BukuTamuView';
import MitraView from './MitraView';
import SrawungView from './SrawungView';

const STORAGE_KEY_KOMENTAR = 'pss_own_komentar_map';

const VALID_PAGES: PageType[] = [
  'dashboard',
  'sejarah',
  'struktur',
  'dokumentasi',
  'berita',
  'bukutamu',
  'mitra',
  'srawung',
];

function parsePageParam(rawPage: string | null): PageType {
  const clean = (rawPage || '').toLowerCase() as PageType;
  return VALID_PAGES.includes(clean) ? clean : 'dashboard';
}

function bacaOwnKomentarMap(): Record<string, string[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_KOMENTAR);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function simpanOwnKomentarMap(map: Record<string, string[]>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_KOMENTAR, JSON.stringify(map));
  } catch {
    // abaikan jika storage penuh/diblokir
  }
}

function parseGambarList(raw: unknown): string[] {
  if (!raw) return ['/assets/01.jpeg'];
  if (Array.isArray(raw)) {
    const cleaned = raw.filter(
      (item): item is string => typeof item === 'string' && Boolean(item.trim())
    );
    return cleaned.length > 0 ? cleaned : ['/assets/01.jpeg'];
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return ['/assets/01.jpeg'];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter(
            (item): item is string => typeof item === 'string' && Boolean(item.trim())
          );
          if (cleaned.length > 0) return cleaned;
        }
      } catch {
        // fallback ke string biasa
      }
    }
    return [trimmed];
  }
  return ['/assets/01.jpeg'];
}

function parseKomentarList(raw: unknown): Komentar[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.filter(
      (item): item is Komentar =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as Komentar).nama === 'string' &&
        typeof (item as Komentar).isi === 'string'
    );
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parseKomentarList(parsed);
    } catch {
      return [];
    }
  }
  return [];
}

function formatIsiBerita(rawIsi: string): string {
  const trimmed = (rawIsi || '').trim();
  if (!trimmed) return '';

  if (/<(p|br|div|ul|ol|li|h[1-6]|blockquote)\b/i.test(trimmed)) {
    return trimmed;
  }

  const paragraphs = trimmed
    .split(/\r?\n\s*\r?\n|\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return paragraphs
    .map((p) => `<p class="mb-4 last:mb-0">${p}</p>`)
    .join('');
}

function PortalAppContent() {
  const searchParams = useSearchParams();
  const urlPage = parsePageParam(searchParams.get('page'));

  const [page, setPage] = useState<PageType>(urlPage);
  const [isDark, setIsDark] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const [beritaList, setBeritaList] = useState<BeritaItem[]>(pssData.berita);
  const [galeriList, setGaleriList] = useState<DokumentasiItem[]>([]);
  const [loadingGaleri, setLoadingGaleri] = useState(false);
  const [kataPencarian, setKataPencarian] = useState('');

  const [detailBeritaId, setDetailBeritaId] = useState<number | null>(null);
  const [zoomItem, setZoomItem] = useState<DokumentasiItem | null>(null);
  const [showKontakModal, setShowKontakModal] = useState(false);
  const [namaPengirim, setNamaPengirim] = useState('');
  const [isiKomentar, setIsiKomentar] = useState('');
  const [ownKomentarMap, setOwnKomentarMap] = useState<Record<string, string[]>>({});
  const [editingKomentarIdx, setEditingKomentarIdx] = useState<number | null>(null);
  const [editNamaKomentar, setEditNamaKomentar] = useState('');
  const [editIsiKomentar, setEditIsiKomentar] = useState('');

  const [strukturList, setStrukturList] = useState<PengurusWithIg[]>([]);
  const [bukuTamuList, setBukuTamuList] = useState<BukuTamuItem[]>([]);
  const [mitraList, setMitraList] = useState<MitraItem[]>([]);
  const [loadingMitra, setLoadingMitra] = useState(false);

  const galeriLoadedRef = useRef(false);
  const strukturLoadedRef = useRef(false);
  const bukuTamuLoadedRef = useRef(false);
  const mitraLoadedRef = useRef(false);
  const skipNextHistoryBackRef = useRef(false);

  useEffect(() => {
    setPage(urlPage);
  }, [urlPage]);

  useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      setPage(parsePageParam(params.get('page')));
    };
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  const muatBerita = useCallback(async () => {
    const withOrder = await supabase
      .from('berita')
      .select('*')
      .order('urutan', { ascending: true, nullsFirst: false })
      .order('id', { ascending: false });

    const { data, error } = withOrder.error
      ? await supabase.from('berita').select('*').order('id', { ascending: false })
      : withOrder;

    if (!error && data && data.length > 0) {
      setBeritaList((prev) =>
        data.map((item) => {
          const existing = prev.find((b) => b.id === item.id);
          const listFoto = parseGambarList(item.gambar);
          const dbKomentar = parseKomentarList(item.komentar);
          return {
            id: item.id,
            kategori: item.kategori,
            tanggal: item.tanggal,
            judul: item.judul,
            ringkasan: item.ringkasan,
            isiLengkap: item.isi,
            gambar: listFoto[0] || '/assets/01.jpeg',
            galeriGambar: listFoto,
            penulis: 'Admin PSS',
            komentar: dbKomentar.length > 0 ? dbKomentar : existing ? existing.komentar : [],
          } as BeritaItem & { galeriGambar?: string[] };
        })
      );
    }
  }, []);

  const muatGaleri = useCallback(async () => {
    setLoadingGaleri(true);
    const { data, error } = await supabase
      .from('dokumentasi')
      .select('*')
      .order('id', { ascending: false });
    if (!error && data) {
      setGaleriList(data as DokumentasiItem[]);
      galeriLoadedRef.current = true;
    }
    setLoadingGaleri(false);
  }, []);

  const muatStruktur = useCallback(async () => {
    const withIg = await supabase
      .from('struktur_organisasi')
      .select('id, nama, jabatan, instagram, instagram_url, urutan')
      .order('urutan', { ascending: true })
      .order('id', { ascending: true });

    const { data, error } = withIg.error
      ? await supabase
          .from('struktur_organisasi')
          .select('id, nama, jabatan, urutan')
          .order('urutan', { ascending: true })
          .order('id', { ascending: true })
      : withIg;

    if (!error && data) {
      const mapped = data.map((item) => {
        const row = item as {
          nama: string;
          jabatan: string;
          instagram?: string | null;
          instagram_url?: string | null;
        };
        return {
          nama: row.nama,
          jabatan: row.jabatan,
          instagram: row.instagram || undefined,
          instagramUrl: row.instagram_url || undefined,
        };
      });
      setStrukturList(mapped as PengurusWithIg[]);
      strukturLoadedRef.current = true;
    }
  }, []);

  const muatBukuTamu = useCallback(async () => {
    const { data, error } = await supabase
      .from('buku_tamu')
      .select('*')
      .order('id', { ascending: false });
    if (!error && data) {
      setBukuTamuList(data as BukuTamuItem[]);
      bukuTamuLoadedRef.current = true;
    }
  }, []);

  const muatMitra = useCallback(async () => {
    setLoadingMitra(true);
    const { data, error } = await supabase
      .from('mitra')
      .select('*')
      .order('id', { ascending: true });
    if (!error && data) {
      setMitraList(
        data.map((item) => ({
          nama: item.nama,
          kategori: item.kategori,
          kota: item.kota,
          tahun: item.tahun,
          bentukKerjasama: item.bentuk_kerjasama,
        }))
      );
      mitraLoadedRef.current = true;
    }
    setLoadingMitra(false);
  }, []);

  useEffect(() => {
    setOwnKomentarMap(bacaOwnKomentarMap());
  }, []);

  useEffect(() => {
    setEditingKomentarIdx(null);
    setEditNamaKomentar('');
    setEditIsiKomentar('');
  }, [detailBeritaId]);

  useEffect(() => {
    if (detailBeritaId === null || typeof window === 'undefined') return;

    skipNextHistoryBackRef.current = false;
    window.history.pushState({ pssBeritaModal: true, beritaId: detailBeritaId }, '');

    const handlePopState = () => {
      skipNextHistoryBackRef.current = true;
      setDetailBeritaId(null);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [detailBeritaId]);

  const tutupModalBerita = useCallback(() => {
    setDetailBeritaId(null);
    if (
      typeof window !== 'undefined' &&
      !skipNextHistoryBackRef.current &&
      window.history.state?.pssBeritaModal
    ) {
      window.history.back();
    }
  }, []);

  useEffect(() => {
    muatBerita();
  }, [muatBerita]);

  useEffect(() => {
    if (page === 'struktur' && !strukturLoadedRef.current) {
      muatStruktur();
    }
    if (page === 'dokumentasi' && !galeriLoadedRef.current) {
      muatGaleri();
    }
    if ((page === 'bukutamu' || page === 'mitra') && !mitraLoadedRef.current) {
      muatMitra();
    }
    if (page === 'bukutamu' && !bukuTamuLoadedRef.current) {
      muatBukuTamu();
    }
  }, [page, muatStruktur, muatGaleri, muatBukuTamu, muatMitra]);

  useEffect(() => {
    if (isDark) {
      document.body.classList.remove('bg-slate-100', 'text-slate-800');
      document.body.classList.add('bg-slate-900', 'text-slate-100');
    } else {
      document.body.classList.remove('bg-slate-900', 'text-slate-100');
      document.body.classList.add('bg-slate-100', 'text-slate-800');
    }
  }, [isDark]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 300);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navigateTo = (target: PageType) => {
    setPage(target);
    setIsDrawerOpen(false);

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (target === 'dashboard') {
        url.searchParams.delete('page');
      } else {
        url.searchParams.set('page', target);
      }
      window.history.replaceState(
        { ...window.history.state, pssPage: target },
        '',
        url.toString()
      );
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const beritaDetail = beritaList.find((b) => b.id === detailBeritaId) || null;
  const beritaUtama = beritaList[0];
  const beritaLainnya = beritaList.slice(1);

  const beritaTersaring = beritaList.filter((item) => {
    const q = kataPencarian.trim().toLowerCase();
    if (!q) return true;
    return (
      item.judul.toLowerCase().includes(q) ||
      item.ringkasan.toLowerCase().includes(q) ||
      item.kategori.toLowerCase().includes(q)
    );
  });

  const handleKirimKomentar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!beritaDetail || !namaPengirim.trim() || !isiKomentar.trim()) return;

    const namaClean = namaPengirim.trim();
    const isiClean = isiKomentar.trim();
    const komentarBaru: Komentar = {
      nama: namaClean,
      isi: isiClean,
    };
    const updatedKomentar = [...beritaDetail.komentar, komentarBaru];

    const keyBerita = String(beritaDetail.id);
    const tokenKomentar = `${namaClean}::${isiClean}`;
    setOwnKomentarMap((prev) => {
      const next = {
        ...prev,
        [keyBerita]: [...(prev[keyBerita] || []), tokenKomentar],
      };
      simpanOwnKomentarMap(next);
      return next;
    });

    setBeritaList((prev) =>
      prev.map((b) => (b.id === beritaDetail.id ? { ...b, komentar: updatedKomentar } : b))
    );
    setNamaPengirim('');
    setIsiKomentar('');

    await supabase
      .from('berita')
      .update({ komentar: updatedKomentar })
      .eq('id', beritaDetail.id);
  };

  const mulaiEditKomentar = (idx: number, k: Komentar) => {
    setEditingKomentarIdx(idx);
    setEditNamaKomentar(k.nama);
    setEditIsiKomentar(k.isi);
  };

  const batalEditKomentar = () => {
    setEditingKomentarIdx(null);
    setEditNamaKomentar('');
    setEditIsiKomentar('');
  };

  const simpanEditKomentar = async (e: React.FormEvent, idx: number) => {
    e.preventDefault();
    if (!beritaDetail || !editNamaKomentar.trim() || !editIsiKomentar.trim()) return;

    const lama = beritaDetail.komentar[idx];
    const namaBaru = editNamaKomentar.trim();
    const isiBaru = editIsiKomentar.trim();
    const updatedKomentar = beritaDetail.komentar.map((item, i) =>
      i === idx ? { nama: namaBaru, isi: isiBaru } : item
    );

    if (lama) {
      const keyBerita = String(beritaDetail.id);
      const tokenLama = `${lama.nama}::${lama.isi}`;
      const tokenBaru = `${namaBaru}::${isiBaru}`;
      setOwnKomentarMap((prev) => {
        const currentTokens = [...(prev[keyBerita] || [])];
        const pos = currentTokens.indexOf(tokenLama);
        if (pos !== -1) {
          currentTokens[pos] = tokenBaru;
        } else {
          currentTokens.push(tokenBaru);
        }
        const next = { ...prev, [keyBerita]: currentTokens };
        simpanOwnKomentarMap(next);
        return next;
      });
    }

    setBeritaList((prev) =>
      prev.map((b) => (b.id === beritaDetail.id ? { ...b, komentar: updatedKomentar } : b))
    );
    batalEditKomentar();

    await supabase
      .from('berita')
      .update({ komentar: updatedKomentar })
      .eq('id', beritaDetail.id);
  };

  const hapusKomentar = async (idx: number) => {
    if (!beritaDetail) return;
    const target = beritaDetail.komentar[idx];
    const updatedKomentar = beritaDetail.komentar.filter((_, i) => i !== idx);

    if (target) {
      const keyBerita = String(beritaDetail.id);
      const tokenTarget = `${target.nama}::${target.isi}`;
      setOwnKomentarMap((prev) => {
        const currentTokens = [...(prev[keyBerita] || [])];
        const pos = currentTokens.indexOf(tokenTarget);
        if (pos !== -1) {
          currentTokens.splice(pos, 1);
        }
        const next = { ...prev, [keyBerita]: currentTokens };
        simpanOwnKomentarMap(next);
        return next;
      });
    }

    if (editingKomentarIdx === idx) {
      batalEditKomentar();
    }

    setBeritaList((prev) =>
      prev.map((b) => (b.id === beritaDetail.id ? { ...b, komentar: updatedKomentar } : b))
    );

    await supabase
      .from('berita')
      .update({ komentar: updatedKomentar })
      .eq('id', beritaDetail.id);
  };

  const getBeritaImages = (item: BeritaItem): string[] => {
    const extra = (item as BeritaItem & { galeriGambar?: string[] }).galeriGambar;
    if (extra && extra.length > 0) return extra;
    return parseGambarList(item.gambar);
  };

  return (
    <>
      <Navbar
        activePage={page}
        onNavigate={navigateTo}
        isDark={isDark}
        onToggleTheme={() => setIsDark((p) => !p)}
        onOpenDrawer={() => setIsDrawerOpen(true)}
      />

      <KomunitasDrawer
        isOpen={isDrawerOpen}
        activePage={page}
        onClose={() => setIsDrawerOpen(false)}
        onNavigate={navigateTo}
      />

      <main className="flex-grow max-w-6xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-8">
        {page === 'dashboard' && beritaUtama && (
          <div className="fade-in grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <div className="md:col-span-2 bg-white shadow-sm border border-slate-200 min-w-0">
              <div className="px-4 sm:px-6 py-3 border-b border-slate-200 flex flex-wrap justify-between items-center gap-2">
                <span className="text-[11px] sm:text-xs font-bold tracking-wider text-slate-500 uppercase">
                  PSS PACITAN - SPELEOLOGICAL JOURNAL
                </span>
                <span className="text-xs text-sky-600 font-semibold">Kota 1001 Gua</span>
              </div>

              <section className="p-4 sm:p-6 bg-slate-50 border-b border-slate-200">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2 h-6 bg-yellow-400 inline-block shrink-0"></span>
                  <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 font-heading">
                    Apa itu PSS?
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  <strong>Pacitan Speleology Society (PSS)</strong> adalah organisasi yang menghimpun
                  para pemuda dan pegiat penelusuran gua di Kabupaten Pacitan, Jawa Timur. Lahir
                  dari semangat kebersamaan para penggiat alam—baik dari kalangan mahasiswa pencinta
                  alam maupun pemuda daerah—PSS berfokus pada kegiatan{' '}
                  <strong>
                    penelusuran gua (caving), pendataan dan pemetaan gua karst, riset ilmiah,
                    konservasi lingkungan bawah tanah, serta kesiapsiagaan Vertical Rescue
                  </strong>{' '}
                  di kawasan Karst Gunungsewu bagian timur.
                </p>
              </section>

              <div className="relative overflow-hidden h-64 sm:h-80 md:h-96 group">
                <img
                  src="/assets/04.jpeg"
                  alt="Penelusuran Gua Pacitan"
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent flex flex-col justify-end p-4 sm:p-8 text-white">
                  <span className="text-yellow-400 text-3xl sm:text-4xl font-serif leading-none mb-1.5">
                    “
                  </span>
                  <p className="text-xs sm:text-base italic text-slate-200 max-w-xl mb-2.5">
                    Menelusuri lorong gelap di bawah tanah Gunungsewu Pacitan dengan semangat{' '}
                    <strong className="text-white">
                      petualangan, penelitian ilmiah, dan konservasi ekosistem karst.
                    </strong>
                  </p>
                  <h2 className="text-xl sm:text-3xl font-extrabold font-heading leading-tight">
                    Jelajahi &amp; Lestarikan <br />
                    Gua-Gua di Bumi Pacitan!
                  </h2>
                </div>
              </div>

              <article className="p-4 sm:p-6 border-b border-slate-200">
                <InstagramSlider
                  images={getBeritaImages(beritaUtama)}
                  alt={beritaUtama.judul}
                  className="w-full h-56 sm:h-72 mb-4"
                  autoSlide
                  intervalMs={3500}
                  onImageClick={() => setDetailBeritaId(beritaUtama.id)}
                />
                <div className="text-[11px] sm:text-xs font-bold text-sky-600 uppercase tracking-wider mb-1">
                  {beritaUtama.kategori}{' '}
                  <span className="text-slate-400 font-normal">| {beritaUtama.tanggal}</span>
                </div>
                <h3
                  onClick={() => setDetailBeritaId(beritaUtama.id)}
                  className="text-lg sm:text-2xl font-bold text-slate-900 hover:text-sky-600 cursor-pointer mb-2 leading-snug"
                >
                  {beritaUtama.judul}
                </h3>
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed mb-4">
                  {beritaUtama.ringkasan}
                </p>
                <button
                  onClick={() => setDetailBeritaId(beritaUtama.id)}
                  className="text-xs font-bold uppercase tracking-wider text-slate-900 bg-yellow-400 hover:bg-yellow-500 px-4 py-2 transition"
                >
                  Baca Selengkapnya <i className="fas fa-arrow-right ml-1"></i>
                </button>
              </article>

              <div className="p-4 sm:p-6">
                <h4 className="font-heading text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-800 border-l-4 border-sky-500 pl-3 mb-4">
                  Laporan Kegiatan Terbaru
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  {beritaLainnya.map((item) => (
                    <div
                      key={item.id}
                      className="border border-slate-200 overflow-hidden hover:shadow-md transition"
                    >
                      <InstagramSlider
                        images={getBeritaImages(item)}
                        alt={item.judul}
                        className="w-full h-44"
                        autoSlide
                        intervalMs={3800}
                        onImageClick={() => setDetailBeritaId(item.id)}
                      />
                      <div className="p-4">
                        <span className="text-[11px] font-bold text-sky-600 uppercase">
                          {item.kategori}
                        </span>
                        <h5
                          onClick={() => setDetailBeritaId(item.id)}
                          className="font-bold text-slate-900 text-sm sm:text-base mt-1 mb-2 hover:text-sky-600 cursor-pointer line-clamp-2"
                        >
                          {item.judul}
                        </h5>
                        <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                          {item.ringkasan}
                        </p>
                        <span className="text-[11px] text-slate-400">
                          <i className="far fa-calendar-alt mr-1"></i> {item.tanggal}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <aside className="space-y-6 min-w-0">
              <div className="bg-white shadow-sm border border-slate-200 overflow-hidden">
                <div className="bg-sky-500 text-white px-4 py-3 flex justify-between items-center gap-2">
                  <span className="font-heading text-xs font-bold tracking-wider uppercase shrink-0">
                    FOLLOW PSS:
                  </span>
                  <a
                    href={pssData.info.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="Instagram PSS"
                    className="hover:text-yellow-300 flex items-center gap-1 text-xs font-semibold truncate min-w-0"
                  >
                    <i className="fab fa-instagram text-base shrink-0"></i>
                    <span className="truncate">@{pssData.info.instagram}</span>
                  </a>
                </div>
                <div className="p-4">
                  <div className="relative">
                    <input
                      type="text"
                      value={kataPencarian}
                      onChange={(e) => setKataPencarian(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') navigateTo('berita');
                      }}
                      placeholder="Cari artikel atau nama gua..."
                      className="w-full border border-slate-300 px-3 py-2 pr-8 text-xs text-slate-800 focus:outline-none focus:border-sky-500"
                    />
                    <i className="fas fa-search absolute right-3 top-2.5 text-slate-400 text-xs"></i>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 text-white p-5 border border-slate-700">
                <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-yellow-400 mb-4">
                  Database PSS
                </h4>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 text-center">
                  <div className="bg-slate-800 border border-slate-700 p-3">
                    <div className="text-xl sm:text-2xl font-extrabold text-sky-400">
                      {pssData.info.stats.guaTerdata}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-slate-300 uppercase mt-1">
                      Gua yang Terdata
                    </div>
                  </div>
                  <div className="bg-slate-800 border border-slate-700 p-3">
                    <div className="text-xl sm:text-2xl font-extrabold text-yellow-400">
                      {pssData.info.stats.pengurusAktif}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-slate-300 uppercase mt-1">
                      Pengurus Aktif
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white p-5 shadow-sm border border-slate-200">
                <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-800 border-b pb-2 mb-3">
                  KONTAK &amp; SEKRETARIAT
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed mb-3">
                  <i className="fas fa-map-marker-alt text-sky-500 mr-1"></i>
                  {pssData.info.alamat}
                </p>
                <a
                  href={pssData.info.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block w-full text-center bg-slate-900 hover:bg-slate-800 text-yellow-400 text-xs font-bold py-2 mb-4 transition"
                >
                  <i className="fas fa-map-marked-alt mr-1"></i> Buka Google Maps
                </a>
                <div className="space-y-1.5 border-t pt-3">
                  <span className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                    Narahubung Resmi:
                  </span>
                  {pssData.info.kontak.map((k) => (
                    <a
                      key={k.wa}
                      href={`https://wa.me/${k.wa}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between text-xs text-slate-700 hover:text-green-600 bg-slate-50 px-2.5 py-1.5 border border-slate-200 transition"
                    >
                      <span>
                        <i className="fab fa-whatsapp text-green-600 mr-1.5"></i> {k.nomor}
                      </span>
                      <i className="fas fa-external-link-alt text-[10px] text-slate-400"></i>
                    </a>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        )}

        {page === 'sejarah' && (
          <div className="fade-in bg-white p-4 sm:p-8 shadow-sm border border-slate-200">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-8 sm:mb-10">
                <img
                  src="/assets/logo-pss.png"
                  alt="Logo PSS"
                  className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-3"
                />
                <span className="text-xs font-bold text-sky-600 uppercase tracking-widest">
                  Tentang Kami
                </span>
                <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                  Sejarah Pacitan Speleology Society
                </h2>
              </div>
              <div className="relative border-l-2 border-sky-500 ml-3 sm:ml-4 space-y-6 sm:space-y-8">
                {pssData.sejarah.map((item) => (
                  <div key={item.tahun} className="relative pl-6 sm:pl-8">
                    <span className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-yellow-400 border-2 border-slate-900"></span>
                    <span className="inline-block bg-slate-900 text-yellow-400 text-xs font-bold px-3 py-1 mb-2">
                      {item.tahun}
                    </span>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900">
                      {item.judul}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                      {item.deskripsi}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {page === 'struktur' && <StrukturView pengurus={strukturList} />}

        {page === 'dokumentasi' && (
          <div className="space-y-6 fade-in">
            <div className="bg-white p-4 sm:p-6 shadow-sm border border-slate-200">
              <h1 className="text-xl sm:text-2xl font-bold font-heading text-slate-900 mb-2">
                Dokumentasi &amp; Galeri PSS
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                Dokumentasi kegiatan penelusuran goa, ekspedisi ilmiah, dan riset kawasan karst
                oleh Pacitan Speleology Society.
              </p>
            </div>
            {loadingGaleri ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-4">
                <div className="w-10 h-10 border-4 border-slate-200 border-t-sky-500 rounded-full animate-spin"></div>
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Memuat foto galeri...
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {galeriList.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white overflow-hidden shadow-sm border border-slate-200 hover:shadow-lg transition"
                  >
                    <img
                      src={item.gambar}
                      alt={item.judul}
                      onClick={() => setZoomItem(item)}
                      className="w-full h-48 object-cover cursor-pointer hover:scale-105 transition duration-300 ease-out"
                    />
                    <div className="p-4">
                      <span className="text-[10px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 uppercase">
                        {item.kategori}
                      </span>
                      <h3 className="font-bold text-slate-900 text-sm mt-2 mb-1">
                        {item.judul}
                      </h3>
                      <p className="text-xs text-slate-500">{item.tanggal}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {page === 'berita' && (
          <div className="fade-in bg-white p-4 sm:p-8 shadow-sm border border-slate-200">
            <div className="border-b border-slate-200 pb-4 mb-6">
              <span className="text-xs font-bold text-sky-600 uppercase tracking-widest">
                Informasi &amp; Jurnal
              </span>
              <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 mt-1 font-heading">
                Berita &amp; Laporan Kegiatan PSS
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {beritaTersaring.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <InstagramSlider
                      images={getBeritaImages(item)}
                      alt={item.judul}
                      className="w-full h-48"
                      autoSlide
                      intervalMs={3600}
                      onImageClick={() => setDetailBeritaId(item.id)}
                    />
                    <div className="p-4 sm:p-5">
                      <div className="text-[11px] text-slate-500 mb-2">{item.tanggal}</div>
                      <h3
                        onClick={() => setDetailBeritaId(item.id)}
                        className="font-bold text-slate-900 text-base sm:text-lg mb-2 hover:text-sky-600 cursor-pointer leading-snug"
                      >
                        {item.judul}
                      </h3>
                      <p className="text-slate-600 text-xs line-clamp-3 mb-4">
                        {item.ringkasan}
                      </p>
                    </div>
                  </div>
                  <div className="p-4 sm:p-5 pt-0">
                    <button
                      onClick={() => setDetailBeritaId(item.id)}
                      className="w-full text-center bg-slate-900 hover:bg-yellow-400 hover:text-slate-900 text-white font-bold text-xs uppercase py-2.5 transition"
                    >
                      Baca Selengkapnya &rarr;
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {page === 'bukutamu' && (
          <BukuTamuView
            items={bukuTamuList}
            mitraItems={mitraList}
            onAdded={(newItem) => setBukuTamuList((prev) => [newItem, ...prev])}
            onUpdated={(updatedItem) =>
              setBukuTamuList((prev) =>
                prev.map((row) => (row.id === updatedItem.id ? updatedItem : row))
              )
            }
            onDeleted={(deletedId) =>
              setBukuTamuList((prev) => prev.filter((row) => row.id !== deletedId))
            }
            onJaringanAdded={(newMitra) => {
              mitraLoadedRef.current = true;
              setMitraList((prev) => [...prev, newMitra]);
            }}
          />
        )}

        {page === 'mitra' && <MitraView items={mitraList} loading={loadingMitra} />}

        {page === 'srawung' && <SrawungView onOpenKontak={() => setShowKontakModal(true)} />}
      </main>

      <Footer />

      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 bg-yellow-400 text-slate-900 w-10 h-10 sm:w-11 sm:h-11 rounded-full shadow-lg flex items-center justify-center hover:bg-yellow-500 z-40"
        >
          <i className="fas fa-arrow-up"></i>
        </button>
      )}

      <Modal isOpen={Boolean(beritaDetail)} onClose={tutupModalBerita} wide>
        {beritaDetail && (
          <div className="space-y-6">
            <div>
              <span className="bg-sky-100 text-sky-700 text-xs font-bold uppercase px-3 py-1 inline-block mb-3">
                {beritaDetail.kategori}
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 font-heading">
                {beritaDetail.judul}
              </h2>
              <p className="text-xs text-slate-500 mt-1">{beritaDetail.tanggal}</p>
            </div>
            <InstagramSlider
              images={getBeritaImages(beritaDetail)}
              alt={beritaDetail.judul}
              className="w-full h-64 sm:h-96"
              autoSlide
              intervalMs={3500}
            />
            <div
              className="text-slate-700 text-xs sm:text-sm leading-relaxed"
              dangerouslySetInnerHTML={{ __html: formatIsiBerita(beritaDetail.isiLengkap) }}
            />

            {beritaDetail.komentar.length > 0 && (
              <div className="space-y-2.5 border-t border-slate-200 pt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Saran &amp; Masukan ({beritaDetail.komentar.length})
                </h4>
                {beritaDetail.komentar.map((k, i) => {
                  const ownTokens = ownKomentarMap[String(beritaDetail.id)] || [];
                  const isOwnComment = ownTokens.includes(`${k.nama}::${k.isi}`);
                  const isEditingComment = editingKomentarIdx === i;

                  return (
                    <div key={i} className="bg-slate-50 border border-slate-200 p-3">
                      {isEditingComment ? (
                        <form onSubmit={(e) => simpanEditKomentar(e, i)} className="space-y-2">
                          <input
                            value={editNamaKomentar}
                            onChange={(e) => setEditNamaKomentar(e.target.value)}
                            placeholder="Nama Anda / Instansi"
                            required
                            className="w-full border border-slate-300 px-3 py-1.5 text-xs bg-white text-slate-800"
                          />
                          <textarea
                            value={editIsiKomentar}
                            onChange={(e) => setEditIsiKomentar(e.target.value)}
                            rows={2}
                            required
                            className="w-full border border-slate-300 px-3 py-1.5 text-xs bg-white text-slate-800"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="submit"
                              className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] uppercase px-3 py-1 transition"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={batalEditKomentar}
                              className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-[11px] uppercase px-3 py-1 transition"
                            >
                              Batal
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-xs font-bold text-slate-900">{k.nama}</div>
                            {isOwnComment && (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => mulaiEditKomentar(i, k)}
                                  className="text-[11px] font-bold text-sky-700 hover:text-sky-900 bg-sky-100 hover:bg-sky-200 px-2 py-0.5 transition"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => hapusKomentar(i)}
                                  className="text-[11px] font-bold text-red-700 hover:text-red-900 bg-red-100 hover:bg-red-200 px-2 py-0.5 transition"
                                >
                                  Hapus
                                </button>
                              </div>
                            )}
                          </div>
                          <p className="text-xs text-slate-700 mt-0.5">{k.isi}</p>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={handleKirimKomentar} className="bg-slate-100 p-4 space-y-3">
              <input
                value={namaPengirim}
                onChange={(e) => setNamaPengirim(e.target.value)}
                placeholder="Nama Anda / Instansi"
                required
                className="w-full border border-slate-300 px-3 py-2 text-xs bg-white text-slate-800"
              />
              <textarea
                value={isiKomentar}
                onChange={(e) => setIsiKomentar(e.target.value)}
                rows={3}
                placeholder="Tuliskan masukan atau saran..."
                required
                className="w-full border border-slate-300 px-3 py-2 text-xs bg-white text-slate-800"
              />
              <button
                type="submit"
                className="bg-sky-600 text-white font-bold text-xs uppercase px-5 py-2"
              >
                Kirim Saran
              </button>
            </form>
          </div>
        )}
      </Modal>

      <Modal isOpen={Boolean(zoomItem)} onClose={() => setZoomItem(null)}>
        {zoomItem && (
          <div className="text-center">
            <img
              src={zoomItem.gambar}
              alt={zoomItem.judul}
              className="max-h-[70vh] mx-auto mb-4 object-contain transition duration-300 ease-out"
            />
            <h3 className="font-bold text-sm sm:text-base text-slate-900">{zoomItem.judul}</h3>
          </div>
        )}
      </Modal>

      <Modal isOpen={showKontakModal} onClose={() => setShowKontakModal(false)}>
        <div className="space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <span className="text-[10px] font-bold text-sky-600 uppercase tracking-widest">
              Narahubung Resmi PSS
            </span>
            <h3 className="font-heading font-extrabold text-lg text-slate-900">
              Pilih Nomor WhatsApp
            </h3>
          </div>
          <div className="space-y-2.5">
            {pssData.info.kontak.map((k, idx) => (
              <a
                key={k.wa}
                href={`https://wa.me/${k.wa}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => setShowKontakModal(false)}
                className="flex items-center justify-between p-3.5 border border-slate-200 bg-slate-50 hover:border-green-600 hover:bg-green-50 transition"
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 bg-green-600 text-white flex items-center justify-center text-sm shrink-0">
                    <i className="fab fa-whatsapp"></i>
                  </span>
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Narahubung {idx + 1}
                    </div>
                    <div className="text-xs text-slate-600">{k.nomor}</div>
                  </div>
                </div>
                <i className="fas fa-external-link-alt text-xs text-slate-400"></i>
              </a>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}

export default function PortalApp() {
  return (
    <Suspense fallback={null}>
      <PortalAppContent />
    </Suspense>
  );
}
