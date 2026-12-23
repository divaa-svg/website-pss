export interface Komentar {
  nama: string;
  isi: string;
}

export interface BeritaItem {
  id: number;
  kategori: string;
  tanggal: string;
  judul: string;
  ringkasan: string;
  isiLengkap: string;
  gambar: string;
  penulis: string;
  komentar: Komentar[];
}

export interface DokumentasiItem {
  id: number;
  judul: string;
  kategori: string;
  tanggal: string;
  gambar: string;
}

export interface PengurusItem {
  nama: string;
  jabatan: string;
  nia: string;
  divisi: string;
  foto: string;
}

export interface BukuTamuItem {
  id: number;
  nama: string;
  asal: string;
  pesan: string;
  tanggal: string;
}

export interface MitraItem {
  nama: string;
  kategori: string;
  kota: string;
  tahun: string;
  bentukKerjasama: string;
}

export const pssData = {
  info: {
    alamat: "Jl. Anggrek, Dusun Kebon, Desa Punung, Kec. Punung, Kabupaten Pacitan, Jawa Timur 63553",
    mapsUrl: "https://maps.app.goo.gl/azw3VTP3ayVCLANH6",
    instagram: "pacitanspeleologysociety_",
    instagramUrl: "https://instagram.com/pacitanspeleologysociety_",
    kontak: [
      { nomor: "+62 838-3533-0519", wa: "6283835330519" },
      { nomor: "+62 821-4269-8078", wa: "6282142698078" },
      { nomor: "+62 819-4646-4221", wa: "6281946464221" }
    ],
    stats: {
      guaTerdata: "1000+",
      pengurusAktif: "15"
    }
  },

  pengurus: [
    { nama: "Bambang Pangalasan", jabatan: "Penasihat", nia: "PSS.001.2014", divisi: "Dewan Penasihat", foto: "https://ui-avatars.com/api/?name=Bambang+Pangalasan&background=0f172a&color=facc15&size=400&bold=true" },
    { nama: "Erwin Kusuma Pradana", jabatan: "Ketua Umum", nia: "PSS.002.2014", divisi: "Badan Pengurus Harian", foto: "https://ui-avatars.com/api/?name=Erwin+Kusuma+Pradana&background=0284c7&color=ffffff&size=400&bold=true" },
    { nama: "Aziz Pratoko", jabatan: "Koordinator Lapangan", nia: "PSS.003.2015", divisi: "Operasional & Lapangan", foto: "https://ui-avatars.com/api/?name=Aziz+Pratoko&background=0f172a&color=38bdf8&size=400&bold=true" },
    { nama: "Fery Wicaksono", jabatan: "Sekretaris", nia: "PSS.004.2016", divisi: "Badan Pengurus Harian", foto: "https://ui-avatars.com/api/?name=Fery+Wicaksono&background=0f172a&color=38bdf8&size=400&bold=true" },
    { nama: "Insya Assabirin", jabatan: "Bendahara", nia: "PSS.005.2016", divisi: "Badan Pengurus Harian", foto: "https://ui-avatars.com/api/?name=Insya+Assabirin&background=0f172a&color=38bdf8&size=400&bold=true" },
    { nama: "Marcelino Bagas A", jabatan: "Anggota", nia: "PSS.006.2020", divisi: "Keanggotaan & Eksplorasi", foto: "https://ui-avatars.com/api/?name=Marcelino+Bagas+A&background=1e293b&color=facc15&size=400&bold=true" },
    { nama: "Diva Bilyananta P.S", jabatan: "Anggota", nia: "PSS.007.2020", divisi: "Keanggotaan & Eksplorasi", foto: "https://ui-avatars.com/api/?name=Diva+Bilyananta+PS&background=1e293b&color=facc15&size=400&bold=true" },
    { nama: "Saifudin", jabatan: "Anggota", nia: "PSS.008.2021", divisi: "Keanggotaan & Eksplorasi", foto: "https://ui-avatars.com/api/?name=Saifudin&background=1e293b&color=facc15&size=400&bold=true" },
    { nama: "Andi Jamboel", jabatan: "Anggota", nia: "PSS.009.2021", divisi: "Keanggotaan & Eksplorasi", foto: "https://ui-avatars.com/api/?name=Andi+Jamboel&background=1e293b&color=facc15&size=400&bold=true" },
    { nama: "Tutuk", jabatan: "Anggota", nia: "PSS.010.2022", divisi: "Keanggotaan & Eksplorasi", foto: "https://ui-avatars.com/api/?name=Tutuk&background=1e293b&color=facc15&size=400&bold=true" },
    { nama: "Rian Pratama", jabatan: "Anggota", nia: "PSS.011.2022", divisi: "Keanggotaan & Eksplorasi", foto: "https://ui-avatars.com/api/?name=Rian+Pratama&background=1e293b&color=facc15&size=400&bold=true" },
    { nama: "Rasita", jabatan: "Anggota", nia: "PSS.012.2023", divisi: "Keanggotaan & Eksplorasi", foto: "https://ui-avatars.com/api/?name=Rasita&background=1e293b&color=facc15&size=400&bold=true" }
  ] as PengurusItem[],

  sejarah: [
    {
      tahun: "2014",
      judul: "Awal Mula Pertemuan Pemuda Penelusur Gua Pacitan",
      deskripsi: "Pacitan Speleology Society (PSS) bermula dari inisiatif para pemuda asal Pacitan—baik yang menempuh pendidikan di bangku kuliah maupun yang beraktivitas langsung di daerah. Para pemuda yang berkuliah dan aktif di organisasi Mahasiswa Pecinta Alam (Mapala) kerap melakukan kegiatan penelusuran gua (caving) di perantauan. Namun, saat pulang ke Pacitan, mereka belum menemukan wadah khusus untuk menyalurkan minat dan keahlian tersebut."
    },
    {
      tahun: "2015 – 2019",
      judul: "Kolaborasi Lintas Latar Belakang & Rintisan Komunitas",
      deskripsi: "Para alumni dan pegiat Mapala asal Pacitan tersebut kemudian saling bertemu dan berdiskusi. Tak berhenti di kalangan kampus, mereka merangkul dan mengajak pemuda-pemuda Pacitan non-Mapala yang memiliki ketertarikan pada alam dan gua untuk belajar bersama. Dari ruang-ruang diskusi dan penelusuran bersama inilah embrio komunitas PSS tumbuh secara organik."
    },
    {
      tahun: "2020",
      judul: "Peresmian Pacitan Speleology Society (PSS)",
      deskripsi: "Setelah melalui proses panjang konsolidasi anggota, penguatan materi teknis penelusuran, serta pendataan gua-gua lokal, pada tahun 2020 Pacitan Speleology Society (PSS) resmi berdiri sebagai organisasi speleologi yang terstruktur dan menaungi generasi muda Pacitan."
    },
    {
      tahun: "2021 – Sekarang",
      judul: "Pendataan 1000+ Gua, Riset, & Vertical Rescue",
      deskripsi: "PSS terus bergerak aktif mendata lebih dari 1.000 gua di bentang karst Pacitan, mengembangkan kapasitas teknis Single Rope Technique (SRT), pemetaan gua, konservasi ekosistem karst, serta kesiapsiagaan Vertical Rescue bersama masyarakat dan instansi terkait."
    }
  ],

  berita: [
    {
      id: 1,
      kategori: "PEMUTARAN FILM & EKSPEDISI",
      tanggal: "Jumat, 27 November | 19.30 WIB",
      judul: "Pemutaran Film Dokumenter Ekspedisi -246: Menjelajah Luweng Ombo",
      ringkasan: "Pacitan Speleology Society (PSS) menggelar pemutaran film dokumenter '-246' di Gua Tabuhan, Punung, Pacitan. Film ini mengisahkan perjalanan Ekspedisi Gahvara Yava dalam menaklukkan Luweng Ombo, gua vertikal terdalam di Pulau Jawa.",
      isiLengkap: `<p class="mb-4"><strong>Pacitan Speleology Society (PSS)</strong> mengajak seluruh penggiat alam bebas, akademisi, dan masyarakat umum untuk hadir dalam acara pemutaran film dokumenter spektakuler berjudul <strong>"-246"</strong>.</p>
      <div class="bg-slate-100 border-l-4 border-sky-600 p-4 mb-4 text-xs space-y-1.5 text-slate-800">
        <div><strong>Hari / Tanggal:</strong> Jumat, 27 November</div>
        <div><strong>Waktu:</strong> 19.30 WIB – Selesai</div>
        <div><strong>Lokasi:</strong> Kawasan Wisata Gua Tabuhan, Punung, Pacitan</div>
      </div>
      <p class="mb-4">Film dokumenter <strong>"-246"</strong> merupakan catatan visual dari <strong>Ekspedisi Gahvara Yava</strong> saat melakukan penelusuran dan pemetaan di <strong>Luweng Ombo</strong>, yang terletak di kawasan Karst Gunungsewu, Pacitan.</p>`,
      gambar: "/assets/04.jpeg",
      penulis: "Divisi Media & Publikasi PSS",
      komentar: [
        { nama: "Rian Hidayat", isi: "Acara yang sangat menginspirasi! Kapan ada pemutaran film ekspedisi lanjutan di Pacitan?" },
        { nama: "Siti Aminah", isi: "Keren banget dokumentasinya, sukses terus untuk PSS!" }
      ]
    },
    {
      id: 2,
      kategori: "AGENDA / DIKLAT",
      tanggal: "15 November 2026",
      judul: "Diklat Dasar Speleologi & Teknik SRT Angkatan VIII PSS",
      ringkasan: "Pacitan Speleology Society kembali membuka pendaftaran pendidikan dan latihan dasar bagi calon penelusur gua muda untuk menguasai teknik tali tunggal dan etika penelusuran.",
      isiLengkap: "Pacitan memiliki lebih dari seribu gua alami yang menyimpan keindahan sekaligus risiko tinggi. Melalui Diklat Dasar ini, peserta akan dibekali materi pengenalan kawasan karst, manajemen perjalanan, Single Rope Technique (SRT), hingga pertolongan pertama dan Vertical Rescue.",
      gambar: "https://images.unsplash.com/photo-1504386106331-3e4e71712b38?w=800&q=80",
      penulis: "Divisi Diklat PSS",
      komentar: []
    },
    {
      id: 3,
      kategori: "EKSPEDISI & PEMETAAN",
      tanggal: "02 Oktober 2026",
      judul: "Ekspedisi Pemetaan Gua & Sistem Sungai Bawah Tanah Punung",
      ringkasan: "Tim eksplorasi PSS melakukan survei dan pendataan lorong-lorong gua di kawasan Punung untuk memperbarui basis data hidrologi karst Pacitan.",
      isiLengkap: "Tim lapangan bekerja di kedalaman gua vertikal untuk mendokumentasikan jalur air bawah tanah. Hasil survei menjadi bagian penting dari pendataan lebih dari 1.000 gua di wilayah Kabupaten Pacitan.",
      gambar: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&q=80",
      penulis: "Tim Lapangan PSS",
      komentar: []
    }
  ] as BeritaItem[],

  bukuTamu: [
    {
      id: 1,
      nama: "Dimas Saputra",
      asal: "Mapala Yogyakarta",
      pesan: "Salam lestari! Terima kasih atas pendampingan dan diskusi hangatnya waktu survei di Punung.",
      tanggal: "18 Desember 2026"
    },
    {
      id: 2,
      nama: "Aulia Rahma",
      asal: "Komunitas Karst Malang",
      pesan: "Sangat terinspirasi dengan pendataan 1000+ gua di Pacitan. Semoga bisa srawung bareng lagi!",
      tanggal: "10 Desember 2026"
    }
  ] as BukuTamuItem[],

  mitra: [
    {
      nama: "Mapala & Komunitas Caving Jawa Timur",
      kategori: "Mapala / Komunitas",
      kota: "Jawa Timur",
      tahun: "2020 – Sekarang",
      bentukKerjasama: "Latihan gabungan SRT, pemetaan gua, dan konservasi kawasan karst."
    },
    {
      nama: "Tim Ekspedisi Gahvara Yava",
      kategori: "Tim Ekspedisi",
      kota: "Indonesia",
      tahun: "2024 – 2026",
      bentukKerjasama: "Pendampingan lapangan, dokumentasi, dan pemutaran film dokumenter -246 Luweng Ombo."
    },
    {
      nama: "Relawan Vertical Rescue & Masyarakat Lokal",
      kategori: "Relawan / Lembaga",
      kota: "Pacitan",
      tahun: "2021 – Sekarang",
      bentukKerjasama: "Kesiapsiagaan evakuasi vertikal dan edukasi pelestarian lingkungan bawah tanah."
    }
  ] as MitraItem[],

  srawung: {
    judul: "Srawung Bareng PSS",
    deskripsi: "Sekretariat PSS terbuka bagi kawan-kawan Mapala, komunitas pecinta alam, peneliti, pelajar, maupun masyarakat umum yang ingin mampir ngopi, berdiskusi seputar dunia speleologi, pemetaan gua, konservasi karst, atau sekadar silaturahmi saat berada di Pacitan.",
    kegiatan: [
      "Diskusi santai & berbagi data/pengalaman penelusuran gua di Pacitan",
      "Sharing teknis Single Rope Technique (SRT) dan pemetaan dasar",
      "Koordinasi kunjungan, penelitian, atau kegiatan bersama di kawasan Karst Gunungsewu"
    ],
    catatan: "Untuk jadwal kunjungan atau silaturahmi ke sekretariat di Punung, silakan hubungi salah satu narahubung resmi PSS lewat WhatsApp."
  }
};
