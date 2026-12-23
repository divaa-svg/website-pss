import { pssData } from '@/data/pssData';

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-400 mt-12">
      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-2 gap-10 text-xs">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <img src="/assets/logo-pss.png" alt="Logo PSS" className="w-10 h-10" />
            <span className="font-heading font-bold text-white text-sm uppercase">Pacitan Speleology Society</span>
          </div>
          <p className="leading-relaxed text-slate-400 mb-4">
            Organisasi penelusuran, pendataan, pemetaan, riset ilmiah, Vertical Rescue, dan konservasi kawasan karst di Kabupaten Pacitan, Jawa Timur.
          </p>
          <a href={pssData.info.instagramUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-yellow-400 hover:underline font-semibold">
            <i className="fab fa-instagram text-base"></i> @{pssData.info.instagram}
          </a>
        </div>
        <div>
          <h4 className="font-heading font-bold text-white uppercase tracking-wider mb-3">Sekretariat & Kontak</h4>
          <p className="text-slate-400 leading-relaxed mb-3">
            <i className="fas fa-map-marker-alt text-sky-400 mr-1.5"></i>
            <a href={pssData.info.mapsUrl} target="_blank" rel="noreferrer" className="hover:text-sky-400 underline">
              {pssData.info.alamat}
            </a>
          </p>
          <div className="space-y-2 mt-2 text-slate-300">
            {pssData.info.kontak.map((k) => (
              <div key={k.wa}>
                <i className="fab fa-whatsapp text-green-400 mr-1.5"></i>
                <a href={`https://wa.me/${k.wa}`} target="_blank" rel="noreferrer" className="hover:text-yellow-400">
                  {k.nomor}
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="bg-black/40 py-4 text-center text-[11px] text-slate-500">
        &copy; 2026 Pacitan Speleology Society (PSS). All Rights Reserved.
      </div>
    </footer>
  );
}
