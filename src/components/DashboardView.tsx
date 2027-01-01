'use client';

import React from 'react';
import { BeritaItem, pssData } from '@/data/pssData';
import { PageType } from './Navbar';
import InstagramSlider from './InstagramSlider';

interface DashboardViewProps {
  beritaUtama?: BeritaItem;
  beritaLainnya: BeritaItem[];
  kataPencarian: string;
  onChangePencarian: (val: string) => void;
  onNavigate: (page: PageType) => void;
  onOpenDetailBerita: (id: number) => void;
  getBeritaImages: (item: BeritaItem) => string[];
}

export default function DashboardView({
  beritaUtama,
  beritaLainnya,
  kataPencarian,
  onChangePencarian,
  onNavigate,
  onOpenDetailBerita,
  getBeritaImages,
}: DashboardViewProps) {
  if (!beritaUtama) return null;

  return (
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
            <strong>Pacitan Speleology Society (PSS)</strong> adalah organisasi yang menghimpun para
            pemuda dan pegiat penelusuran gua di Kabupaten Pacitan, Jawa Timur. Lahir dari semangat
            kebersamaan para penggiat alam—baik dari kalangan mahasiswa pencinta alam maupun pemuda
            daerah—PSS berfokus pada kegiatan{' '}
            <strong>
              penelusuran gua (caving), pendataan dan pemetaan gua karst, riset ilmiah, konservasi
              lingkungan bawah tanah, serta kesiapsiagaan Vertical Rescue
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
            onImageClick={() => onOpenDetailBerita(beritaUtama.id)}
          />
          <div className="text-[11px] sm:text-xs font-bold text-sky-600 uppercase tracking-wider mb-1">
            {beritaUtama.kategori}{' '}
            <span className="text-slate-400 font-normal">| {beritaUtama.tanggal}</span>
          </div>
          <h3
            onClick={() => onOpenDetailBerita(beritaUtama.id)}
            className="text-lg sm:text-2xl font-bold text-slate-900 hover:text-sky-600 cursor-pointer mb-2 leading-snug"
          >
            {beritaUtama.judul}
          </h3>
          <p className="text-slate-600 text-xs sm:text-sm leading-relaxed mb-4">
            {beritaUtama.ringkasan}
          </p>
          <button
            type="button"
            onClick={() => onOpenDetailBerita(beritaUtama.id)}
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
                  onImageClick={() => onOpenDetailBerita(item.id)}
                />
                <div className="p-4">
                  <span className="text-[11px] font-bold text-sky-600 uppercase">
                    {item.kategori}
                  </span>
                  <h5
                    onClick={() => onOpenDetailBerita(item.id)}
                    className="font-bold text-slate-900 text-sm sm:text-base mt-1 mb-2 hover:text-sky-600 cursor-pointer line-clamp-2"
                  >
                    {item.judul}
                  </h5>
                  <p className="text-xs text-slate-500 line-clamp-2 mb-3">{item.ringkasan}</p>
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
                onChange={(e) => onChangePencarian(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onNavigate('berita');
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
  );
}
