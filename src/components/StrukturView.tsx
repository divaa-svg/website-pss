'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PengurusItem, pssData } from '@/data/pssData';

export interface PengurusWithIg extends PengurusItem {
  instagram?: string;
  instagramUrl?: string;
}

interface StrukturViewProps {
  pengurus?: PengurusWithIg[];
}

type PopoverPlacement = 'right' | 'left';

type PosisiSlot =
  | 'penasihat'
  | 'ketua_umum'
  | 'korlap'
  | 'sekretaris'
  | 'bendahara'
  | 'dokumentasi_publikasi';

function DefaultAvatarIcon() {
  return (
    <div
      aria-hidden="true"
      className="w-11 h-11 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 text-slate-400"
    >
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
        <path
          fillRule="evenodd"
          d="M12 2.25a9.75 9.75 0 1 0 0 19.5 9.75 9.75 0 0 0 0-19.5ZM12 7.5a2.625 2.625 0 1 0 0 5.25 2.625 2.625 0 0 0 0-5.25Zm-4.883 10.684A6.727 6.727 0 0 1 12 15.75c1.825 0 3.492.728 4.712 1.912a.75.75 0 0 1-.06 1.116A8.215 8.215 0 0 1 12 20.25a8.215 8.215 0 0 1-4.652-1.472.75.75 0 0 1-.231-.594Z"
          clipRule="evenodd"
        />
      </svg>
    </div>
  );
}

function getInstagramInfo(person: PengurusWithIg) {
  const rawUrl = person.instagramUrl?.trim();
  const rawHandle = person.instagram?.replace(/^@/, '').trim();

  if (rawUrl) {
    const cleanUrl = rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`;
    const handleFromUrl = cleanUrl.split('/').filter(Boolean).pop()?.replace(/^@/, '');
    const displayLabel = rawHandle
      ? `@${rawHandle}`
      : handleFromUrl
        ? `@${handleFromUrl}`
        : 'Instagram';
    return { href: cleanUrl, label: displayLabel, hasLink: true };
  }

  if (rawHandle) {
    return {
      href: `https://instagram.com/${rawHandle}`,
      label: `@${rawHandle}`,
      hasLink: true,
    };
  }

  return {
    href: '',
    label: 'Instagram belum diatur',
    hasLink: false,
  };
}

function OrgHorizontalCard({
  person,
  cardId,
  isOpen,
  defaultPlacement = 'right',
  onToggle,
}: {
  person: PengurusWithIg | undefined;
  cardId: string;
  isOpen: boolean;
  defaultPlacement?: PopoverPlacement;
  onToggle: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [placement, setPlacement] = useState<PopoverPlacement>(defaultPlacement);
  const [animatedIn, setAnimatedIn] = useState(false);

  useEffect(() => {
    setPlacement(defaultPlacement);
  }, [defaultPlacement]);

  useEffect(() => {
    if (!isOpen) {
      setAnimatedIn(false);
      return;
    }

    if (containerRef.current && typeof window !== 'undefined') {
      const rect = containerRef.current.getBoundingClientRect();
      const popoverWidth = 216;
      const spaceRight = window.innerWidth - rect.right;
      const spaceLeft = rect.left;

      if (defaultPlacement === 'left') {
        setPlacement(spaceLeft >= popoverWidth ? 'left' : 'right');
      } else if (spaceRight < popoverWidth && spaceLeft >= popoverWidth) {
        setPlacement('left');
      } else {
        setPlacement('right');
      }
    }

    const raf = requestAnimationFrame(() => {
      setAnimatedIn(true);
    });

    return () => cancelAnimationFrame(raf);
  }, [isOpen, defaultPlacement]);

  if (!person) return null;

  const ig = getInstagramInfo(person);

  const desktopSideClass =
    placement === 'left'
      ? 'sm:right-full sm:mr-2.5 sm:left-auto'
      : 'sm:left-full sm:ml-2.5 sm:right-auto';

  const hiddenTransformClass =
    placement === 'left'
      ? 'opacity-0 translate-y-1 sm:translate-y-0 sm:translate-x-2'
      : 'opacity-0 translate-y-1 sm:translate-y-0 sm:-translate-x-2';

  const shownTransformClass = 'opacity-100 translate-y-0 sm:translate-x-0';

  return (
    <div
      ref={containerRef}
      data-org-card="true"
      className={`relative w-full max-w-[18rem] ${isOpen ? 'z-30' : 'z-10'}`}
    >
      <button
        type="button"
        onClick={() => onToggle(cardId)}
        aria-expanded={isOpen}
        className="w-full flex items-center gap-3 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 px-3.5 py-3 text-left"
      >
        <DefaultAvatarIcon />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-white truncate">{person.nama}</h3>
          <p className="text-xs font-semibold text-yellow-400 truncate mt-0.5">
            {person.jabatan}
          </p>
        </div>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label={`Instagram ${person.nama}`}
          className={`mt-2 sm:mt-0 sm:absolute sm:top-1/2 sm:-translate-y-1/2 ${desktopSideClass} w-full sm:w-52 max-w-[calc(100vw-2rem)] rounded-lg bg-slate-950 border border-slate-700 shadow-xl p-3 text-left z-40 transition-all duration-200 ease-out ${
            animatedIn ? shownTransformClass : hiddenTransformClass
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
              Instagram
            </span>
            <button
              type="button"
              onClick={() => onToggle(cardId)}
              aria-label="Tutup"
              className="text-slate-400 hover:text-white text-xs leading-none px-1"
            >
              &times;
            </button>
          </div>

          {ig.hasLink ? (
            <a
              href={ig.href}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-2 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 px-2.5 py-2 text-xs font-semibold text-yellow-400 transition-colors"
            >
              <span className="truncate">
                <i className="fab fa-instagram mr-1.5"></i>
                {ig.label}
              </span>
              <i className="fas fa-external-link-alt text-[10px] text-slate-400 shrink-0"></i>
            </a>
          ) : (
            <p className="text-xs text-slate-400 py-1">{ig.label}</p>
          )}
        </div>
      )}
    </div>
  );
}

function cocokJabatan(person: PengurusWithIg, target: PosisiSlot) {
  const j = (person.jabatan || '').trim().toLowerCase();
  if (target === 'penasihat') return j === 'penasihat';
  if (target === 'ketua_umum') return j === 'ketua umum' || j === 'ketum';
  if (target === 'korlap') return j === 'koordinator lapangan' || j === 'korlap';
  if (target === 'sekretaris') return j === 'sekretaris' || j === 'sekertaris';
  if (target === 'bendahara') return j === 'bendahara';
  return (
    j === 'dokumentasi & publikasi' ||
    j === 'dokumentasi dan publikasi' ||
    j === 'dokpub'
  );
}

export default function StrukturView({ pengurus }: StrukturViewProps) {
  const [openCardId, setOpenCardId] = useState<string | null>(null);

  useEffect(() => {
    if (!openCardId) return;

    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-org-card="true"]')) {
        setOpenCardId(null);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [openCardId]);

  const listPengurus: PengurusWithIg[] =
    pengurus && pengurus.length > 0 ? pengurus : pssData.pengurus;

  const handleToggle = (id: string) => {
    setOpenCardId((prev) => (prev === id ? null : id));
  };

  const penasihat = listPengurus.find((p) => cocokJabatan(p, 'penasihat'));
  const ketuaUmum = listPengurus.find((p) => cocokJabatan(p, 'ketua_umum'));
  const korlap = listPengurus.find((p) => cocokJabatan(p, 'korlap'));
  const sekretaris = listPengurus.find((p) => cocokJabatan(p, 'sekretaris'));
  const bendahara = listPengurus.find((p) => cocokJabatan(p, 'bendahara'));
  const dokpubList = listPengurus.filter((p) => cocokJabatan(p, 'dokumentasi_publikasi'));

  const anggotaList = listPengurus.filter(
    (p) =>
      !cocokJabatan(p, 'penasihat') &&
      !cocokJabatan(p, 'ketua_umum') &&
      !cocokJabatan(p, 'korlap') &&
      !cocokJabatan(p, 'sekretaris') &&
      !cocokJabatan(p, 'bendahara') &&
      !cocokJabatan(p, 'dokumentasi_publikasi')
  );

  return (
    <section className="fade-in bg-white p-4 sm:p-8 shadow-sm border border-slate-200 overflow-x-clip">
      <div className="border-b border-slate-200 pb-5 mb-8 text-center">
        <span className="text-xs font-bold text-sky-600 uppercase tracking-widest">
          Keanggotaan &amp; Kepengurusan
        </span>
        <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 mt-1 font-heading">
          Struktur Organisasi PSS
        </h2>
      </div>

      <div className="flex flex-col items-center w-full gap-3">
        <OrgHorizontalCard
          person={penasihat}
          cardId="penasihat"
          isOpen={openCardId === 'penasihat'}
          defaultPlacement="right"
          onToggle={handleToggle}
        />

        <div className="w-0.5 h-6 bg-slate-300" aria-hidden="true"></div>

        <OrgHorizontalCard
          person={ketuaUmum}
          cardId="ketua-umum"
          isOpen={openCardId === 'ketua-umum'}
          defaultPlacement="right"
          onToggle={handleToggle}
        />

        <div className="w-0.5 h-6 bg-slate-300" aria-hidden="true"></div>

        <OrgHorizontalCard
          person={korlap}
          cardId="korlap"
          isOpen={openCardId === 'korlap'}
          defaultPlacement="right"
          onToggle={handleToggle}
        />

        <div className="w-0.5 h-6 bg-slate-300" aria-hidden="true"></div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-5 w-full">
          <OrgHorizontalCard
            person={sekretaris}
            cardId="sekretaris"
            isOpen={openCardId === 'sekretaris'}
            defaultPlacement="right"
            onToggle={handleToggle}
          />
          <OrgHorizontalCard
            person={bendahara}
            cardId="bendahara"
            isOpen={openCardId === 'bendahara'}
            defaultPlacement="left"
            onToggle={handleToggle}
          />
        </div>

        {dokpubList.length > 0 && (
          <>
            <div className="w-0.5 h-6 bg-slate-300" aria-hidden="true"></div>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 w-full">
              {dokpubList.map((person, idx) => {
                const id = `dokpub-${person.nia || idx}`;
                return (
                  <OrgHorizontalCard
                    key={person.nia || `${person.nama}-${idx}`}
                    person={person}
                    cardId={id}
                    isOpen={openCardId === id}
                    defaultPlacement={idx % 2 === 1 ? 'left' : 'right'}
                    onToggle={handleToggle}
                  />
                );
              })}
            </div>
          </>
        )}

        <div className="w-0.5 h-6 bg-slate-300" aria-hidden="true"></div>

        <div className="bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full border border-slate-300 mb-2">
          Anggota PSS
        </div>

        <div className="w-full max-w-5xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 justify-items-center">
          {anggotaList.map((anggota, idx) => {
            const id = `anggota-${anggota.nia || idx}`;
            const isRightColumn = idx % 3 === 2;
            return (
              <OrgHorizontalCard
                key={anggota.nia || `${anggota.nama}-${idx}`}
                person={anggota}
                cardId={id}
                isOpen={openCardId === id}
                defaultPlacement={isRightColumn ? 'left' : 'right'}
                onToggle={handleToggle}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
