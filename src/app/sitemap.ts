import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://www.speleopacitan.my.id';
  const lastModified = new Date();

  const pages = [
    '',
    'dashboard',
    'sejarah',
    'struktur',
    'dokumentasi',
    'berita',
    'bukutamu',
    'mitra',
    'srawung',
  ];

  return pages.map((page) => ({
    url: page === '' ? baseUrl : `${baseUrl}/?page=${page}`,
    lastModified,
    changeFrequency: page === 'berita' || page === 'dokumentasi' ? 'weekly' : 'monthly',
    priority: page === '' || page === 'dashboard' ? 1 : 0.8,
  }));
}
