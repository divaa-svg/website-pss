'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { pssData } from '@/data/pssData';
import type { PageType } from './Navbar';

interface KomunitasDrawerProps {
  isOpen: boolean;
  activePage: PageType;
  onClose: () => void;
  onNavigate: (target: PageType) => void;
}

export default function KomunitasDrawer({
  isOpen,
  activePage,
  onClose,
  onNavigate,
}: KomunitasDrawerProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    clearTimers();

    if (isOpen) {
      setIsMounted(true);
      setIsVisible(false);
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
    } else if (isMounted) {
      setIsVisible(false);
      timerRef.current = window.setTimeout(() => {
        setIsMounted(false);
        timerRef.current = null;
      }, 300);
    }

    return () => clearTimers();
  }, [isOpen, isMounted, clearTimers]);

  useEffect(() => {
    if (!isMounted) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMounted, onClose]);

  if (!isMounted) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/70 transition-opacity duration-300 ease-out ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <aside
        className={`relative z-10 w-72 sm:w-80 max-w-[85vw] bg-slate-950 text-white h-full border-r border-slate-800 flex flex-col shadow-2xl transform transition-transform duration-300 ease-out will-change-transform ${
          isVisible ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-sky-400 uppercase block">
              Menu Komunitas
            </span>
            <h3 className="font-heading font-extrabold text-sm text-yellow-400 uppercase tracking-wider">
              PSS Pacitan
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
            className="w-8 h-8 flex items-center justify-center bg-slate-800 hover:bg-yellow-400 hover:text-slate-950 transition"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="p-3 space-y-1.5 flex-grow overflow-y-auto">
          <button
            type="button"
            onClick={() => onNavigate('bukutamu')}
            className={`w-full text-left px-3.5 py-3 border transition flex items-center gap-3 ${
              activePage === 'bukutamu'
                ? 'bg-yellow-400 text-slate-950 border-yellow-400 font-bold'
                : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-sky-500 hover:text-yellow-400'
            }`}
          >
            <i className="fas fa-book-open w-5 text-center"></i>
            <div>
              <div className="text-xs font-heading uppercase tracking-wider">Buku Tamu</div>
              <div
                className={`text-[10px] ${
                  activePage === 'bukutamu' ? 'text-slate-800' : 'text-slate-400'
                }`}
              >
                Salam &amp; catatan kunjungan
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('mitra')}
            className={`w-full text-left px-3.5 py-3 border transition flex items-center gap-3 ${
              activePage === 'mitra'
                ? 'bg-yellow-400 text-slate-950 border-yellow-400 font-bold'
                : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-sky-500 hover:text-yellow-400'
            }`}
          >
            <i className="fas fa-handshake w-5 text-center"></i>
            <div>
              <div className="text-xs font-heading uppercase tracking-wider">
                Jejaring PSS
              </div>
              <div
                className={`text-[10px] ${
                  activePage === 'mitra' ? 'text-slate-800' : 'text-slate-400'
                }`}
              >
                Mapala, organisasi &amp; instansi yang pernah menggandeng PSS
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('srawung')}
            className={`w-full text-left px-3.5 py-3 border transition flex items-center gap-3 ${
              activePage === 'srawung'
                ? 'bg-yellow-400 text-slate-950 border-yellow-400 font-bold'
                : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-sky-500 hover:text-yellow-400'
            }`}
          >
            <i className="fas fa-users w-5 text-center"></i>
            <div>
              <div className="text-xs font-heading uppercase tracking-wider">
                Srawung Bareng PSS
              </div>
              <div
                className={`text-[10px] ${
                  activePage === 'srawung' ? 'text-slate-800' : 'text-slate-400'
                }`}
              >
                Info silaturahmi &amp; diskusi karst
              </div>
            </div>
          </button>
        </div>

        <div className="p-4 border-t border-slate-800 text-[10px] text-slate-400">
          <p className="uppercase tracking-wider font-bold text-slate-300 mb-1">
            Sekretariat
          </p>
          <p className="leading-relaxed">{pssData.info.alamat}</p>
        </div>
      </aside>
    </div>
  );
}
