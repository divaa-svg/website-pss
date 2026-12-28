import type { Metadata } from 'next';
import './globals.css';

const siteUrl = 'https://www.speleopacitan.my.id';
const siteName = 'Pacitan Speleology Society (PSS)';
const siteDescription =
  'Organisasi penelusuran gua, pendataan, pemetaan, riset ilmiah, Vertical Rescue, dan konservasi kawasan karst di Kabupaten Pacitan, Jawa Timur.';

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: siteName,
  alternateName: ['PSS Pacitan', 'Pacitan Speleology Society'],
  url: siteUrl,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteName,
  description: siteDescription,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: siteName,
    description: siteDescription,
    url: siteUrl,
    siteName,
    locale: 'id_ID',
    type: 'website',
  },
  icons: {
    icon: '/assets/logo-pss.png',
    shortcut: '/assets/logo-pss.png',
    apple: '/assets/logo-pss.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&family=Open+Sans:wght@400;600&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
      </head>
      <body className="bg-slate-100 text-slate-800 flex flex-col min-h-screen overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
