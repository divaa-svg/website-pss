'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { pssData } from '@/data/pssData';

export type PageType =
  | 'dashboard'
  | 'sejarah'
  | 'struktur'
  | 'dokumentasi'
  | 'berita'
  | 'bukutamu'
  | 'mitra'
  | 'srawung';

export interface BannerSlotConfig {
  url: string;
  scale: number;
  posX: number;
  posY: number;
}

export const BANNER_CACHE_KEY = 'pss_banner_slots_v1';

export const DEFAULT_BANNER_SLOTS: BannerSlotConfig[] = [
  { url: '/assets/01.jpeg', scale: 1, posX: 50, posY: 20 },
  { url: '/assets/02.jpeg', scale: 1, posX: 50, posY: 20 },
  { url: '/assets/03.jpeg', scale: 1, posX: 50, posY: 20 },
  { url: '/assets/04.jpeg', scale: 1, posX: 50, posY: 20 },
];

export function normalizeBannerSlots(raw: unknown): BannerSlotConfig[] {
  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
  }
  if (!Array.isArray(parsed)) return DEFAULT_BANNER_SLOTS;

  return DEFAULT_BANNER_SLOTS.map((fallback, idx) => {
    const item = parsed[idx] as Partial<BannerSlotConfig> | undefined;
    if (!item || typeof item !== 'object') return fallback;
    return {
      url: typeof item.url === 'string' && item.url.trim() ? item.url.trim() : fallback.url,
      scale:
        typeof item.scale === 'number' && !Number.isNaN(item.scale)
          ? Math.min(3, Math.max(1, item.scale))
          : fallback.scale,
      posX:
        typeof item.posX === 'number' && !Number.isNaN(item.posX)
          ? Math.min(100, Math.max(0, item.posX))
          : fallback.posX,
      posY:
        typeof item.posY === 'number' && !Number.isNaN(item.posY)
          ? Math.min(100, Math.max(0, item.posY))
          : fallback.posY,
    };
  });
}

export function readBannerCache(): BannerSlotConfig[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(BANNER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return normalizeBannerSlots(parsed);
  } catch {
    return null;
  }
}

export function writeBannerCache(slots: BannerSlotConfig[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BANNER_CACHE_KEY, JSON.stringify(slots));
  } catch {
    // abaikan jika localStorage penuh / diblokir
  }
}

interface NavbarProps {
  activePage: PageType;
  onNavigate: (page: PageType) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenDrawer: () => void;
  bannerSlots?: BannerSlotConfig[] | null;
}

export default function Navbar({
  activePage,
  onNavigate,
  isDark,
  onToggleTheme,
  onOpenDrawer,
  bannerSlots,
}: NavbarProps) {
  const [slots, setSlots] = useState<BannerSlotConfig[] | null>(() => {
    if (bannerSlots && bannerSlots.length > 0) {
      return normalizeBannerSlots(bannerSlots);
    }
    return readBannerCache();
  });

  useEffect(() => {
    if (bannerSlots && bannerSlots.length > 0) {
      const normalized = normalizeBannerSlots(bannerSlots);
      setSlots(normalized);
      writeBannerCache(normalized);
    }
  }, [bannerSlots]);

  useEffect(() => {
    if (bannerSlots && bannerSlots.length > 0) return;

    let active = true;
    supabase
      .from('pengaturan_banner')
      .select('items')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data?.items) {
          const normalized = normalizeBannerSlots(data.items);
          setSlots(normalized);
          writeBannerCache(normalized);
        } else if (!readBannerCache()) {
          setSlots(DEFAULT_BANNER_SLOTS);
        }
      });

    return () => {
      active = false;
    };
  }, [bannerSlots]);

  const navItems: { key: PageType; label: string }[] = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'sejarah', label: 'Sejarah' },
    { key: 'struktur', label: 'Struktur Organisasi' },
    { key: 'dokumentasi', label: 'Dokumentasi' },
    { key: 'berita', label: 'Berita' },
  ];

  return (
    <header id="app-header" className="w-full overflow-x-hidden">
      {/* Top Bar */}
      <div className="bg-slate-950 text-slate-300 text-xs border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-2 sm:px-4 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-1.5 sm:gap-2 py-1.5 sm:py-2">
          <div className="flex items-center gap-1.5 sm:gap-4 w-full sm:w-auto min-w-0">
            <button
              type="button"
              onClick={onOpenDrawer}
              aria-label="Buka menu lainnya"
              title="Menu Lainnya (Buku Tamu, Mitra, Srawung)"
              className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center border border-slate-700 bg-slate-900 text-yellow-400 hover:bg-yellow-400 hover:text-slate-950 transition shrink-0"
            >
              <i className="fas fa-bars text-[10px] sm:text-xs"></i>
            </button>

            <nav className="flex items-center justify-between sm:justify-start flex-1 sm:flex-none gap-x-1.5 sm:gap-x-5 overflow-x-auto font-heading tracking-tight sm:tracking-wider text-[8px] sm:text-xs py-0.5 min-w-0">
              {navItems.map((item) => (
                <button
                  type="button"
                  key={item.key}
                  onClick={() => onNavigate(item.key)}
                  className={`nav-link uppercase hover:text-yellow-400 pb-0.5 whitespace-nowrap shrink-0 transition ${
                    activePage === item.key ? 'active' : ''
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-4 w-full sm:w-auto text-slate-400 text-[9px] sm:text-xs border-t border-slate-800/80 sm:border-t-0 pt-1 sm:pt-0">
            <a
              href={pssData.info.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-yellow-400 whitespace-nowrap transition truncate"
            >
              <i className="fab fa-instagram text-yellow-400 mr-1"></i> @{pssData.info.instagram}
            </a>
            <button
              type="button"
              onClick={onToggleTheme}
              className="bg-slate-800 hover:bg-slate-700 text-yellow-400 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded transition shrink-0"
              title="Ganti Tema Terang/Gelap"
            >
              <i className={`fas ${isDark ? 'fa-sun' : 'fa-moon'} text-[10px] sm:text-xs`}></i>
            </button>
          </div>
        </div>
      </div>

      {/* Header Banner */}
      <div className="bg-slate-900 text-white py-3 sm:py-5 border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-2.5 sm:px-4 flex flex-row items-center justify-between gap-2 sm:gap-4">
          <div
            onClick={() => onNavigate('dashboard')}
            className="flex flex-row items-center text-left gap-2 sm:gap-3.5 cursor-pointer group shrink-0"
          >
            <img
              src="/assets/logo-pss.png"
              alt="Logo PSS"
              className="w-10 h-10 sm:w-16 md:w-20 sm:h-16 md:h-20 object-contain rounded-full border-2 border-sky-500 shadow-lg shrink-0"
            />
            <div>
              <span className="block text-[7.5px] sm:text-[10px] md:text-xs font-bold tracking-wider sm:tracking-widest text-sky-400 uppercase leading-none mb-0.5 whitespace-nowrap">
                Official Portal
              </span>
              <h1 className="text-[10px] sm:text-base md:text-2xl font-extrabold tracking-tight sm:tracking-wider uppercase leading-tight">
                <span className="shimmer-text whitespace-nowrap block">PACITAN SPELEOLOGY</span>
                <span className="text-yellow-400 whitespace-nowrap block">SOCIETY</span>
              </h1>
            </div>
          </div>

          <div className="flex w-[42%] sm:w-[48%] lg:w-[50%] max-w-[34rem] h-14 sm:h-24 md:h-28 overflow-hidden relative rounded-xl shrink-0">
            <div className="grid grid-cols-4 gap-0.5 sm:gap-1.5 w-full h-full banner-slanted rounded-xl overflow-hidden p-0.5 bg-slate-950/60">
              {(slots || [0, 1, 2, 3]).map((slot, idx) => (
                <div
                  key={idx}
                  className={`w-full h-full overflow-hidden rounded-md relative ${
                    slots ? 'bg-slate-950' : 'bg-slate-800/70 animate-pulse'
                  }`}
                >
                  {slots && (
                    <img
                      src={(slot as BannerSlotConfig).url}
                      alt={`Dokumentasi PSS ${idx + 1}`}
                      style={{
                        objectPosition: `${(slot as BannerSlotConfig).posX}% ${(slot as BannerSlotConfig).posY}%`,
                        transform: `scale(${(slot as BannerSlotConfig).scale})`,
                        transformOrigin: `${(slot as BannerSlotConfig).posX}% ${(slot as BannerSlotConfig).posY}%`,
                      }}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Focus Areas */}
      <div className="bg-slate-800 text-slate-300 text-[8px] sm:text-[10px] font-heading tracking-wider uppercase border-b border-slate-700">
        <div className="max-w-6xl mx-auto px-2 sm:px-4 py-2 sm:py-2.5 flex flex-nowrap items-center justify-start gap-1 sm:gap-3.5 overflow-x-auto">
          <span className="text-sky-400 font-bold shrink-0 whitespace-nowrap">
            <i className="fas fa-compass mr-1"></i> BIDANG FOKUS:
          </span>
          <span className="whitespace-nowrap shrink-0">Single Rope Technique (SRT)</span>
          <span className="shrink-0">•</span>
          <span className="whitespace-nowrap shrink-0">Cave Mapping &amp; Survey</span>
          <span className="shrink-0">•</span>
          <span className="whitespace-nowrap shrink-0">Karst Conservation</span>
          <span className="shrink-0">•</span>
          <span className="text-yellow-400 font-semibold whitespace-nowrap shrink-0">Vertical Rescue</span>
          <span className="shrink-0">•</span>
          <span className="whitespace-nowrap shrink-0">Biospeleology</span>
        </div>
      </div>
    </header>
  );
}
