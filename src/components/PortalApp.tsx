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
import Navbar, {
  BannerSlotConfig,
  normalizeBannerSlots,
  PageType,
  readBannerCache,
  writeBannerCache,
} from './Navbar';
import Footer from './Footer';
import Modal from './Modal';
import KomunitasDrawer from './KomunitasDrawer';
import DashboardView from './DashboardView';
import BeritaView from './BeritaView';
import DokumentasiView from './DokumentasiView';
import BeritaDetailModal from './BeritaDetailModal';
import StrukturView, { PengurusWithIg } from './StrukturView';
import BukuTamuView from './BukuTamuView';
import MitraView from './MitraView';
import SrawungView from './SrawungView';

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
    return raw
      .filter(
        (item): item is Komentar =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as Komentar).nama === 'string' &&
          typeof (item as Komentar).isi === 'string'
      )
      .map((item) => ({
        nama: item.nama,
        isi: item.isi,
        balasan: typeof item.balasan === 'string' ? item.balasan : null,
      }));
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

function PortalAppContent() {
  const searchParams = useSearchParams();
  const urlPage = parsePageParam(searchParams.get('page'));

  const [page, setPage] = useState<PageType>(urlPage);
  const [isDark, setIsDark] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const [bannerSlots, setBannerSlots] = useState<BannerSlotConfig[] | null>(() =>
    readBannerCache()
  );
  const [beritaList, setBeritaList] = useState<BeritaItem[]>(pssData.berita);
  const [galeriList, setGaleriList] = useState<DokumentasiItem[]>([]);
  const [loadingGaleri, setLoadingGaleri] = useState(false);
  const [kataPencarian, setKataPencarian] = useState('');

  const [detailBeritaId, setDetailBeritaId] = useState<number | null>(null);
  const [zoomItem, setZoomItem] = useState<DokumentasiItem | null>(null);
  const [showKontakModal, setShowKontakModal] = useState(false);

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

  const muatBannerSlots = useCallback(async () => {
    const { data, error } = await supabase
      .from('pengaturan_banner')
      .select('items')
      .eq('id', 1)
      .maybeSingle();

    if (!error && data?.items) {
      const normalized = normalizeBannerSlots(data.items);
      setBannerSlots(normalized);
      writeBannerCache(normalized);
    }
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
    muatBannerSlots();
  }, [muatBerita, muatBannerSlots]);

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

  const handleUpdateKomentar = (beritaId: number, updatedKomentar: Komentar[]) => {
    setBeritaList((prev) =>
      prev.map((b) => (b.id === beritaId ? { ...b, komentar: updatedKomentar } : b))
    );
  };

  const getBeritaImages = (item: BeritaItem): string[] => {
    const extra = (item as BeritaItem & { galeriGambar?: string[] }).galeriGambar;
    if (extra && extra.length > 0) return extra;
    return parseGambarList(item.gambar);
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

  return (
    <>
      <Navbar
        activePage={page}
        onNavigate={navigateTo}
        isDark={isDark}
        onToggleTheme={() => setIsDark((p) => !p)}
        onOpenDrawer={() => setIsDrawerOpen(true)}
        bannerSlots={bannerSlots}
      />

      <KomunitasDrawer
        isOpen={isDrawerOpen}
        activePage={page}
        onClose={() => setIsDrawerOpen(false)}
        onNavigate={navigateTo}
      />

      <main className="flex-grow max-w-6xl w-full mx-auto px-3 sm:px-4 py-6 sm:py-8">
        {page === 'dashboard' && (
          <DashboardView
            beritaUtama={beritaUtama}
            beritaLainnya={beritaLainnya}
            kataPencarian={kataPencarian}
            onChangePencarian={setKataPencarian}
            onNavigate={navigateTo}
            onOpenDetailBerita={(id) => setDetailBeritaId(id)}
            getBeritaImages={getBeritaImages}
          />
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
          <DokumentasiView
            items={galeriList}
            loading={loadingGaleri}
            onZoomItem={(item) => setZoomItem(item)}
          />
        )}

        {page === 'berita' && (
          <BeritaView
            items={beritaTersaring}
            onOpenDetailBerita={(id) => setDetailBeritaId(id)}
            getBeritaImages={getBeritaImages}
          />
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

      <BeritaDetailModal
        berita={beritaDetail}
        onClose={tutupModalBerita}
        onUpdateKomentar={handleUpdateKomentar}
        getBeritaImages={getBeritaImages}
      />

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
